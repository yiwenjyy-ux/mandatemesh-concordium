# MandateMesh — Encode Club Submission Copy (Concordium Trusted Agents Hackathon)

> Draft prepared for the project page on Encode Club. Deadline: 9 December 2026, 23:59 UTC.
> All copy below is final wording for each submission field. Replace the placeholders
> listed at the top before submitting. Nothing here claims results that are not yet
> evidenced — see the honesty notes inline.

## ⚠️ Placeholder checklist (replace ALL before submitting)

| Item | What goes there | Status |
|---|---|---|
| Public code repository URL | https://github.com/yiwenjyy-ux/mandatemesh-concordium | ✅ filled 2026-12-07 |
| `https://youtu.be/6w30T8T0mEY` | Demo video URL (≤ 3 min) | ✅ 已回填 2026-12-07（YouTube 不公开视频，yiyi 频道，2:20） |
| `__SLIDES_URL__` | Slide deck URL | ⚠️ 已回填临时链接 2026-12-07（Muse 文件托管，**2026-12-08 16:46 UTC 过期**）——PDF 已生成（submission/mandatemesh-concordium-slides.pdf），**提交前必须换成 GitHub 仓内文件链接**（待 PDF 推仓后替换） |
| `https://yiwenjyy-ux.github.io/mandatemesh-concordium/` | Live dashboard URL | ✅ 已回填 2026-12-07（GitHub Pages，main 分支 /docs，实测 200、真实闭环数据在页） |
| Buyer agent's CIS-8004 Registry registration tx | https://ccdexplorer.io/testnet/transaction/066a8dcdf304fc3c9f0aa0e7f0895938137bebb2b5df05995dcddd40966c383b (token 1830) | ✅ filled 2026-12-07 |
| Seller agent's CIS-8004 Registry registration tx | https://ccdexplorer.io/testnet/transaction/66d82ee16913fde6795b3d3499ebedfeaba81291ce210dd08b77f67d3cc1536b (token 1832) | ✅ filled 2026-12-07 |
| Buyer agent's hosted Agent Card JSON | https://raw.githubusercontent.com/yiwenjyy-ux/mandatmesh/master/concordium-registry/buyer-agent-card.json | ✅ filled 2026-12-07 |
| Seller agent's hosted Agent Card JSON | https://raw.githubusercontent.com/yiwenjyy-ux/mandatmesh/master/concordium-registry/seller-agent-card.json | ✅ filled 2026-12-07 |
| CIS-8 cross-chain binding txs | Buyer registerExternalKey `9ca62acd…b020c8` + setExternalReference `56f589b9…f24d7`; Seller registerExternalKey `e655f1df…26302` + setExternalReference `e7d45548…2523` — full CCDExplorer links in §4 | ✅ filled 2026-12-07 |
| `__FULLLOOP_TX__` | CCDExplorer link to the settlement tx from the full end-to-end run (Registry lookup → Mandate check → x402 payment) | ✅ 已回填 2026-12-07：tx `33ee58da…4ea`（见 evidence/segment2-fullloop-20261207.md） |

Already evidenced (no placeholder needed): the x402 sponsored settlement spike —
tx `2e9dc3a40f8eec09ec3ed04cb84412c8d4a514f0532064373388c3e1a86682b1`, finalized on testnet.

---

## 1. Description

**MandateMesh — accountable agent commerce on Concordium: authorise first, pay second, audit everything.**

AI agents are starting to buy things from each other — data, signals, services — but
today's agent payments have a missing layer. Letting an agent spend freely is dangerous;
approving every payment by hand doesn't scale. MandateMesh is the missing layer: a
bounded, pre-signed authorisation (a **Mandate**) that an agent can spend against, with
every payment checked against the Mandate's limits before it settles, and every
settlement leaving a verifiable on-chain receipt.

**How it works on Concordium testnet:**

1. **Mandate first.** The buyer agent's owner issues a Payment Mandate with hard limits —
   a per-payment cap, a total budget cap, an expiry, and a scope (e.g. "signal-purchase").
   The agent can never spend outside these bounds.
2. **Registry lookup before payment.** Before paying, the buyer agent looks the seller
   up in the Concordium **Agent Registry** (CIS-8004) and verifies its **Agent Card** —
   the seller's on-chain-anchored identity, capabilities and payment account — so the
   buyer knows *who* it is paying before any money moves.
