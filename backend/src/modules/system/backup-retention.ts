import { readdir, rename, stat, unlink } from "node:fs/promises";
import path from "node:path";

const BACKUP_FILE_PATTERN = /^evoting-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z\.dump$/;

export async function cleanupOldBackups(
  directory: string,
  retentionDays: number,
  now = Date.now()
): Promise<number> {
  if (!Number.isInteger(retentionDays) || retentionDays < 1 || retentionDays > 3650) {
    throw new Error("BACKUP_RETENTION_DAYS phai la so nguyen tu 1 den 3650.");
  }

  const cutoff = now - retentionDays * 24 * 60 * 60 * 1000;
  const entries = await readdir(directory, { withFileTypes: true });
  let removed = 0;

  for (const entry of entries) {
    if (!entry.isFile() || !BACKUP_FILE_PATTERN.test(entry.name)) continue;
    const filePath = path.join(directory, entry.name);
    try {
      const details = await stat(filePath);
      if (details.mtimeMs >= cutoff) continue;
      await unlink(filePath);
      removed++;
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "ENOENT") continue;
      throw error;
    }
  }

  return removed;
}


/**
 * Promote a completed temporary dump to its final filename atomically.
 * A zero-byte or incomplete temporary file is never exposed as a restorable .dump.
 */
export async function finalizeBackupFile(temporaryPath: string, finalPath: string): Promise<number> {
  const details = await stat(temporaryPath);
  if (!details.isFile() || details.size <= 0) {
    throw new Error("File backup tam khong hop le hoac rong.");
  }
  await rename(temporaryPath, finalPath);
  return details.size;
}
