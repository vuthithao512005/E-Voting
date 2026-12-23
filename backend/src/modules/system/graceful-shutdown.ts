import type { Server } from "node:http";

type GracefulShutdownOptions = {
  server: Pick<Server, "close" | "closeIdleConnections" | "closeAllConnections">;
  stopWorker: () => void;
  disconnect: () => Promise<unknown>;
  timeoutMs?: number;
  log?: (message: string) => void;
};

/**
 * Stop background work, drain active HTTP requests, then disconnect the database.
 * A bounded timeout prevents a stuck request from blocking process termination.
 */
export function createGracefulShutdown(options: GracefulShutdownOptions) {
  const timeoutMs = options.timeoutMs ?? 10_000;
  const log = options.log ?? console.info;
  let shutdownPromise: Promise<boolean> | undefined;

  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1) {
    throw new Error("timeoutMs must be a positive safe integer.");
  }

  return (signal: string): Promise<boolean> => {
    if (shutdownPromise) return shutdownPromise;

    options.stopWorker();
    log("Nhan tin hieu " + signal + "; bat dau dong Backend an toan.");

    shutdownPromise = new Promise(resolve => {
      let finalized = false;
      const finalize = async (graceful: boolean) => {
        if (finalized) return;
        finalized = true;
        clearTimeout(timeout);

        try {
          await options.disconnect();
          log("Da ngat ket noi PostgreSQL.");
        } catch (error) {
          const detail = error instanceof Error ? error.message : "Unknown database disconnect error.";
          log("Loi khi ngat ket noi PostgreSQL: " + detail.slice(0, 250));
          graceful = false;
        }

        resolve(graceful);
      };

      const timeout = setTimeout(() => {
        log("Qua thoi gian cho; dong cac ket noi HTTP con lai.");
        options.server.closeAllConnections();
        void finalize(false);
      }, timeoutMs);

      options.server.close(error => {
        if (error) {
          log("Loi khi dong HTTP server: " + error.message);
        }
        void finalize(!error);
      });
      options.server.closeIdleConnections();
    });

    return shutdownPromise;
  };
}
