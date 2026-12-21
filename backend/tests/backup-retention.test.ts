import assert from "node:assert/strict";
import { mkdtemp, utimes, writeFile, readFile, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { cleanupOldBackups } from "../src/modules/system/backup-retention.js";

test("cleanupOldBackups removes only expired files matching the backup naming scheme", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "evoting-backups-"));
  try {
    const now = Date.now();
    const oldBackup = path.join(directory, "evoting-2026-01-01T00-00-00-000Z.dump");
    const freshBackup = path.join(directory, "evoting-2026-12-20T00-00-00-000Z.dump");
    const unrelated = path.join(directory, "keep-this.txt");
    await writeFile(oldBackup, "old");
    await writeFile(freshBackup, "fresh");
    await writeFile(unrelated, "keep");
    const oldDate = new Date(now - 20 * 24 * 60 * 60 * 1000);
    await utimes(oldBackup, oldDate, oldDate);

    const removed = await cleanupOldBackups(directory, 14, now);

    assert.equal(removed, 1);
    await assert.rejects(readFile(oldBackup));
    assert.equal(await readFile(freshBackup, "utf8"), "fresh");
    assert.equal(await readFile(unrelated, "utf8"), "keep");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("cleanupOldBackups rejects unsafe retention periods", async () => {
  await assert.rejects(
    cleanupOldBackups(os.tmpdir(), 0),
    /BACKUP_RETENTION_DAYS/
  );
  await assert.rejects(
    cleanupOldBackups(os.tmpdir(), 3651),
    /BACKUP_RETENTION_DAYS/
  );
});
