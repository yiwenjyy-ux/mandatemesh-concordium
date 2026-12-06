// Dashboard — static board over the local JSON data files.
// Data sources: data/agent-cards.json (Agent Card summaries),
// data/events.jsonl (business events), data/audit.jsonl (facilitator
// Mandate-check audit trail: approvals AND rejections). Account balances
// are read live from the testnet node when reachable (null otherwise).
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAccounts, balanceMicroCcd, microToCcd, EXPLORER_TX, EXPLORER_ACCOUNT, root } from '../lib/config.js';
import { EVENTS_FILE, AUDIT_FILE } from '../lib/log.js';

const PORT = Number(process.env.DASHBOARD_PORT || 4030);
const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, 'index.html'), 'utf8');
const accounts = loadAccounts();

function readJsonl(file, limit) {
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).slice(-limit).map((l) => JSON.parse(l)).reverse();
}

async function state() {
  const balances = {};
  for (const [role, acct] of Object.entries(accounts)) {
    try {
      const micro = await Promise.race([
        balanceMicroCcd(acct.address),
        new Promise((_, rej) => setTimeout(() => rej(new Error('grpc timeout')), 5000)),
      ]);
      balances[role] = { address: acct.address, microCcd: micro.toString(), ccd: microToCcd(micro), explorerUrl: EXPLORER_ACCOUNT(acct.address) };
    } catch {
      balances[role] = { address: acct.address, microCcd: null, ccd: null, explorerUrl: EXPLORER_ACCOUNT(acct.address) };
    }
  }
  const audit = readJsonl(AUDIT_FILE, 60);
  const receipts = audit.filter((a) => a.decision === 'approved' && a.txHash)
    .map((a) => ({ ts: a.ts, mandateId: a.mandateId, amountMicroCcd: a.amountMicroCcd, amountCcd: microToCcd(a.amountMicroCcd), payTo: a.payTo, txHash: a.txHash, explorerUrl: a.explorerUrl || EXPLORER_TX(a.txHash) }));
  const cards = JSON.parse(readFileSync(join(root, 'data', 'agent-cards.json'), 'utf8')).cards;
  return { network: 'Concordium testnet (ccd:4221332d34e1694168c2a0c0b3fd0f27)', accounts: balances, agentCards: cards, receipts, audit, events: readJsonl(EVENTS_FILE, 60) };
}

createServer(async (req, res) => {
  if (req.url === '/api/state') {
    try {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(await state()));
    } catch (e) {
      res.writeHead(500, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: e.message }));
    }
  } else {
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(html);
  }
}).listen(PORT, () => console.log(`dashboard on http://127.0.0.1:${PORT}`));