3. **x402 payment in native CCD.** The seller's API answers an unpaid request with
   HTTP **402** and x402 payment requirements. The buyer pays in **native CCD** using
   the official `@x402/concordium` package, `exact` scheme.
4. **Sponsored transactions — zero gas for the buyer.** The buyer signs only the sender
   half of a V1 sponsored transaction. Our **facilitator** then performs the Mandate
   policy check (per-payment cap, remaining budget, expiry, scope, replay protection)
   *before* co-signing as sponsor and paying the transaction energy itself. If the
   payment is within the Mandate, it settles; if it exceeds any limit, the facilitator
   refuses to co-sign and the payment never reaches the chain. The end user and the
   buyer agent never touch gas.
5. **Auditable receipts.** Every settled payment produces a receipt made of the
   settlement transaction itself (with memo), plus a structured audit-log entry on the
   MandateMesh dashboard — who paid whom, how much, under which Mandate, and the
   remaining budget. This is the record-keeping layer accountable agents need
   (in the spirit of EU AI Act logging obligations).

**What is already proven on testnet (not a mock-up):** the x402 sponsored settlement
path is live and finalised. A 1 CCD `exact` payment settled via a V1 sponsored
transaction — the buyer paid exactly 1 CCD and **0 energy cost**, while the sponsor
covered the full transaction cost (6.700113 CCD on testnet, energy 635):

- Settlement tx: https://ccdexplorer.io/testnet/transaction/2e9dc3a40f8eec09ec3ed04cb84412c8d4a514f0532064373388c3e1a86682b1
- Buyer agent: https://ccdexplorer.io/testnet/account/3k3jKY7YTtRTfKX2CmMVygBneMchhHJ8qRGdSh5UsCsFPxQYwZ
- Seller agent: https://ccdexplorer.io/testnet/account/4EwtwXqUpczLaCVjHJQ91JTK4fXd6AcHUMrTTxNUvQchexfFsK
- Facilitator / sponsor: https://ccdexplorer.io/testnet/account/4QsyWsQkYDQQ6h13GoViPxTAApf8qb56iYgrotBe68sJwLPLqU

MandateMesh was first built and run end-to-end as an EVM prototype; this hackathon
ports the payment and settlement layer natively to Concordium — native CCD instead of
a self-deployed token, sponsored transactions instead of EIP-3009, the CIS-8004
Registry instead of a self-deployed registry contract. The chain-independent parts
(Mandate policy model, the 402 negotiation flow, the deterministic signal engine, the
dashboard) are reused; everything Concordium-specific is built on the official SDKs
(`@x402/concordium`, `@concordium/web-sdk`) and the official Agent Registry MCP server.

**Honesty note (kept in the submission on purpose):** Mandate limit enforcement on
Concordium happens in the facilitator before it co-signs — an off-chain policy check
with on-chain evidence (the sponsored settlement + memo + audit log), not an on-chain
smart-contract check. We describe it exactly as it is; the path-to-production section
explains how this hardens on mainnet.

---

## 2. Code

Public repository: https://github.com/yiwenjyy-ux/mandatemesh-concordium

(TypeScript. Payment/settlement layer on `@x402/concordium` + `@concordium/web-sdk`;
buyer/seller agents, facilitator with Mandate policy check, and the audit dashboard.)

---

## 3. Demo Video

https://youtu.be/6w30T8T0mEY

*What the video shows (2–3 min): the buyer agent verifies the seller's Agent Card in
the Registry, gets a 402, pays 1 CCD inside its Mandate via a sponsored transaction
(buyer pays zero gas), one over-limit payment is refused by the facilitator, and the
dashboard receipt is cross-checked on CCDExplorer.*

---

## 4. Testnet link

**Proven x402 sponsored settlement (finalised):**
https://ccdexplorer.io/testnet/transaction/2e9dc3a40f8eec09ec3ed04cb84412c8d4a514f0532064373388c3e1a86682b1
(1 CCD, buyer → seller; transaction cost paid entirely by the sponsor.)

**The three testnet accounts** (each funded with 20,000 test CCD from the faucet):

