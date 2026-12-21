import app from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./config/database.js";
import { startAuditReconciliationWorker } from "./modules/audit/audit-reconciliation.worker.js";

const stopAuditReconciliationWorker = startAuditReconciliationWorker();

const server = app.listen(env.PORT, () => {
  console.log(`E-Voting Backend dang chay tai http://localhost:${env.PORT}`);
});

async function shutdown() {
  console.log("Dang dong Backend...");
  stopAuditReconciliationWorker();
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
