// Independent Registry verification for the seller (token 1832).
// Buyer-side pre-payment check: calls official MCP verify_agent_card,
// recomputes SHA-256 of hosted + local seller card, checks payTo account.
// Does not modify buyer/agent.js main flow. No secrets used.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const MCP = 'https://agent-registry-mcp.concordium.com/mcp';
const SELLER_TOKEN_ID = '1832';
const SELLER_ACCOUNT = '4EwtwXqUpczLaCVjHJQ91JTK4fXd6AcHUMrTTxNUvQchexfFsK';
const EXPECTED_HASH = '0dfc10c93d1c3adbcca29ae3d14b21ec1a1704adfb316e37088866c60ff8064e';
const CARD_URL = 'https://raw.githubusercontent.com/yiwenjyy-ux/mandatmesh/master/concordium-registry/seller-agent-card.json';
const REGISTER_TX = '66d82ee16913fde6795b3d3499ebedfeaba81291ce210dd08b77f67d3cc1536b';

let rpcId = 1;
async function mcpRaw(method, params) {
  const res = await fetch(MCP, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: ++rpcId, method, params }) });
  const body = await res.text();
  try { return JSON.parse(body); } catch {
    const line = body.split('\n').find(l => l.startsWith('data:'));
    return JSON.parse(line.slice(5));
  }
}
async function mcpCall(name, args) {
  const parsed = await mcpRaw('tools/call', { name, arguments: args });
  if (parsed.error) throw new Error('MCP error: ' + JSON.stringify(parsed.error));
  const text = (parsed.result?.content ?? []).filter(c => c.type === 'text').map(c => c.text).join('');
  try { return JSON.parse(text); } catch { return text; }
}

const out = { ts: new Date().toISOString(), network: 'testnet', sellerTokenId: SELLER_TOKEN_ID, sellerAccount: SELLER_ACCOUNT, expectedHash: EXPECTED_HASH, cardUrl: CARD_URL, registerTx: REGISTER_TX };

// Discover tool schema (saved for evidence)
try {
  const list = await mcpRaw('tools/list', {});
  const tools = list.result?.tools ?? [];
  out.mcpTools = tools.map(t => t.name);
  out.verifyAgentCardSchema = tools.find(t => t.name === 'verify_agent_card') || null;
  console.log('MCP tools:', out.mcpTools.join(', '));
  console.log('verify_agent_card schema:', JSON.stringify(out.verifyAgentCardSchema));
} catch (e) { out.toolsListError = e.message; console.log('tools/list failed', e.message); }

// Try verify_agent_card with plausible arg shapes based on registration usage
let verify = null; let verifyAttempts = [];
const attempts = [
  { network: 'testnet', token_id: SELLER_TOKEN_ID },
  { network: 'testnet', token_id: 1832 },
  { network: 'testnet', tokenId: SELLER_TOKEN_ID },
  { network: 'testnet', agent_id: SELLER_TOKEN_ID },
];
for (const args of attempts) {
  try {
    const r = await mcpCall('verify_agent_card', args);
    verifyAttempts.push({ args, result: r });
    console.log('verify attempt', JSON.stringify(args), '=>', JSON.stringify(r).slice(0,2000));
    if (r && typeof r === 'object' && !r.error && (JSON.stringify(r).includes('match') || JSON.stringify(r).toLowerCase().includes('active') || r.agent_uri || r.metadata_hash)) { verify = r; break; }
  } catch (e) { verifyAttempts.push({ args, error: e.message }); console.log('verify attempt failed', JSON.stringify(args), e.message); }
}
out.verifyAttempts = verifyAttempts;
out.verifyAgentCard = verify;

// Hosted card hash
const hostedRes = await fetch(CARD_URL);
const hostedBytes = Buffer.from(await hostedRes.arrayBuffer());
const hostedHash = createHash('sha256').update(hostedBytes).digest('hex');
const localBytes = readFileSync(join(here, 'seller-agent-card.json'));
const localHash = createHash('sha256').update(localBytes).digest('hex');
const hostedCard = JSON.parse(hostedBytes.toString('utf8'));
out.hostedCard = { httpStatus: hostedRes.status, sha256: hostedHash, bytes: hostedBytes.length };
out.localCard = { sha256: localHash, bytes: localBytes.length };
out.hashMatchesExpected = hostedHash === EXPECTED_HASH && localHash === EXPECTED_HASH;
out.hostedEqualsLocal = hostedBytes.equals(localBytes);

// PayTo / account consistency: extract all occurrences of seller account in card
const cardText = hostedBytes.toString('utf8');
out.cardContainsSellerAccount = cardText.includes(SELLER_ACCOUNT);
// Parse extension agentWallet / owner
try {
  const ext = hostedCard.capabilities?.extensions?.[0]?.params || {};
  out.cardAgentWallet = ext.agentWallet || null;
  out.cardOwner = ext.owner?.account || null;
  out.cardX402Service = ext.services?.x402 || null;
  out.payToConsistent = !!(ext.agentWallet && ext.agentWallet.endsWith(SELLER_ACCOUNT) && (ext.services?.x402 || '').includes(SELLER_ACCOUNT));
} catch (e) { out.payToError = e.message; }

out.summary = {
  hashMatchesExpected: out.hashMatchesExpected,
  hostedEqualsLocal: out.hostedEqualsLocal,
  payToConsistent: !!out.payToConsistent,
  verifyAgentCardReturned: !!verify,
  verifyRaw: verify,
};
console.log(JSON.stringify(out.summary, null, 2));
const outPath = join(here, '..', 'evidence', 'fullloop-registry-verify.json');
writeFileSync(outPath, JSON.stringify(out, null, 2));
console.log('wrote', outPath);
