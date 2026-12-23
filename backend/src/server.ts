import app from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./config/database.js";
import { startAuditReconciliationWorker } from "./modules/audit/audit-reconciliation.worker.js";
import { startElectionScheduleWorker } from "./modules/system/election-schedule.worker.js";
import { createGracefulShutdown } from "./modules/system/graceful-shutdown.js";

const stopAuditReconciliationWorker = startAuditReconciliationWorker();
const stopElectionScheduleWorker = startElectionScheduleWorker();

const server = app.listen(env.PORT, () => {
  console.log(`E-Voting Backend dang chay tai http://localhost:${env.PORT}`);
});

const shutdown = createGracefulShutdown({
  server,
  stopWorker: () => {
    stopAuditReconciliationWorker();
    stopElectionScheduleWorker();
  },
  disconnect: () => prisma.$disconnect()
});

process.on("SIGINT", () => {
  void shutdown("SIGINT").then(success => {
    if (!success) process.exitCode = 1;
  });
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM").then(success => {
    if (!success) process.exitCode = 1;
  });
});
