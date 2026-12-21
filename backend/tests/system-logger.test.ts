import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { createRequestLogEntry, writeRequestLogToDirectory } from "../src/modules/system/system-logger.js";

test("request logger appends valid JSON Lines entries", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "evoting-logs-"));
  try {
    const entry = createRequestLogEntry({ requestId: "request-1", method: "GET", path: "/api/health", statusCode: 200, durationMs: 12.5 });
    await writeRequestLogToDirectory(entry, directory);
    await writeRequestLogToDirectory({ ...entry, requestId: "request-2" }, directory);
    const files = await readdir(directory);
    assert.equal(files.length, 1);
    const lines = (await readFile(path.join(directory, files[0]), "utf8")).trim().split("\n");
    assert.equal(lines.length, 2);
    assert.deepEqual(JSON.parse(lines[0]), entry);
    assert.equal(JSON.parse(lines[1]).requestId, "request-2");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("request log entry adds timestamp and runtime metadata", () => {
  const entry = createRequestLogEntry({ requestId: "request-2", method: "POST", path: "/api/auth/login", statusCode: 401, durationMs: 3 });
  assert.equal(Number.isNaN(Date.parse(entry.timestamp)), false);
  assert.equal(typeof entry.hostname, "string");
  assert.equal(typeof entry.platform, "string");
});
