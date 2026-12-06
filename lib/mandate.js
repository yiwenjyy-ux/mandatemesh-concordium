// Payment Mandate policy model (ported from the HSK/EVM version, lib/mandate.js).
//
// A Mandate is the buyer's standing, bounded authorization:
//   - perTxCapMicroCcd   max amount of a single settlement (microCCD)
//   - totalCapMicroCcd   max cumulative settled amount under this mandate
//   - expiresAt          ISO timestamp; no settlement after this instant
//   - allowedSellers     Concordium account addresses that may be paid
//   - allowedPurposes    purpose strings that may be paid for (scope)
//   - buyer              the only account whose payments this mandate covers
//
// On HSK this was an EIP-712 signed object verified against a contract.
// On Concordium the enforcement point is the facilitator: it runs
// checkMandate() BEFORE adding its sponsor signature to the x402 exact
// (V1 sponsored) transaction — see facilitator/mandate-check.js. A failed
// check means no sponsor signature, no broadcast, no on-chain transaction.
import { createHash, randomBytes } from 'node:crypto';

export function mandateIdOf(mandate) {
  const canonical = JSON.stringify({
    buyer: mandate.buyer,
    allowedSellers: [...mandate.allowedSellers].sort(),
    allowedPurposes: [...mandate.allowedPurposes].sort(),
    perTxCapMicroCcd: mandate.perTxCapMicroCcd.toString(),
    totalCapMicroCcd: mandate.totalCapMicroCcd.toString(),
    expiresAt: mandate.expiresAt,
    nonce: mandate.nonce,
  });
  return createHash('sha256').update(canonical).digest('hex');
}

export function createMandate({ buyer, allowedSellers, allowedPurposes, perTxCapMicroCcd, totalCapMicroCcd, ttlSeconds = 3600 }) {
  const mandate = {
    buyer,
    allowedSellers,
    allowedPurposes,
    perTxCapMicroCcd: BigInt(perTxCapMicroCcd).toString(),
    totalCapMicroCcd: BigInt(totalCapMicroCcd).toString(),
    expiresAt: new Date(Date.now() + ttlSeconds * 1000).toISOString(),
    nonce: randomBytes(16).toString('hex'),
  };
  mandate.mandateId = mandateIdOf(mandate);
  return mandate;
}

/// The Mandate check layer. Pure function: returns { ok, reasons[] }.
/// `settledMicroCcd` is the cumulative amount already settled under this
/// mandate (the facilitator rebuilds it from its audit log).
export function checkMandate(mandate, { amountMicroCcd, payTo, purpose, settledMicroCcd, now = new Date() }) {
  const reasons = [];
  const amount = BigInt(amountMicroCcd);
  if (now > new Date(mandate.expiresAt)) reasons.push(`mandate expired at ${mandate.expiresAt}`);
  if (amount > BigInt(mandate.perTxCapMicroCcd))
    reasons.push(`per-tx cap exceeded: amount ${amount} microCCD > perTxCap ${mandate.perTxCapMicroCcd} microCCD`);
  if (BigInt(settledMicroCcd) + amount > BigInt(mandate.totalCapMicroCcd))
    reasons.push(`total cap exceeded: settled ${settledMicroCcd} + amount ${amount} > totalCap ${mandate.totalCapMicroCcd} microCCD`);
  if (!mandate.allowedSellers.includes(payTo))
    reasons.push(`seller not in mandate scope: payTo ${payTo} not in allowedSellers`);
  if (!mandate.allowedPurposes.includes(purpose))
    reasons.push(`purpose not in mandate scope: "${purpose}" not in allowedPurposes [${mandate.allowedPurposes.join(', ')}]`);
  return { ok: reasons.length === 0, reasons };
}

export function encodePaymentHeader(payload) {
  return Buffer.from(JSON.stringify(payload, (_, v) => (typeof v === 'bigint' ? v.toString() : v))).toString('base64');
}

export function decodePaymentHeader(header) {
  return JSON.parse(Buffer.from(header, 'base64').toString('utf8'));
}
