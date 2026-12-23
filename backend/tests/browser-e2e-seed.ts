import bcrypt from "bcryptjs";
import { prisma } from "../src/config/database.js";

const adminCode = "ADMIN_E2E";
const studentCode = "STUDENT_E2E";
const electionTitle = "Browser E2E Voting Flow";
const adminCreatedElectionTitle = "Browser E2E Admin Created Election";

async function main() {
  const passwordHash = await bcrypt.hash("E2ePassword123!", 4);
  await prisma.student.upsert({
    where: { studentCode: adminCode },
    update: { fullName: "Admin Browser E2E", email: "admin-browser-e2e@example.test", passwordHash, role: "ADMIN" },
    create: { studentCode: adminCode, fullName: "Admin Browser E2E", email: "admin-browser-e2e@example.test", passwordHash, role: "ADMIN" }
  });
  await prisma.student.upsert({
    where: { studentCode },
    update: { fullName: "Student Browser E2E", email: "student-browser-e2e@example.test", passwordHash, role: "STUDENT" },
    create: { studentCode, fullName: "Student Browser E2E", email: "student-browser-e2e@example.test", passwordHash, role: "STUDENT" }
  });
  await prisma.student.upsert({
    where: { studentCode: "CANDIDATE_E2E" },
    update: { fullName: "Candidate Browser E2E", email: "candidate-browser-e2e@example.test", passwordHash, role: "STUDENT" },
    create: { studentCode: "CANDIDATE_E2E", fullName: "Candidate Browser E2E", email: "candidate-browser-e2e@example.test", passwordHash, role: "STUDENT" }
  });

  await prisma.election.deleteMany({ where: { title: { in: [electionTitle, adminCreatedElectionTitle] } } });
  console.log("Prepared isolated Admin, Student voter and Candidate browser E2E accounts.");
}

main().finally(async () => prisma.$disconnect());
