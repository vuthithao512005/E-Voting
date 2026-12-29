import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomInt } from "node:crypto";
import { prisma } from "../../config/database.js";
import { env } from "../../config/env.js";

type SimulationResult = {
  processed: number;
  succeeded: number;
  skipped: number;
  failed: number;
  results: Array<{ studentCode: string; status: "VOTED" | "SKIPPED" | "FAILED"; message?: string }>;
};

function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function deriveStudentPassword(fullName: string, studentCode: string): string {
  const normalizedName = fullName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .replace(/\s+/g, "")
    .toLowerCase();
  const numericId = studentCode.match(/(\d+)$/)?.[1] ?? "";
  return `${normalizedName}${numericId}`;
}

export async function runVoteSimulation(electionId: string): Promise<SimulationResult> {
  const election = await prisma.election.findUnique({
    where: { id: electionId },
    select: { id: true, status: true, startAt: true, endAt: true,
      candidates: { select: { id: true }, orderBy: { candidateCode: "asc" } } }
  });
  if (!election) throw new Error("Không tìm thấy cuộc bầu cử.");
  if (election.status !== "OPEN" || new Date() < election.startAt || new Date() >= election.endAt) {
    throw new Error("Cuộc bầu cử chưa mở hoặc đã kết thúc.");
  }
  if (election.candidates.length === 0) throw new Error("Cuộc bầu cử chưa có ứng viên.");

  const voted = await prisma.voteParticipation.findMany({
    where: { electionId, studentId: { not: null } }, select: { studentId: true }
  });
  const votedIds = voted.map(row => row.studentId!).filter(Boolean);
  const eligible = await prisma.eligibility.findMany({
    where: { electionId, studentId: { notIn: votedIds }, student: { role: "STUDENT" } },
    select: { student: { select: { id: true, studentCode: true, fullName: true, passwordHash: true } } },
    orderBy: { student: { studentCode: "asc" } }
  });

  const results: SimulationResult["results"] = [];
  for (const { student } of eligible) {
    const password = deriveStudentPassword(student.fullName, student.studentCode);
    const passwordMatches = await bcrypt.compare(password, student.passwordHash);
    if (!passwordMatches) {
      results.push({ studentCode: student.studentCode, status: "SKIPPED", message: "Mật khẩu hiện tại không khớp quy tắc mô phỏng." });
      continue;
    }

    // Trung bình 20 giây/lượt (ngẫu nhiên 10–30 giây), tương đương khoảng 3 phiếu/phút.
    // Chờ trước từng phiếu hợp lệ để biểu đồ ghi nhận diễn biến rải đều theo thời gian.
    await wait(randomInt(10_000, 30_001));
    const currentElection = await prisma.election.findUnique({
      where: { id: electionId }, select: { status: true, endAt: true }
    });
    if (!currentElection || currentElection.status !== "OPEN" || new Date() >= currentElection.endAt) {
      break;
    }

    const token = jwt.sign(
      { studentCode: student.studentCode, role: "STUDENT" },
      env.JWT_SECRET,
      { subject: student.id, expiresIn: "5m", algorithm: "HS256" }
    );
    const candidate = election.candidates[randomInt(election.candidates.length)];
    try {
      const response = await fetch(`http://127.0.0.1:${env.PORT}/api/elections/${electionId}/vote`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
        body: JSON.stringify({ candidateId: candidate.id }),
        signal: AbortSignal.timeout(10_000)
      });
      const payload = await response.json().catch(() => ({})) as { message?: string };
      if (response.ok) {
        results.push({ studentCode: student.studentCode, status: "VOTED" });
      } else {
        results.push({
          studentCode: student.studentCode,
          status: response.status === 409 || response.status === 403 ? "SKIPPED" : "FAILED",
          message: payload.message ?? "API bỏ phiếu từ chối yêu cầu."
        });
      }
    } catch {
      results.push({ studentCode: student.studentCode, status: "FAILED", message: "Không thể gửi yêu cầu đến API bỏ phiếu." });
    }
  }

  return {
    processed: results.length,
    succeeded: results.filter(item => item.status === "VOTED").length,
    skipped: results.filter(item => item.status === "SKIPPED").length,
    failed: results.filter(item => item.status === "FAILED").length,
    results
  };
}
