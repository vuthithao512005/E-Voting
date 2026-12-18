import { appendFile, mkdir, stat } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { EventEmitter } from "node:events";

export type RequestLogEntry = { timestamp: string; requestId: string; method: string; path: string; statusCode: number; durationMs: number; hostname: string; platform: string };
export const systemEvents = new EventEmitter();
const LOG_DIRECTORY = path.resolve(process.cwd(), "logs");
const MAX_LOG_SIZE = 5 * 1024 * 1024;

async function resolveLogFile(): Promise<string> {
  await mkdir(LOG_DIRECTORY, { recursive: true });
  const baseName = "requests-" + new Date().toISOString().slice(0, 10);
  let filePath = path.join(LOG_DIRECTORY, baseName + ".log");
  try {
    const current = await stat(filePath);
    if (current.size >= MAX_LOG_SIZE) {
      let index = 1;
      while (true) {
        const candidate = path.join(LOG_DIRECTORY, baseName + "-" + index + ".log");
        try { await stat(candidate); index += 1; }
        catch { filePath = candidate; break; }
      }
    }
  } catch { /* Daily log does not exist yet. */ }
  return filePath;
}

export async function writeRequestLog(entry: RequestLogEntry): Promise<void> {
  const filePath = await resolveLogFile();
  await appendFile(filePath, JSON.stringify(entry) + "\n", "utf8");
  systemEvents.emit("request.logged", entry);
}

export function createRequestLogEntry(input: Omit<RequestLogEntry, "timestamp" | "hostname" | "platform">): RequestLogEntry {
  return { ...input, timestamp: new Date().toISOString(), hostname: os.hostname(), platform: os.platform() };
}