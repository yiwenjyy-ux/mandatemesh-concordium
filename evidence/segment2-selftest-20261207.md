# 第二段自测证据 — 核心代码落仓（2026-12-07 00:13–00:14 CST，Concordium 测试网）

环境：facilitator (127.0.0.1:4022) + seller (127.0.0.1:4021) + buyer agent，
信号价格 1 CCD/份（1,000,000 microCCD），结算走 @x402/concordium exact 赞助交易
（复用 spike 已验证路径：买方只签 sender，facilitator 补 sponsor 签名代付能耗）。

## (a) 限额内结算成功
- Mandate：perTxCap 5,000,000 microCCD（5 CCD），totalCap 10,000,000（10 CCD），
  mandateId ba820d965186a618566173ce1466f14e0c032fad0babc4db9f88f0b70a315224
- 流程：POST /api/mandates → GET /api/signal 得 402 → 买方签付款载荷 → facilitator
  Mandate 核验通过 → x402 verify → 赞助结算 → 信号交付（FLAT, driftBps -25）
- **结算 tx：bf48c1817c85a4606ae88bf610e1ad585bf1cd714be96e81beac2f6514a37334**
- CCDExplorer：https://ccdexplorer.io/testnet/transaction/bf48c1817c85a4606ae88bf610e1ad585bf1cd714be96e81beac2f6514a37334
- 日志：evidence/test-a-success-buyer.log；审计行见 data/audit.jsonl 第 1 行（decision=approved）

## (b) 超限额结算被拒（无链上交易）
- Mandate：perTxCap 500,000 microCCD（0.5 CCD）< 价格 1 CCD，
  mandateId 8b5bd7e6354675d9a55155ae7043cd33c6757ae7994b3c02ff61ca02f6f3dd6c
- 结果：facilitator 在 mandate_check 阶段拒绝补签，HTTP 403 回 seller/buyer，
  **未产生任何链上交易**（审计行 txHash=null）
- 拒绝原因（data/audit.jsonl 第 2 行原文）：
  "per-tx cap exceeded: amount 1000000 microCCD > perTxCap 500000 microCCD"
- 日志：evidence/test-b-overlimit-buyer.log

## 余额对账（microCCD，看板 /api/state 实查，evidence/test-dashboard-state.json）
- 买方 19,998,000,000 = 20,000 CCD − 1（spike）− 1（本轮 a）；(b) 被拒分文未动 ✓
- 卖方 20,002,000,000 = 20,000 + 1（spike）+ 1（本轮 a）✓
- facilitator 19,986,575,864：两笔结算能耗均由 sponsor 承担 ✓

## 密钥卫生核查
- 仓库内 grep "agent-seed-phrase" 仅命中 lib/config.js 的路径引用（运行时从仓库外
  ~/workspace/concordium-hackathon-private/ 读取）；仓库内 agent-account*.json 文件数 = 0；
  Yi 账户地址字符串仅出现在立项期既有 WALLET.md，本段新代码零引用、零触碰。
