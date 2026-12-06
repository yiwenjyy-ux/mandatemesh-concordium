# MandateMesh × Concordium — Slide Deck Outline (9 slides)

For the `Slides` field of the Encode Club submission. Final deck URL replaces
`__SLIDES_URL__` in SUBMISSION_COPY.md. Keep the honesty framing from the submission
copy: proven = the sponsored x402 settlement; in-progress items are labelled as such.

---

### Slide 1 — Title
- **Title:** MandateMesh — Authorise first. Pay second. Audit everything.
- **Points:** AI agent commerce on Concordium · Trusted Agents Hackathon (Encode Club) ·
  testnet demo, live links inside.
- **Visual:** Dark background, three-step arrow graphic (Mandate → Registry → x402),
  small CCDExplorer screenshot thumbnail of the settlement tx.

### Slide 2 — The problem
- **Title:** Agents can pay. Nobody bounds them.
- **Points:**
  - Agents increasingly buy data/services from other agents, machine-to-machine.
  - Unbounded agent wallets = unbounded loss when (not if) an agent misbehaves.
  - Human approval per payment kills the automation that makes agents useful.
  - Missing layer: bounded pre-authorisation + per-payment enforcement + audit trail.
- **Visual:** Simple diagram — agent with an open wallet vs. agent behind a "Mandate"
  gate; red/amber/green framing.

### Slide 3 — The MandateMesh flow
- **Title:** One payment, five checkpoints
- **Points:**
  1. Owner issues a Mandate (per-payment cap, total budget, expiry, scope).
  2. Buyer verifies the seller in the Agent Registry (Agent Card, on-chain hash).
  3. Seller's API answers 402 with x402 terms (native CCD).
  4. Facilitator checks the Mandate, then co-signs as sponsor (pays the energy).
  5. Settlement + memo + dashboard audit log = the receipt.
- **Visual:** Horizontal flow diagram with the five steps; mark step 4 as the
  enforcement point ("no sponsor signature → no settlement").

### Slide 4 — Concordium components (the integration slide)
- **Title:** Built on three Concordium components — on purpose
- **Points:**
  - **x402 payments** — official `@x402/concordium`, `exact` scheme, native CCD.
  - **Sponsored transactions (V1)** — buyer signs sender-only; facilitator sponsors.
  - **Agent Registry + Agent Card (CIS-8004)** — via the official MCP server;
    `verify_agent_card` before every payment; CIS-8 cross-chain identity link.
  - **Not used, deliberately:** Concordium ID / Verify and Access, Verified badge —
    we contribute the accountability layer, we don't imitate identity verification.
- **Visual:** Three component cards with one-line "how we use it" each; a greyed-out
  fourth card for ID components labelled "out of scope by design".

### Slide 5 — Proof it works (testnet evidence)
- **Title:** Already settled on testnet — not a mock-up
- **Points:**
  - 1 CCD x402 `exact` payment, finalised: tx `2e9dc3a4…6682b1`.
  - Buyer cost: exactly 1 CCD, **0 energy**; sponsor covered 6.700113 CCD (testnet
    pricing) — CCDExplorer labels it "Sponsored Account Transaction".
  - Three accounts (buyer / seller / facilitator), each faucet-funded 20,000 test CCD.
- **Visual:** Full CCDExplorer screenshot of the settlement tx with the sponsor field
  and the 1 CCD transfer circled; QR/short links to the three account pages.

### Slide 6 — The limit is a wall (accountability)
- **Title:** Over the Mandate? The payment never exists.
- **Points:**
  - Facilitator runs the policy check *before* co-signing: cap, budget, expiry,
    scope, replay.
  - Demo: an 8 CCD request against a 5 CCD cap → sponsor refuses → nothing reaches
    the chain (the empty explorer page is the evidence).
  - Refusals are logged too — the audit trail covers attempts, not just settlements.
  - Stated honestly: enforcement is facilitator-side (off-chain check, on-chain
    evidence); slide 8 shows the mainnet hardening.
- **Visual:** Split screen — left: settled payment receipt (green); right: rejected
  attempt log entry (red) with "no transaction on-chain".

### Slide 7 — The audit dashboard
- **Title:** Every Mandate, payment and receipt in one place
- **Points:**
  - Live event stream: Registry check → 402 → policy check → sponsored settlement.
  - Receipt table: payer, payee, amount, Mandate, remaining budget, explorer link.
  - This is the record-keeping layer accountable agents need (EU AI Act-style logs).
- **Visual:** Full-bleed dashboard screenshot; annotate three callouts (Mandate panel,
  event stream, receipt row linking to CCDExplorer).

### Slide 8 — Path to mainnet
- **Title:** Testnet today, mainnet by hardening — not by rewrite
- **Points:**
  - Real identities: mainnet IdP-verified operator accounts; agents become eligible
    for the Verified by Concordium badge.
  - Production facilitator: funded sponsor with monitoring, KMS/HSM keys, abuse
    controls, mainnet-measured fee budget (testnet energy prices don't extrapolate).
  - Mandate hardening: on-chain anchoring of issuance/budget use, multi-party
    approval above thresholds, independent settlement-vs-Mandate monitoring.
  - Receipts → compliance export: hash-chained, exportable audit logs.
- **Visual:** Two-column "testnet now / mainnet next" table, one row per point.

### Slide 9 — Close
- **Title:** MandateMesh — the accountability layer for agent commerce
- **Points:**
  - Bounded mandates · Registry-verified counterparties · gas-free native-CCD x402 ·
    receipts for everything.
  - Links: repo https://github.com/yiwenjyy-ux/mandatemesh-concordium · live demo `__DEMO_URL__` · settlement tx
    https://ccdexplorer.io/testnet/transaction/2e9dc3a40f8eec09ec3ed04cb84412c8d4a514f0532064373388c3e1a86682b1
- **Visual:** Repeat of slide 1 arrow graphic, now with a green check on each step;
  links large and legible (this slide stays on screen during Q&A).
