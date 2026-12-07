import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("Thieu DATABASE_URL.");

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  const studentCode = process.env.ADMIN_STUDENT_CODE;
  const fullName = process.env.ADMIN_FULL_NAME;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!studentCode || !fullName || !email || !password) {
    throw new Error("Can cau hinh ADMIN_STUDENT_CODE, ADMIN_FULL_NAME, ADMIN_EMAIL, ADMIN_PASSWORD trong .env.");
  }

  if (password.length < 12) {
    throw new Error("Mat khau admin can it nhat 12 ky tu.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.student.upsert({
    where: { studentCode },
    update: { fullName, email, passwordHash, role: "ADMIN" },
    create: {
      studentCode,
      fullName,
      email,
      passwordHash,
      role: "ADMIN"
    }
  });

  console.log("Da tao/cap nhat tai khoan Admin.");
}

main()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