- Buyer agent — `3k3jKY7YTtRTfKX2CmMVygBneMchhHJ8qRGdSh5UsCsFPxQYwZ`
  https://ccdexplorer.io/testnet/account/3k3jKY7YTtRTfKX2CmMVygBneMchhHJ8qRGdSh5UsCsFPxQYwZ
- Seller agent — `4EwtwXqUpczLaCVjHJQ91JTK4fXd6AcHUMrTTxNUvQchexfFsK`
  https://ccdexplorer.io/testnet/account/4EwtwXqUpczLaCVjHJQ91JTK4fXd6AcHUMrTTxNUvQchexfFsK
- Facilitator / sponsor — `4QsyWsQkYDQQ6h13GoViPxTAApf8qb56iYgrotBe68sJwLPLqU`
  https://ccdexplorer.io/testnet/account/4QsyWsQkYDQQ6h13GoViPxTAApf8qb56iYgrotBe68sJwLPLqU

**Agent Registry evidence** *(registration completed 2026-12-06 — full record in
`registry/REGISTRATION.md` in the repository)*:

- Buyer agent CIS-8004 registration (token 1830): https://ccdexplorer.io/testnet/transaction/066a8dcdf304fc3c9f0aa0e7f0895938137bebb2b5df05995dcddd40966c383b
- Seller agent CIS-8004 registration (token 1832): https://ccdexplorer.io/testnet/transaction/66d82ee16913fde6795b3d3499ebedfeaba81291ce210dd08b77f67d3cc1536b
- Buyer Agent Card (hosted JSON, SHA-256 anchored on-chain): https://raw.githubusercontent.com/yiwenjyy-ux/mandatmesh/master/concordium-registry/buyer-agent-card.json
- Seller Agent Card (hosted JSON, SHA-256 anchored on-chain): https://raw.githubusercontent.com/yiwenjyy-ux/mandatmesh/master/concordium-registry/seller-agent-card.json
- CIS-8 cross-chain binding to our EVM-side agent identity (key txs — `registerExternalKey` registers the EVM key on CIS-8, `setExternalReference` attaches it to the CIS-8004 token):
  - Buyer registerExternalKey: https://ccdexplorer.io/testnet/transaction/9ca62acd4002b4cec7137e442f13ba3322769d94835ca735f8449d5726b020c8
  - Buyer setExternalReference: https://ccdexplorer.io/testnet/transaction/56f589b9aa5321532910bbee9a1aba42fbfc7a4f1f5e9169cb3ea137d00f24d7
  - Seller registerExternalKey: https://ccdexplorer.io/testnet/transaction/e655f1df3c718cbb37c709090f17bcb47e62956731b6a359a70452f920b26302
  - Seller setExternalReference: https://ccdexplorer.io/testnet/transaction/e7d4554876ee89070541a5dc238ec8582e2a0ed8abd7e1a71822310688ab2523
- Full end-to-end run settlement (Registry → Mandate → x402): https://ccdexplorer.io/testnet/transaction/33ee58da1984d7ef9c3e151ca52f454733b5ec8453760bfb875b18646620a4ea

---

## 5. Which Concordium components does your project use?

MandateMesh meaningfully uses **three** Concordium components. It deliberately does
**not** use any identity-verification component (see the last paragraph).

**1. x402 payments (native CCD, `exact` scheme)** — the payment rail itself.
The seller's API gates its data behind HTTP 402 with x402 payment requirements; the
buyer pays in native CCD using the official `@x402/concordium` package (client and
facilitator `ExactConcordiumScheme`). No self-deployed token, no wrapped asset —
payments are plain CCD transfers, 6-decimal precision, on testnet network
`ccd:4221332d34e1694168c2a0c0b3fd0f27`.

**2. Sponsored transactions (V1)** — how every payment settles, gas-free for the buyer.
The buyer signs a V1 sponsored transaction as sender with the sponsor slot left open.
Our facilitator runs the Mandate policy check (per-payment cap, total budget, expiry,
scope, nonce/replay) and only then adds the sponsor signature, pays the energy, and
submits via gRPC. This is the enforcement point of the whole system: no sponsor
signature, no settlement. Proven on testnet in tx
`2e9dc3a40f8eec09ec3ed04cb84412c8d4a514f0532064373388c3e1a86682b1` — CCDExplorer shows it
as a "Sponsored Account Transaction": buyer cost 0, sponsor covered the full cost.

