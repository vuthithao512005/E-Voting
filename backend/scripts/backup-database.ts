import "dotenv/config";
import { mkdir, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { cleanupOldBackups, finalizeBackupFile, verifyBackupChecksum } from "../src/modules/system/backup-retention.js";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

function postgresEnvironment(connectionString: string): NodeJS.ProcessEnv {
  const url = new URL(connectionString);
  if (!url.protocol.startsWith("postgres")) throw new Error("DATABASE_URL phai la ket noi PostgreSQL.");
  const sslmode = url.searchParams.get("sslmode");
  return { ...process.env, PGHOST: url.hostname, PGPORT: url.port || "5432", PGUSER: decodeURIComponent(url.username), PGPASSWORD: decodeURIComponent(url.password), PGDATABASE: decodeURIComponent(url.pathname.slice(1)), ...(sslmode ? { PGSSLMODE: sslmode } : {}) };
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Thieu DATABASE_URL trong backend/.env.");
  const backupDirectory = path.resolve(process.cwd(), "backups");
  await mkdir(backupDirectory, { recursive: true });
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filePath = path.join(backupDirectory, "evoting-" + timestamp + ".dump");
  const temporaryPath = filePath + ".partial";
  try {
    await execFileAsync("pg_dump", ["--format=custom", "--no-owner", "--no-privileges", "--file", temporaryPath], { env: postgresEnvironment(connectionString), windowsHide: true, timeout: 600000, maxBuffer: 10 * 1024 * 1024 });
    const result = await stat(temporaryPath);
    if (result.size === 0) throw new Error("File backup rong.");
    await finalizeBackupFile(temporaryPath, filePath);
    const checksum = await verifyBackupChecksum(filePath);
    let removedBackups = 0;
    try {
      const retentionDays = process.env.BACKUP_RETENTION_DAYS === undefined ? 14 : Number(process.env.BACKUP_RETENTION_DAYS);
      removedBackups = await cleanupOldBackups(backupDirectory, retentionDays);
    } catch (cleanupError) {
      console.warn("Canh bao: backup da tao thanh cong nhung khong the don dep backup cu:", cleanupError instanceof Error ? cleanupError.message : cleanupError);
    }
    process.stdout.write("Backup thanh cong: " + filePath + "\nKich thuoc: " + result.size + " bytes\nSHA-256: " + checksum + "\nSo backup cu da xoa: " + removedBackups + "\n");
  } catch (error) {
    await unlink(temporaryPath).catch(() => undefined);
    if (error instanceof Error && "code" in error && error.code === "ENOENT") throw new Error("Khong tim thay pg_dump. Cai PostgreSQL client tools va them pg_dump vao PATH.");
    throw error;
  }
}

main().catch(error => { console.error("Backup that bai:", error instanceof Error ? error.message : error); process.exitCode = 1; });