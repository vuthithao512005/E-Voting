import "dotenv/config";
import { access, realpath } from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { verifyBackupChecksum } from "../src/modules/system/backup-retention.js";

const execFileAsync = promisify(execFile);

function postgresEnvironment(connectionString: string): NodeJS.ProcessEnv {
  const url = new URL(connectionString);
  if (!url.protocol.startsWith("postgres")) throw new Error("DATABASE_URL phai la ket noi PostgreSQL.");
  const sslmode = url.searchParams.get("sslmode");
  return { ...process.env, PGHOST: url.hostname, PGPORT: url.port || "5432", PGUSER: decodeURIComponent(url.username), PGPASSWORD: decodeURIComponent(url.password), PGDATABASE: decodeURIComponent(url.pathname.slice(1)), ...(sslmode ? { PGSSLMODE: sslmode } : {}) };
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  const backupFile = process.env.BACKUP_FILE;
  const confirmation = process.env.RESTORE_CONFIRM_DATABASE;
  if (!connectionString) throw new Error("Thieu DATABASE_URL trong backend/.env.");
  if (!backupFile) throw new Error("Thieu BACKUP_FILE, vi du: BACKUP_FILE=backups/evoting-....dump.");
  const env = postgresEnvironment(connectionString);
  const databaseName = env.PGDATABASE;
  if (!databaseName || confirmation !== databaseName) throw new Error("Tu choi restore: RESTORE_CONFIRM_DATABASE phai trung ten database dich '" + databaseName + "'.");
  const backupDirectory = await realpath(path.resolve(process.cwd(), "backups"));
  const requestedFile = await realpath(path.resolve(process.cwd(), backupFile));
  if (!requestedFile.startsWith(backupDirectory + path.sep)) throw new Error("Chi cho phep restore file nam trong thu muc backend/backups.");
  await access(requestedFile);
  await verifyBackupChecksum(requestedFile);
  await execFileAsync("pg_restore", ["--list", requestedFile], { env, windowsHide: true, timeout: 60000, maxBuffer: 10 * 1024 * 1024 });
  process.stdout.write("Canh bao: database '" + databaseName + "' se bi ghi de bang noi dung backup.\n");
  await execFileAsync("pg_restore", ["--clean", "--if-exists", "--no-owner", "--no-privileges", "--exit-on-error", "--single-transaction", "--dbname", databaseName, requestedFile], { env, windowsHide: true, timeout: 600000, maxBuffer: 10 * 1024 * 1024 });
  process.stdout.write("Restore thanh cong vao database: " + databaseName + "\n");
}

main().catch(error => { console.error("Restore that bai:", error instanceof Error ? error.message : error); process.exitCode = 1; });
