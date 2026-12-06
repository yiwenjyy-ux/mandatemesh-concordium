# MandateMesh × Concordium — Demo Video Script (≤ 3:00)

Structure adapted from the HSK version of this script (same skeleton: problem →
dashboard → payment loop → proof), re-worded for Concordium: native CCD instead of
TestUSD/EIP-3009, sponsored transactions instead of facilitator dual-signing, the
CIS-8004 Registry added up front, and the AMM/trading segment replaced by the
over-limit rejection — the accountability shot this hackathon is about.

**Real values to use on screen** (from PROGRESS.md, already finalised):

- Settlement tx (spike proof, also used as the closing proof card):
  `2e9dc3a40f8eec09ec3ed04cb84412c8d4a514f0532064373388c3e1a86682b1`
  https://ccdexplorer.io/testnet/transaction/2e9dc3a40f8eec09ec3ed04cb84412c8d4a514f0532064373388c3e1a86682b1
- Buyer agent: `3k3jKY7YTtRTfKX2CmMVygBneMchhHJ8qRGdSh5UsCsFPxQYwZ`
- Seller agent: `4EwtwXqUpczLaCVjHJQ91JTK4fXd6AcHUMrTTxNUvQchexfFsK`
- Facilitator / sponsor: `4QsyWsQkYDQQ6h13GoViPxTAApf8qb56iYgrotBe68sJwLPLqU`

**Values to show on screen** (filled 2026-12-07 from the segment-2 records — no
placeholders remain):

- Seller's CIS-8004 registration tx (Segment 2):
  `66d82ee16913fde6795b3d3499ebedfeaba81291ce210dd08b77f67d3cc1536b`
- Seller's hosted Agent Card JSON (Segment 2):
  https://raw.githubusercontent.com/yiwenjyy-ux/mandatmesh/master/concordium-registry/seller-agent-card.json
- Full-loop settlement tx (Segment 4):
  `33ee58da1984d7ef9c3e151ca52f454733b5ec8453760bfb875b18646620a4ea`
  (if the live run fails on recording day, fall back to the spike tx above and say
  "recorded earlier on testnet" in the voiceover — it is the same code path)

On-screen Mandate for the demo: per-payment cap **5 CCD**, total budget **10 CCD**,
expiry 1 h, scope `signal-purchase`. In-limit payment: **1 CCD**. Over-limit attempt:
**8 CCD** (above the 5 CCD per-payment cap).
(Parameters unified 2026-12-07 to the values actually used in the full-loop test —
evidence/segment2-fullloop-20261207.md: perTxCap 5 CCD, totalCap 10 CCD.)

---

## Segment 1 — The problem (0:00–0:20)

- **Visual:** Black screen → title card "MandateMesh". Quick montage: headlines about
  agents buying data/services; a red "unlimited spending?" stamp.
- **Voiceover:** "Agents are starting to pay each other — for data, for signals, for
  services. But who sets the spending limit? Letting an agent spend freely is
  dangerous. Approving every payment by hand doesn't scale. MandateMesh adds the
  missing layer: authorise first, pay second, audit everything — natively on
  Concordium."
- **Screen action:** none (title cards only).

## Segment 2 — Know your counterparty: Registry + Agent Card (0:20–0:50)

- **Visual:** MandateMesh dashboard opens: buyer agent, seller agent, empty receipt
  table. Buyer agent starts a purchase task.
- **Voiceover:** "Before any money moves, the buyer checks who it's paying. The seller
  is registered in Concordium's Agent Registry — CIS-8004 — with an Agent Card whose
  hash is anchored on-chain."
- **Screen action:**
  1. Click the seller's Registry entry; show registration tx
     `66d82ee16913fde6795b3d3499ebedfeaba81291ce210dd08b77f67d3cc1536b`
     on CCDExplorer (new tab, 3 seconds).
  2. Open the hosted Agent Card
     https://raw.githubusercontent.com/yiwenjyy-ux/mandatmesh/master/concordium-registry/seller-agent-card.json — highlight the payment
     account field; dashboard shows `verify_agent_card` ✓ and the account matching
     `4EwtwXqUpczLaCVjHJQ91JTK4fXd6AcHUMrTTxNUvQchexfFsK`.
  3. Cut to the Mandate panel: owner issues the Payment Mandate — close-up on the
     fields: per-payment cap 5 CCD, total 10 CCD, expiry 1 h, scope signal-purchase.

