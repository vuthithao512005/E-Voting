import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { readdir, rename, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const BACKUP_FILE_PATTERN = /^evoting-\\d{4}-\\d{2}-\\d{2}T\\d{2}-\\d{2}-\\d{2}-\\d{3}Z\\.dump$/;

async function sha256File(filePath: string): Promise<string> {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(filePath)) {
    hash.update(chunk as Buffer);
  }
  return hash.digest("hex");
}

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
      await unlink(filePath + ".sha256").catch(error => {
        if (!(error instanceof Error) || !("code" in error) || error.code !== "ENOENT") throw error;
      });
      removed++;
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "ENOENT") continue;
      throw error;
    }
  }

  return removed;
}

/**
 * Promote a completed temporary dump and its SHA-256 sidecar.
 * The final .dump is removed again if the checksum sidecar cannot be published.
 */
export async function finalizeBackupFile(temporaryPath: string, finalPath: string): Promise<number> {
  const details = await stat(temporaryPath);
  if (!details.isFile() || details.size <= 0) {
    throw new Error("File backup tam khong hop le hoac rong.");
  }

  const digest = await sha256File(temporaryPath);
  const checksumTemporaryPath = temporaryPath + ".sha256.partial";
  const checksumFinalPath = finalPath + ".sha256";

  await writeFile(checksumTemporaryPath, digest + "\\n", { flag: "wx" });
  try {
    await rename(temporaryPath, finalPath);
    await rename(checksumTemporaryPath, checksumFinalPath);
  } catch (error) {
    await unlink(finalPath).catch(() => undefined);
    await unlink(checksumTemporaryPath).catch(() => undefined);
    throw error;
  }
  return details.size;
}

/** Refuse restore when the checksum sidecar is missing, malformed, or mismatched. */
export async function verifyBackupChecksum(backupPath: string): Promise<string> {
  const checksumPath = backupPath + ".sha256";
  const expected = (await import("node:fs/promises")).readFile(checksumPath, "utf8");
  const expectedDigest = (await expected).trim();
  if (!/^[a-f0-9]{64}$/i.test(expectedDigest)) {
    throw new Error("File checksum backup khong hop le.");
  }

  const actualDigest = await sha256File(backupPath);
  if (actualDigest !== expectedDigest.toLowerCase()) {
    throw new Error("Checksum backup khong khop; tu choi restore.");
  }
  return actualDigest;
}
