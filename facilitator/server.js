// Facilitator service (HTTP) — wraps facilitator/mandate-check.js.
//
//   POST /mandates   register a buyer-issued Payment Mandate policy
//   GET  /mandates/:id   mandate + cumulative settled amount
//   POST /settle     { paymentPayload, requirements, mandateId, purpose }
//                    -> Mandate check -> x402 verify -> sponsored settle.
//                    Mandate failures return 403 with reasons; nothing is
//                    signed or broadcast in that case (see audit log).
//   GET  /health
import { createServer } from 'node:http';
import { createFacilitator } from './mandate-check.js';

const PORT = Number(process.env.FACILITATOR_PORT || 4022);
const facilitator = createFacilitator();

function json(res, code, obj) {
  res.writeHead(code, { 'content-type': 'application/json' });
  res.end(JSON.stringify(obj, (_, v) => (typeof v === 'bigint' ? v.toString() : v)));
}
async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    if (url.pathname === '/health')
      return json(res, 200, { ok: true, facilitator: facilitator.accounts.facilitator.address, buyer: facilitator.accounts.buyer.address, seller: facilitator.accounts.seller.address });

    if (req.method === 'POST' && url.pathname === '/mandates') {
      const { mandate } = await readBody(req);
      const mandateId = facilitator.registerMandate(mandate);
      return json(res, 200, { mandateId });
    }

    if (req.method === 'GET' && url.pathname.startsWith('/mandates/')) {
      const state = facilitator.mandateState(decodeURIComponent(url.pathname.slice('/mandates/'.length)));
      if (!state) return json(res, 404, { error: 'unknown mandateId' });
      return json(res, 200, state);
    }

    if (req.method === 'POST' && url.pathname === '/settle') {
      const { paymentPayload, requirements, mandateId, purpose } = await readBody(req);
      const result = await facilitator.settle({ paymentPayload, requirements, mandateId, purpose });
      if (!result.ok) return json(res, 403, { error: 'settlement_rejected', stage: result.stage, reasons: result.reasons });
      return json(res, 200, { success: true, txHash: result.txHash, explorerUrl: result.explorerUrl, settle: result.settle });
    }

    return json(res, 404, { error: 'not found' });
  } catch (e) {
    return json(res, 400, { error: e.message });
  }
}).listen(PORT, () => console.log(`facilitator on http://127.0.0.1:${PORT} (sponsor ${facilitator.accounts.facilitator.address})`));
