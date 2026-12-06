// Deterministic signal engine — chain-independent business logic reused
// from the HSK version (agents/seller/server.js makeSignal). The pseudo-
// momentum is derived from a hash of the task id + current minute bucket,
// so buyer and seller agree on the signal for a given task without a feed.
import { createHash } from 'node:crypto';

export function makeSignal(task) {
  const bucket = Math.floor(Date.now() / 60000);
  const h = createHash('sha256').update(`${task}:${bucket}`).digest();
  const driftBps = (h.readUInt32BE(0) % 300) - 150; // [-150, +149] bps
  const direction = driftBps > 30 ? 'LONG' : driftBps < -30 ? 'SHORT' : 'FLAT';
  return {
    taskId: task,
    pair: 'CCD/USD (signal only — no trade executed in this port)',
    driftBps,
    direction,
    confidence: Math.min(95, 55 + Math.floor(Math.abs(driftBps) / 3)),
    venue: 'MandateMesh signal feed (Concordium testnet demo)',
    issuedAt: new Date().toISOString(),
  };
}