## Segment 3 — The 402 wall (0:50–1:10)

- **Visual:** Buyer requests the seller's signal API without paying.
- **Voiceover:** "The buyer asks for the data. The API answers the way agent commerce
  answers: HTTP 402 — payment required, with machine-readable x402 terms."
- **Screen action:** Terminal/dashboard event stream shows the request → **402**
  response close-up: amount 1 CCD, native CCD, network
  `ccd:4221332d34e1694168c2a0c0b3fd0f27`, pay-to = the seller account *from the
  verified Agent Card* (highlight that the two match).

## Segment 4 — In-limit payment settles, buyer pays zero gas (1:10–1:50)

- **Visual:** The payment flow animating step by step on the dashboard.
- **Voiceover:** "One CCD is inside the Mandate. The buyer signs only the sender half
  of a V1 sponsored transaction. Our facilitator checks the Mandate — cap, remaining
  budget, expiry, scope — and only then co-signs as sponsor and pays the energy
  itself. The buyer never touches gas."
- **Screen action:**
  1. Event stream: `Mandate check ✓ (1 ≤ 5 CCD, budget 10 → 9)` → `sponsor signed` →
     `submitted`.
  2. ~10 s finality beat (time-lapse OK) → receipt row appears with tx
     `33ee58da1984d7ef9c3e151ca52f454733b5ec8453760bfb875b18646620a4ea`.
  3. Switch to CCDExplorer on that tx: highlight "Sponsored Account Transaction",
     transferred 1 CCD, **sender cost 0**, sponsor paid the cost.
  4. Signal delivered on the dashboard (payload preview).

## Segment 5 — Over the limit: the facilitator says no (1:50–2:20)

- **Visual:** Same flow, bigger ask. Mood shift: the request is for a premium dataset
  priced **8 CCD**.
- **Voiceover:** "Now the seller offers a premium dataset — eight CCD. That's above
  the five-CCD per-payment cap. The buyer can sign whatever it wants…"
- **Screen action:**
  1. 402 for 8 CCD → buyer signs sender half → facilitator event stream shows
     `Mandate check ✗ — 8 CCD exceeds per-payment cap 5 CCD` → **`SPONSOR REFUSED`**.
  2. Show the CCDExplorer account page of the buyer: **no new transaction** — the
     payment never reached the chain. Dashboard receipt table: a red "REJECTED —
     over Mandate limit" entry in the audit log (off-chain log entry, no tx — that
     absence *is* the proof).
- **Voiceover (cont.):** "…but without the sponsor's signature, nothing settles. The
  limit isn't a warning. It's a wall."

## Segment 6 — The receipt & close (2:20–3:00)

- **Visual:** Dashboard receipt table full-screen: the settled 1 CCD payment, the
  rejected 8 CCD attempt, remaining budget 9/10 CCD. Then the proof card.
- **Voiceover:** "Every attempt — settled or refused — lands in one audit log, and
  every settlement is verifiable on-chain. MandateMesh: bounded mandates, registry-
  verified counterparties, gas-free x402 payments in native CCD, and receipts for
  all of it. Built on Concordium testnet — x402, sponsored transactions, and the
  Agent Registry. Path to mainnet: real IdP identities, real CCD, a production
  facilitator."
- **Screen action:** Final card (hold ≥ 5 s) with clickable-in-description links:
  - Settlement tx: https://ccdexplorer.io/testnet/transaction/2e9dc3a40f8eec09ec3ed04cb84412c8d4a514f0532064373388c3e1a86682b1
  - Buyer / seller / sponsor account links (as in SUBMISSION_COPY.md §4)
  - Repo: https://github.com/yiwenjyy-ux/mandatemesh-concordium

---

## Recording notes

- Total voiceover ≈ 430 words ≈ 2:50 at a calm pace — do not speed-read Segment 5;
  the refusal beat needs the pause.
- Record the full-loop run live if possible; the spike tx is the sanctioned fallback
  (same code path, already finalised) — never fake a CCDExplorer page.
- The over-limit segment must show the *absence* of a transaction on CCDExplorer;
  rehearse the account-page refresh so the "no new tx" shot is unambiguous.
- Subtitles: English burned in or sidecar; keep tx hashes out of subtitles (they're
  on the proof card and in the description).
