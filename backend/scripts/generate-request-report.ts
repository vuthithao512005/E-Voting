import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

type LogEntry = { timestamp: string; method: string; statusCode: number; durationMs: number };
function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

async function main() {
  const logDirectory = path.resolve(process.cwd(), "logs");
  const reportDirectory = path.resolve(process.cwd(), "reports");
  const names = (await readdir(logDirectory)).filter(name => /^requests-\d{4}-\d{2}-\d{2}(?:-\d+)?\.log$/.test(name)).sort();
  if (names.length === 0) throw new Error("Khong tim thay request log trong backend/logs.");
  const aggregates = new Map<string, { count: number; duration: number }>();
  let skipped = 0;
  for (const name of names) {
    const content = await readFile(path.join(logDirectory, name), "utf8");
    for (const line of content.split(/\r?\n/)) {
      if (!line.trim()) continue;
      try {
        const item = JSON.parse(line) as Partial<LogEntry>;
        if (typeof item.timestamp !== "string" || typeof item.method !== "string" || !Number.isInteger(item.statusCode) || typeof item.durationMs !== "number" || !Number.isFinite(item.durationMs) || item.durationMs < 0) { skipped += 1; continue; }
        const key = [item.timestamp.slice(0, 10), item.method, item.statusCode].join("|");
        const current = aggregates.get(key) ?? { count: 0, duration: 0 };
        current.count += 1; current.duration += item.durationMs; aggregates.set(key, current);
      } catch { skipped += 1; }
    }
  }
  const rows = [...aggregates.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => {
    const [date, method, status] = key.split("|");
    return [date, method, status, value.count, (value.duration / value.count).toFixed(2)].map(csvCell).join(",");
  });
  await mkdir(reportDirectory, { recursive: true });
  const date = new Date().toISOString().slice(0, 10);
  const output = path.join(reportDirectory, "request-summary-" + date + ".csv");
  await writeFile(output, ["date,method,statusCode,requestCount,averageDurationMs", ...rows].join("\n") + "\n", "utf8");
  process.stdout.write("Bao cao da tao: " + output + "\nSo nhom thong ke: " + rows.length + "\nDong log khong hop le bo qua: " + skipped + "\n");
}
main().catch(error => { console.error("Tao bao cao that bai:", error instanceof Error ? error.message : error); process.exitCode = 1; });