**3. Agent Registry + Agent Card (CIS-8004, via the official Agent Registry MCP
server)** — counterparty discovery and verification before payment.
Both agents publish Agent Cards (A2A/ERC-8004-compatible JSON, SHA-256 hash anchored
on-chain) and are registered in the CIS-8004 Registry using the official MCP tools
(`build_agent_card`, `build_register`, `verify_agent_card`). Before paying, the buyer
agent verifies the seller's card against the on-chain hash (`verify_agent_card`) and
reads the seller's payment account from the verified card — payment only ever goes to
the account the Registry vouches for. A CIS-8 binding additionally links each agent's
Concordium identity to the agent address MandateMesh already operates on the EVM side,
so the same agent has one recognisable identity across chains.

**What we do NOT use — stated plainly:** Concordium ID / Verify and Access, and the
"Verified by Concordium" badge. Our agents register in the Registry *without* claiming
a verified-human badge, and our Agent Cards make no verified-identity assertion.
MandateMesh's contribution is on the accountability side of trusted agents — bounded
authorisation, limit enforcement and audit receipts — which is complementary to, and
does not imitate, identity verification.

---

## 6. Your path to mainnet

What it would take to run MandateMesh live on Concordium mainnet, in front of real
users — stated as it is, including the parts that are real work:

1. **Real identities via a mainnet IdP.** On testnet our accounts are issued by the
   testnet IP with no document check (by design, for testing). On mainnet, the agent
   operator accounts would be created through a real Concordium identity provider
   with full IdP verification, and the agents would then be eligible to apply for the
   Verified by Concordium badge — closing the identity gap we deliberately leave open
   in this testnet build. Agent registration itself (CIS-8004 + Agent Card hosting)
   carries over unchanged.
2. **Real CCD and a production facilitator.** The facilitator becomes a production
   service: a funded sponsor account with balance monitoring and top-up alerts,
   key management in an HSM/KMS instead of local key files, rate limiting and abuse
   controls (a sponsor that pays everyone's energy is an obvious abuse target), and
   mainnet fee budgeting — testnet energy pricing differs from mainnet, so operating
   costs must be re-measured, not extrapolated from our testnet numbers.
3. **Hardening the Mandate check.** Today's limit check runs in the facilitator before
   co-signing (off-chain check, on-chain evidence). For mainnet we would (a) anchor
   Mandate issuance and budget consumption in an on-chain record (memo-carrying
   transactions at minimum, a small CIS contract if justified) so third parties can
   audit budget usage without trusting our server, (b) add multi-party Mandates
   (owner + operator co-approval above a threshold), and (c) independent monitoring
   that halts the sponsor if settled amounts ever diverge from issued Mandates.
4. **Receipts as a compliance product.** The dashboard's audit log (Mandate → payment
   → settlement tx → remaining budget) is the seed of an accountability record that
   agent operators can hand to auditors; mainnet work includes exportable,
   hash-chained logs and retention aligned with EU AI Act record-keeping.
5. **Operational basics.** Hosted Agent Cards and dashboard behind production hosting
   with uptime guarantees; seller-side SDK so third-party agents can plug into
   MandateMesh's 402 + Mandate flow; incident runbooks for sponsor-key compromise.

None of this requires a redesign: the testnet build already uses the production-shaped
components (official x402 package, V1 sponsored transactions, CIS-8004 Registry) —
mainnet is a hardening and identity step, not a rewrite.

---

## 7. Slides

https://github.com/yiwenjyy-ux/mandatemesh-concordium/blob/main/submission/mandatemesh-concordium-slides.pdf

*(The deck PDF is `submission/mandatemesh-concordium-slides.pdf` in this
repository — the link above is the permanent GitHub file link.)*

---

## 8. Live Demo

https://yiwenjyy-ux.github.io/mandatemesh-concordium/

*What you see: the MandateMesh dashboard — both agents and their Registry identities,
the active Mandate with live remaining budget, the real-time event stream (402 →
policy check → sponsored settlement), and the receipt table where every entry links
to its CCDExplorer transaction.*
