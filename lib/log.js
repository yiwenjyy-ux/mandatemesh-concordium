// Append-only JSONL logs shared by seller / buyer / facilitator.
//   data/events.jsonl — business events (402 issued, signal delivered, receipts)
//   data/audit.jsonl  — facilitator Mandate-check audit trail (approvals AND rejections)
// The dashboard renders both files.
import { appendFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');
mkdirSync(dir, { recursive: true });
export const EVENTS_FILE = join(dir, 'events.jsonl');
export const AUDIT_FILE = join(dir, 'audit.jsonl');

export function logEvent(source, type, data = {}) {
  const rec = { ts: new Date().toISOString(), source, type, ...data };
  appendFileSync(EVENTS_FILE, JSON.stringify(rec) + '\n');
  console.log(`[${source}] ${type}`, JSON.stringify(data));
  return rec;
}

export function logAudit(data = {}) {
  const rec = { ts: new Date().toISOString(), ...data };
  appendFileSync(AUDIT_FILE, JSON.stringify(rec) + '\n');
  console.log(`[facilitator] audit ${rec.decision}`, JSON.stringify(data));
  return rec;
}
