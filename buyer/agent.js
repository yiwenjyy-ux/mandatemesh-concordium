// Buyer Agent — buys one signal under a Payment Mandate.
// Ported from the HSK version (agents/buyer/agent.js); orchestration is
// unchanged, the payment leg is @x402/concordium exact (native CCD):
//
//   issue Mandate (caps + scope) -> register via seller -> GET signal
//   -> 402 + requirements -> sign V1 sponsored tx as sender (sponsor slot
//   empty) -> resend with X-PAYMENT -> facilitator Mandate check + settle
//   -> signal delivered -> write receipt event to data/events.jsonl.
//
// If the facilitator's Mandate check rejects (e.g. amount over the per-tx
// cap), the buyer records a `mandate_rejected` event and exits cleanly —
// no on-chain transaction exists for the rejected attempt.
// Env knobs: MANDATE_PER_TX_MICROCCD, MANDATE_TOTAL_MICROCCD,
//            MANDATE_TTL_SECONDS, PURPOSE, SELLER_URL
import * as sdk from '@concordium/web-sdk';
import { ExactConcordiumScheme as ClientScheme } from '@x402/concordium/exact/client';
import { loadAccounts, signerFor } from '../lib/config.js';
import { createMandate, encodePaymentHeader } from '../lib/mandate.js';
import { logEvent } from '../lib/log.js';

const SELLER_URL = process.env.SELLER_URL || 'http://127.0.0.1:4021';
const PURPOSE = process.env.PURPOSE || 'signal-purchase';

const accounts = loadAccounts();
const buyer = accounts.buyer.address;
console.log(`buyer agent ${buyer} via seller ${accounts.seller.address}, facilitator/sponsor ${accounts.facilitator.address}`);

// 1) Issue the Payment Mandate (bounded standing authorization)
const mandate = createMandate({
  buyer,
  allowedSellers: [accounts.seller.address],
  allowedPurposes: [PURPOSE],
  perTxCapMicroCcd: process.env.MANDATE_PER_TX_MICROCCD || '5000000', // default cap 5 CCD
  totalCapMicroCcd: process.env.MANDATE_TOTAL_MICROCCD || '10000000', // default cap 10 CCD
  ttlSeconds: Number(process.env.MANDATE_TTL_SECONDS || 3600),
});
const reg = await fetch(`${SELLER_URL}/api/mandates`, {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mandate }),
}).then((r) => r.json());
if (!reg.mandateId) throw new Error(`mandate registration failed: ${JSON.stringify(reg)}`);
console.log(`mandate registered: ${reg.mandateId} (perTxCap ${mandate.perTxCapMicroCcd} microCCD, totalCap ${mandate.totalCapMicroCcd} microCCD, purpose "${PURPOSE}")`);
logEvent('buyer', 'mandate_issued', { mandateId: reg.mandateId, perTxCapMicroCcd: mandate.perTxCapMicroCcd, totalCapMicroCcd: mandate.totalCapMicroCcd, expiresAt: mandate.expiresAt, purpose: PURPOSE });

// 2) Request the paid signal -> expect HTTP 402
const task = `signal-${Date.now()}`;
const first = await fetch(`${SELLER_URL}/api/signal?mandateId=${reg.mandateId}&task=${task}&purpose=${encodeURIComponent(PURPOSE)}`);
console.log(`first request status: ${first.status} (expect 402)`);
if (first.status !== 402) throw new Error(`expected 402, got ${first.status}: ${await first.text()}`);
const body402 = await first.json();
const requirements = body402.accepts[0];
console.log('payment requirements:', JSON.stringify(requirements));

// 3) Sign the payment payload (sender signature only; sponsor slot empty)
const clientScheme = new ClientScheme({
  accountAddress: sdk.AccountAddress.fromBase58(buyer),
  signer: signerFor('buyer'),
});
const partial = await clientScheme.createPaymentPayload(2, requirements);
const paymentPayload = { x402Version: 2, accepted: requirements, payload: partial.payload };
console.log('payment payload created (buyer signed as sender; sponsor slot empty)');

// 4) Resend with payment -> facilitator Mandate check + sponsored settle -> signal
const paid = await fetch(`${SELLER_URL}/api/signal?mandateId=${reg.mandateId}&task=${task}&purpose=${encodeURIComponent(PURPOSE)}`, {
  headers: { 'x-payment': encodePaymentHeader(paymentPayload) },
});
const result = await paid.json();
if (paid.status === 403 && result.error === 'settlement_rejected') {
  console.log(`MANDATE REJECTED by facilitator (stage ${result.stage}): ${result.reasons.join('; ')}`);
  console.log('No sponsor signature was issued and no on-chain transaction was created for this attempt.');
  logEvent('buyer', 'mandate_rejected', { mandateId: reg.mandateId, task, stage: result.stage, reasons: result.reasons });
  process.exit(0);
}
if (!paid.ok) throw new Error(`paid request failed (${paid.status}): ${JSON.stringify(result)}`);
console.log('signal received:', JSON.stringify(result.signal));
console.log('receipt:', JSON.stringify(result.receipt));
logEvent('buyer', 'receipt_received', { mandateId: reg.mandateId, task, direction: result.signal.direction, txHash: result.receipt.txHash, explorerUrl: result.receipt.explorerUrl, amountMicroCcd: result.receipt.amountMicroCcd });
console.log('buyer agent run complete');
