import assert from "node:assert/strict";
import { test } from "node:test";
import type { Server } from "node:http";
import { createGracefulShutdown } from "../src/modules/system/graceful-shutdown.js";

function createFakeServer() {
  let closeCallback: ((error?: Error) => void) | undefined;
  let closeCalls = 0;
  let idleCloseCalls = 0;
  let allCloseCalls = 0;

  const server = {
    close(callback: (error?: Error) => void) {
      closeCalls += 1;
      closeCallback = callback;
      return this;
    },
    closeIdleConnections() {
      idleCloseCalls += 1;
    },
    closeAllConnections() {
      allCloseCalls += 1;
    }
  } as unknown as Server;

  return {
    server,
    completeClose(error?: Error) {
      closeCallback?.(error);
    },
    counts() {
      return { closeCalls, idleCloseCalls, allCloseCalls };
    }
  };
}

test("graceful shutdown stops the worker and disconnects the database once", async () => {
  const fake = createFakeServer();
  let stopped = 0;
  let disconnected = 0;
  const shutdown = createGracefulShutdown({
    server: fake.server,
    stopWorker: () => { stopped += 1; },
    disconnect: async () => { disconnected += 1; },
    timeoutMs: 1000,
    log: () => undefined
  });

  const first = shutdown("SIGTERM");
  const second = shutdown("SIGINT");
  assert.equal(first, second);
  assert.deepEqual(fake.counts(), { closeCalls: 1, idleCloseCalls: 1, allCloseCalls: 0 });
  assert.equal(stopped, 1);

  fake.completeClose();
  assert.equal(await first, true);
  assert.equal(disconnected, 1);
});

test("graceful shutdown reports HTTP close and database disconnect failures", async () => {
  const fake = createFakeServer();
  const shutdown = createGracefulShutdown({
    server: fake.server,
    stopWorker: () => undefined,
    disconnect: async () => { throw new Error("database unavailable"); },
    timeoutMs: 1000,
    log: () => undefined
  });

  const result = shutdown("SIGTERM");
  fake.completeClose(new Error("socket close failed"));
  assert.equal(await result, false);
});

test("graceful shutdown force-closes connections after its deadline", async () => {
  const fake = createFakeServer();
  let disconnected = 0;
  const shutdown = createGracefulShutdown({
    server: fake.server,
    stopWorker: () => undefined,
    disconnect: async () => { disconnected += 1; },
    timeoutMs: 5,
    log: () => undefined
  });

  assert.equal(await shutdown("SIGTERM"), false);
  assert.deepEqual(fake.counts(), { closeCalls: 1, idleCloseCalls: 1, allCloseCalls: 1 });
  assert.equal(disconnected, 1);
});

test("graceful shutdown rejects an invalid timeout", () => {
  const fake = createFakeServer();
  assert.throws(() => createGracefulShutdown({
    server: fake.server,
    stopWorker: () => undefined,
    disconnect: async () => undefined,
    timeoutMs: 0
  }));
});
