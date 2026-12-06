// Facilitator core — the Mandate check layer (this port's centerpiece).
//
// Settlement path for an x402 `exact` payment on Concordium:
//   buyer signs a V1 sponsored transaction as sender (sponsor slot empty)
//   -> facilitator MUST run the Mandate check first
//   -> only if the check passes does the facilitator verify the payment
//      with @x402/concordium and add its sponsor signature / settle.
// A failed Mandate check => NO sponsor signature, NO broadcast, NO
// on-chain transaction — and the rejection (with reasons) is written to
// the audit log (data/audit.jsonl) as展示able evidence.
//
// Cumulative spend per mandate is rebuilt from the audit log on startup,
// so restarts cannot reset the total cap.
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as sdk from '@concordium/web-sdk';
import { CONCORDIUM_TESTNET_CAIP2, toConcordiumFacilitatorSigner } from '@x402/concordium';
import { ExactConcordiumScheme as FacilitatorScheme } from '@x402/concordium/exact/facilitator';
import { loadAccounts, signerFor, GRPC_HOST, GRPC_PORT, EXPLORER_TX, root } from '../lib/config.js';
import { checkMandate, mandateIdOf } from '../lib/mandate.js';
import { logAudit, logEvent, AUDIT_FILE } from '../lib/log.js';

const MANDATES_FILE = join(root, 'data', 'mandates.json');

export function createFacilitator() {
  const accounts = loadAccounts();
  const mandates = new Map(); // mandateId -> mandate
  if (existsSync(MANDATES_FILE)) {
    for (const m of JSON.parse(readFileSync(MANDATES_FILE, 'utf8'))) mandates.set(m.mandateId, m);
  }
  const settledByMandate = new Map(); // mandateId -> BigInt microCCD settled
  if (existsSync(AUDIT_FILE)) {
    for (const line of readFileSync(AUDIT_FILE, 'utf8').trim().split('\n').filter(Boolean)) {
      const rec = JSON.parse(line);
      if (rec.decision === 'approved' && rec.mandateId)
        settledByMandate.set(rec.mandateId, (settledByMandate.get(rec.mandateId) || 0n) + BigInt(rec.amountMicroCcd));
    }
  }

  const facSigner = toConcordiumFacilitatorSigner(
    accounts.facilitator.address,
    signerFor('facilitator'),
    { host: GRPC_HOST, port: GRPC_PORT, useTls: true, network: CONCORDIUM_TESTNET_CAIP2 },
  );
  const scheme = new FacilitatorScheme({ signer: facSigner });

  function persistMandates() {
    writeFileSync(MANDATES_FILE, JSON.stringify([...mandates.values()], null, 2));
  }

  function registerMandate(mandate) {
    if (!mandate || !mandate.buyer || !Array.isArray(mandate.allowedSellers) || !Array.isArray(mandate.allowedPurposes))
      throw new Error('malformed mandate');
    const id = mandateIdOf(mandate);
    if (id !== mandate.mandateId) throw new Error(`mandateId mismatch: computed ${id}, got ${mandate.mandateId}`);
    if (mandate.buyer !== accounts.buyer.address)
      throw new Error(`mandate buyer ${mandate.buyer} is not the known buyer account`);
    mandates.set(id, mandate);
    persistMandates();
    logEvent('facilitator', 'mandate_registered', {
      mandateId: id, buyer: mandate.buyer, perTxCapMicroCcd: mandate.perTxCapMicroCcd,
      totalCapMicroCcd: mandate.totalCapMicroCcd, expiresAt: mandate.expiresAt,
      allowedSellers: mandate.allowedSellers, allowedPurposes: mandate.allowedPurposes,
    });
    return id;
  }

  function mandateState(mandateId) {
    const m = mandates.get(mandateId);
    if (!m) return null;
    return { mandate: m, settledMicroCcd: (settledByMandate.get(mandateId) || 0n).toString() };
  }

  /// settle({ paymentPayload, requirements, mandateId, purpose })
  /// -> { ok:true, settle, txHash, explorerUrl } | { ok:false, stage, reasons[] }
  async function settle({ paymentPayload, requirements, mandateId, purpose }) {
    const base = {
      mandateId, purpose,
      amountMicroCcd: requirements.amount?.toString(),
      payTo: requirements.payTo,
      network: requirements.network,
    };
    const mandate = mandates.get(mandateId);
    if (!mandate) {
      const reasons = [`unknown mandateId ${mandateId} — no sponsor signature issued`];
      logAudit({ ...base, decision: 'rejected', stage: 'mandate_check', reasons, txHash: null });
      return { ok: false, stage: 'mandate_check', reasons };
    }

    // === Mandate check layer: runs BEFORE any sponsor signature ===
    const settled = settledByMandate.get(mandateId) || 0n;
    const check = checkMandate(mandate, {
      amountMicroCcd: requirements.amount, payTo: requirements.payTo, purpose, settledMicroCcd: settled,
    });
    if (!check.ok) {
      logAudit({ ...base, decision: 'rejected', stage: 'mandate_check', reasons: check.reasons, settledMicroCcd: settled.toString(), txHash: null });
      logEvent('facilitator', 'mandate_rejected', { mandateId, reasons: check.reasons });
      return { ok: false, stage: 'mandate_check', reasons: check.reasons };
    }
    logEvent('facilitator', 'mandate_check_passed', { mandateId, amountMicroCcd: base.amountMicroCcd, purpose });

    // Mandate OK -> cryptographic verify via the official x402 scheme.
    const verifyRes = await scheme.verify(paymentPayload, requirements);
    if (!verifyRes.isValid) {
      const reasons = [`x402 verify failed: ${verifyRes.invalidReason || 'unknown'}`];
      logAudit({ ...base, decision: 'rejected', stage: 'x402_verify', reasons, txHash: null });
      return { ok: false, stage: 'x402_verify', reasons };
    }

    // Verify OK -> facilitator adds sponsor signature and settles on-chain.
    const settleRes = await scheme.settle(paymentPayload, requirements);
    if (!settleRes.success) {
      const reasons = [`x402 settle failed: ${settleRes.errorReason || 'unknown'}`];
      logAudit({ ...base, decision: 'rejected', stage: 'x402_settle', reasons, txHash: null });
      return { ok: false, stage: 'x402_settle', reasons };
    }
    const txHash = settleRes.transaction;
    settledByMandate.set(mandateId, settled + BigInt(requirements.amount));
    logAudit({
      ...base, decision: 'approved', stage: 'settled', reasons: [],
      settledMicroCcd: (settled + BigInt(requirements.amount)).toString(),
      txHash, explorerUrl: EXPLORER_TX(txHash), payer: settleRes.payer || accounts.buyer.address,
    });
    logEvent('facilitator', 'settled', { mandateId, amountMicroCcd: base.amountMicroCcd, txHash, explorerUrl: EXPLORER_TX(txHash) });
    return { ok: true, settle: settleRes, txHash, explorerUrl: EXPLORER_TX(txHash) };
  }

  return { registerMandate, mandateState, settle, accounts };
}
