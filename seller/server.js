// Seller / Service Agent — sells trading signals over an x402-gated API.
// Ported from the HSK version (agents/seller/server.js); the HTTP flow is
// unchanged, payment verification/settlement is delegated to the
// Concordium facilitator service (@x402/concordium exact, native CCD,
// sponsored — the facilitator pays the energy).
//
//   POST /api/mandates                  register a buyer Mandate (forwarded to facilitator)
//   GET  /api/signal?mandateId&task&purpose
//        no X-PAYMENT header  -> 402 + x402 payment requirements (native CCD)
//        with X-PAYMENT       -> facilitator Mandate check + settle, then signal
//                                (403 with reasons if the Mandate check rejects)
//   GET  /health
import { createServer } from 'node:http';
import { CONCORDIUM_TESTNET_CAIP2, CCD_ASSET_IDENTIFIER } from '@x402/concordium';
import { loadAccounts, EXPLORER_TX } from '../lib/config.js';
import { decodePaymentHeader } from '../lib/mandate.js';
import { makeSignal } from '../lib/signal.js';
import { logEvent } from '../lib/log.js';

const PORT = Number(process.env.SELLER_PORT || 4021);
const FACILITATOR_URL = process.env.FACILITATOR_URL || 'http://127.0.0.1:4022';
const PRICE_MICROCCD = process.env.SIGNAL_PRICE_MICROCCD || '1000000'; // 1 CCD per signal

const accounts = loadAccounts();

function json(res, code, obj, headers = {}) {
  res.writeHead(code, { 'content-type': 'application/json', ...headers });
  res.end(JSON.stringify(obj, (_, v) => (typeof v === 'bigint' ? v.toString() : v)));
}
async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

function paymentRequirements(mandateId, task) {
  return {
    scheme: 'exact',
    network: CONCORDIUM_TESTNET_CAIP2,
    asset: CCD_ASSET_IDENTIFIER,
    amount: PRICE_MICROCCD,
    payTo: accounts.seller.address,
    resource: `http://127.0.0.1:${PORT}/api/signal`,
    description: 'MandateMesh trading signal',
    mimeType: 'application/json',
    maxTimeoutSeconds: 600,
    extra: { feePayer: accounts.facilitator.address, mandateId, taskId: task },
  };
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    if (url.pathname === '/health') return json(res, 200, { ok: true, seller: accounts.seller.address, priceMicroCcd: PRICE_MICROCCD });

    if (req.method === 'POST' && url.pathname === '/api/mandates') {
      const body = await readBody(req);
      const r = await fetch(`${FACILITATOR_URL}/mandates`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
      });
      const out = await r.json();
      if (!r.ok) return json(res, r.status, out);
      logEvent('seller', 'mandate_registered', { mandateId: out.mandateId, buyer: body.mandate?.buyer });
      return json(res, 200, out);
    }

    if (req.method === 'GET' && url.pathname === '/api/signal') {
      const mandateId = url.searchParams.get('mandateId');
      const task = url.searchParams.get('task');
      const purpose = url.searchParams.get('purpose') || 'signal-purchase';
      if (!mandateId) return json(res, 400, { error: 'missing mandateId — POST /api/mandates first' });
      if (!task) return json(res, 400, { error: 'missing task param' });
      const requirements = paymentRequirements(mandateId, task);
      const paymentHeader = req.headers['x-payment'];
      if (!paymentHeader) {
        logEvent('seller', 'payment_required', { mandateId, task, amountMicroCcd: PRICE_MICROCCD });
        return json(res, 402, { x402Version: 2, error: 'Payment required', accepts: [requirements] });
      }
      const paymentPayload = decodePaymentHeader(paymentHeader);
      const r = await fetch(`${FACILITATOR_URL}/settle`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ paymentPayload, requirements, mandateId, purpose }),
      });
      const out = await r.json();
      if (!r.ok) {
        logEvent('seller', 'settlement_rejected', { mandateId, task, stage: out.stage, reasons: out.reasons });
        return json(res, r.status, { error: 'settlement_rejected', stage: out.stage, reasons: out.reasons });
      }
      const signal = makeSignal(task);
      const receipt = { txHash: out.txHash, explorerUrl: out.explorerUrl || EXPLORER_TX(out.txHash), amountMicroCcd: PRICE_MICROCCD, payTo: accounts.seller.address, mandateId };
      logEvent('seller', 'signal_delivered', { task, direction: signal.direction, txHash: out.txHash });
      return json(res, 200, { signal, receipt }, { 'x-payment-response': out.txHash });
    }

    return json(res, 404, { error: 'not found' });
  } catch (e) {
    logEvent('seller', 'error', { message: e.message });
    return json(res, 400, { error: e.message });
  }
}).listen(PORT, () => console.log(`seller agent on http://127.0.0.1:${PORT} (seller ${accounts.seller.address}, price ${PRICE_MICROCCD} microCCD)`));
