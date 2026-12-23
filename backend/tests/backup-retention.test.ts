import assert from "node:assert/strict";
import { mkdtemp, utimes, writeFile, readFile, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { cleanupOldBackups, finalizeBackupFile, verifyBackupChecksum } from "../src/modules/system/backup-retention.js";

test("cleanupOldBackups removes only expired files matching the backup naming scheme", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "evoting-backups-"));
  try {
    const now = Date.now();
    const oldBackup = path.join(directory, "evoting-2026-01-01T00-00-00-000Z.dump");
    const freshBackup = path.join(directory, "evoting-2026-12-20T00-00-00-000Z.dump");
    const unrelated = path.join(directory, "keep-this.txt");
    await writeFile(oldBackup, "old");
    await writeFile(oldBackup + ".sha256", "old-checksum");
    await writeFile(freshBackup, "fresh");
    await writeFile(unrelated, "keep");
    const oldDate = new Date(now - 20 * 24 * 60 * 60 * 1000);
    await utimes(oldBackup, oldDate, oldDate);

    const removed = await cleanupOldBackups(directory, 14, now);

    assert.equal(removed, 1);
    await assert.rejects(readFile(oldBackup));
    await assert.rejects(readFile(oldBackup + ".sha256"));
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


test("finalizeBackupFile atomically promotes a completed non-empty dump", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "evoting-backup-finalize-"));
  const temporaryPath = path.join(directory, "backup.dump.partial");
  const finalPath = path.join(directory, "backup.dump");
  try {
    await writeFile(temporaryPath, "valid custom dump fixture");
    const size = await finalizeBackupFile(temporaryPath, finalPath);
    assert.equal(size, Buffer.byteLength("valid custom dump fixture"));
    assert.equal(await readFile(finalPath, "utf8"), "valid custom dump fixture");
    assert.match(await verifyBackupChecksum(finalPath), /^[a-f0-9]{64}$/);
    assert.match(await readFile(finalPath + ".sha256", "utf8"), /^[a-f0-9]{64}\n$/);
    await assert.rejects(readFile(temporaryPath));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("finalizeBackupFile refuses to publish an empty partial dump", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "evoting-backup-empty-"));
  const temporaryPath = path.join(directory, "backup.dump.partial");
  const finalPath = path.join(directory, "backup.dump");
  try {
    await writeFile(temporaryPath, "");
    await assert.rejects(finalizeBackupFile(temporaryPath, finalPath), /tam khong hop le hoac rong/);
    await assert.rejects(readFile(finalPath));
    await assert.rejects(readFile(finalPath + ".sha256"));
    assert.equal(await readFile(temporaryPath, "utf8"), "");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});


test("verifyBackupChecksum rejects a modified dump", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "evoting-backup-checksum-"));
  const temporaryPath = path.join(directory, "backup.dump.partial");
  const finalPath = path.join(directory, "backup.dump");
  try {
    await writeFile(temporaryPath, "original backup contents");
    await finalizeBackupFile(temporaryPath, finalPath);
    await writeFile(finalPath, "tampered backup contents");
    await assert.rejects(verifyBackupChecksum(finalPath), /Checksum backup khong khop/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("verifyBackupChecksum rejects a missing checksum sidecar", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "evoting-backup-no-checksum-"));
  const backupPath = path.join(directory, "backup.dump");
  try {
    await writeFile(backupPath, "backup contents");
    await assert.rejects(verifyBackupChecksum(backupPath));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});


test("verifyBackupChecksum rejects a malformed checksum sidecar", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "evoting-backup-invalid-checksum-"));
  const backupPath = path.join(directory, "backup.dump");
  try {
    await writeFile(backupPath, "backup contents");
    await writeFile(backupPath + ".sha256", "not-a-sha256");
    await assert.rejects(verifyBackupChecksum(backupPath), /File checksum backup khong hop le/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
