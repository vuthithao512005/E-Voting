import bcrypt from "bcryptjs";
import { prisma } from "../src/config/database.js";

const adminCode = "ADMIN_E2E";
const studentCode = "STUDENT_E2E";
const electionTitle = "Browser E2E Voting Flow";
const adminCreatedElectionTitle = "Browser E2E Admin Created Election";

async function main() {
  const passwordHash = await bcrypt.hash("E2ePassword123!", 4);
  const admin = await prisma.student.upsert({
    where: { studentCode: adminCode },
    update: { fullName: "Admin Browser E2E", email: "admin-browser-e2e@example.test", passwordHash, role: "ADMIN" },
    create: { studentCode: adminCode, fullName: "Admin Browser E2E", email: "admin-browser-e2e@example.test", passwordHash, role: "ADMIN" }
  });
  const student = await prisma.student.upsert({
    where: { studentCode },
    update: { fullName: "Student Browser E2E", email: "student-browser-e2e@example.test", passwordHash, role: "STUDENT" },
    create: { studentCode, fullName: "Student Browser E2E", email: "student-browser-e2e@example.test", passwordHash, role: "STUDENT" }
  });

  await prisma.election.deleteMany({ where: { title: { in: [electionTitle, adminCreatedElectionTitle] } } });
  const election = await prisma.election.create({
    data: {
      title: electionTitle,
      description: "Real browser-to-API voting integration test.",
      startAt: new Date(Date.now() - 60_000),
      endAt: new Date(Date.now() + 60 * 60_000),
      status: "OPEN",
      eligibleVoterCountSnapshot: 1,
      createdById: admin.id,
      candidates: { create: [{ candidateCode: "BROWSER_E2E", fullName: "Candidate Browser E2E", manifesto: "Test candidate." }] },
      eligibilities: { create: [{ studentId: student.id }] }
    },
    include: { candidates: true }
  });
  console.log(JSON.stringify({ electionId: election.id, candidateId: election.candidates[0].id, electionTitle }));
}

main().finally(async () => prisma.$disconnect());
