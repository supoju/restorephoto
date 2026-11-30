import { DatabaseSync } from 'node:sqlite';
import { existsSync, writeFileSync } from 'node:fs';
import { D1Repository } from '../src/store/d1.js';
import { R12Scheduler } from '../src/queue/scheduler.js';

const [databasePath, jobId, token, nowValue, operation = 'paid', readyPath, gatePath, beforeCommitReadyPath, beforeCommitGatePath] = process.argv.slice(2);
const clockValues = String(nowValue).split(',').map(Number);
if (!databasePath || !jobId || !token || !['free', 'paid', 'expire-paid'].includes(operation) || !clockValues.length || clockValues.some((value) => !Number.isSafeInteger(value) || value < 0)) {
  throw new Error('usage: <database-path> <job-id> <dispatch-token> <now-seconds> [free|paid]');
}
let clockIndex = 0;
const now = () => clockValues[Math.min(clockIndex++, clockValues.length - 1)];

const db = new DatabaseSync(databasePath);
const binding = {
  prepare(sql) {
    return {
      bind(...args) {
        return {
          sql,
          args,
          first: async () => db.prepare(sql).get(...args) ?? null,
          all: async () => ({ results: db.prepare(sql).all(...args) }),
          run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
        };
      },
    };
  },
  async batch(statements) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const results = statements.map((statement) => ({ meta: { changes: Number(db.prepare(statement.sql).run(...statement.args).changes) } }));
      db.exec('COMMIT');
      return results;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  },
};

function waitForGate(path, timeoutMessage) {
  const deadline = Date.now() + 10_000;
  while (!existsSync(path)) {
    if (Date.now() >= deadline) throw new Error(timeoutMessage);
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5);
  }
}

try {
  // This test-only barrier ensures both independent processes are live before
  // either invokes the real scheduler claim. It avoids a misleading pair of
  // sequential child runs while retaining separate SQLite connections.
  if (readyPath || gatePath) {
    if (!readyPath || !gatePath) throw new Error('ready and gate paths must be supplied together');
    writeFileSync(readyPath, token, { flag: 'wx' });
    const deadline = Date.now() + 10_000;
    while (!existsSync(gatePath)) {
      if (Date.now() >= deadline) throw new Error('shared race barrier timed out');
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5);
    }
  }
  const repository = new D1Repository(binding, { now, randomUUID: () => token });
  if (beforeCommitReadyPath || beforeCommitGatePath) {
    if (!beforeCommitReadyPath || !beforeCommitGatePath) throw new Error('before-commit ready and gate paths must be supplied together');
    const atomic = repository.atomic.bind(repository);
    repository.atomic = async (statements) => {
      writeFileSync(beforeCommitReadyPath, token, { flag: 'wx' });
      waitForGate(beforeCommitGatePath, 'before-commit race barrier timed out');
      return atomic(statements);
    };
  }
  if (operation === 'expire-paid') {
    if (!(await repository.expireR12WaitingOutboxJob(jobId, 0, now()))) throw new Error('product paid expiry lost');
    process.exitCode = 0;
  } else {
    const scheduler = new R12Scheduler(repository, operation === 'free'
    ? { now, randomUUID: () => token, budget: { policyVersion: 'synthetic_file_race', freeReserveUsdMicros: 1, maxFreeAttemptsPerUtcDay: 100, maxFreeAttemptsPerPrincipalWindow: 2, principalWindowSeconds: 3600, maxReservedUsdMicrosTotal: 100, maxReservedUsdMicrosPerUtcDay: 100 } }
    : { now, randomUUID: () => token, paidBudget: { policyVersion: 'synthetic_file_race', reserveUsdMicros: 1, maxReservedUsdMicrosTotal: 100, maxAttempts: 10 } });
  // node:sqlite uses a zero busy timeout by default. Retrying only SQLITE_BUSY
  // in this file-backed contention harness lets the real durable scheduler
  // decide the loser; without it the test would count a driver lock exception
  // as a business admission result.
  let claim;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      claim = operation === 'free' ? await scheduler.claimFree(jobId) : await scheduler.claimPaid(jobId);
      break;
    } catch (error) {
      if (!/database is locked|SQLITE_BUSY/i.test(String(error?.message)) || attempt === 19) throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10);
    }
  }
    if (!claim) throw new Error('product scheduler claim lost');
  }
} finally {
  db.close();
}
