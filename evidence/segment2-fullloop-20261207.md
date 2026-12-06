# 第二段全闭环串联实测证据 — 2026-12-07（Concordium 测试网，零真钱）

执行：2026-12-06 16:38–16:40 UTC（CST 2026-12-07 00:38–00:40）。
链路顺序：Registry 查验（卖方）→ 报价/402 → 买方授权签名 → facilitator Mandate
限额核验 → x402 赞助结算 → 回执上看板。未碰 Yi 账户 31rcFs…jjZR，未动买方重复
token 1831，密钥只从仓库外 concordium-hackathon-private/ 读取。

## 1. Registry 查验（买方付款前核验卖方）✅

工具：独立脚本 `registry/verify-seller.mjs`（未改 buyer/agent.js 主流程），调官方
MCP（https://agent-registry-mcp.concordium.com/mcp）`verify_agent_card`，辅以
`is_active` / `agent_of` / `get_agent_wallet`。原始输出：
`evidence/fullloop-registry-verify.json`、`evidence/fullloop-registry-verify.log`、
`evidence/fullloop-registry-active.log`。

- 查验时间：2026-12-06T16:38:14Z
- 卖方 token_id **1832**：`verify_agent_card` → **match: true**
  - on_chain_uri = https://raw.githubusercontent.com/yiwenjyy-ux/mandatmesh/master/concordium-registry/seller-agent-card.json
  - on_chain_hash_hex = `0dfc10c93d1c3adbcca29ae3d14b21ec1a1704adfb316e37088866c60ff8064e`
  - MCP 抓取托管 JSON 重算 SHA-256 = 同上（http 200，3326 bytes）
  - 本地 `registry/seller-agent-card.json` 重算 SHA-256 = 同上，托管字节与本地逐字节一致
- 状态：`is_active` → `{exists: true, status: "Active", active: true}`；
  `agent_of` → status Active，owner_account = 卖方账户，registered_at 2026-12-06T16:24:49Z
- 收款账户一致性：`get_agent_wallet` → `4EwtwXqUpczLaCVjHJQ91JTK4fXd6AcHUMrTTxNUvQchexfFsK`；
  卡片 extension 的 agentWallet / owner 均为该账户，卡片 x402 服务描述中 payTo
  亦为该账户，且与 seller 服务实际收款账户（下方 402 requirements 的 payTo）一致 ✅
- 附带核对买方 token **1830**：Active，metadata_hash
  `5c7de41af511db9abfffa7da20e7b0630a45e44fec5d1841f9fc1ff4267c237d`（与 REGISTRATION.md 一致）

## 2. 报价 → 402 → 授权 → 限额核验 → 结算 ✅

启动 seller (:4021) + facilitator (:4022)，跑 buyer/agent.js 一笔限额内购买。
日志：`evidence/fullloop-buyer.log`、`evidence/fullloop-seller.log`、
`evidence/fullloop-facilitator.log`。

- Mandate：mandateId `461db469f83b7f774e1b4c85a1d9b89ed00cdc2dcba6316435bf500183115804`，
  perTxCap 5,000,000 µCCD（5 CCD），totalCap 10,000,000 µCCD（10 CCD），
  purpose "signal-purchase"，TTL 3600s（2026-12-06T16:39:08Z 签发）
- 报价/402：GET /api/signal 先得 HTTP 402，requirements：exact / CCD / amount
  1,000,000 µCCD（1 CCD）/ payTo 卖方账户 / feePayer = facilitator 账户
- 授权：买方只签 sender（sponsor 槽空）后带 X-PAYMENT 重发
- 限额核验：facilitator 记录 `mandate_check_passed`，审计行 decision=**approved**、
  stage=settled（data/audit.jsonl 第 3 行）
- 结算 tx：**`33ee58da1984d7ef9c3e151ca52f454733b5ec8453760bfb875b18646620a4ea`**
  - CCDExplorer：https://ccdexplorer.io/testnet/transaction/33ee58da1984d7ef9c3e151ca52f454733b5ec8453760bfb875b18646620a4ea（实测 HTTP 200）
  - 时间：2026-12-06T16:39:16.968Z；信号交付 SHORT, driftBps -87, confidence 84
    （task signal-1796575148925）

## 3. 回执上看板 ✅

启动 dashboard (:4030) 后抓取状态。看板证据形式：状态 JSON + 页面 HTML
（本环境无浏览器截图通道，按任务口径以导出物代截图）：
`evidence/fullloop-dashboard-state.json`（跑后）、
`evidence/fullloop-dashboard-state-before.json`（跑前）、
`evidence/fullloop-dashboard.html`。

看板 /api/state 实查确认：
- **结算回执事件**：receipts 首条即本轮 tx `33ee58da…a4ea`（1 CCD，payTo 卖方，
  含 explorerUrl）；events 头部依次为 receipt_received / signal_delivered /
  settled / mandate_check_passed / payment_required / mandate_issued
- **Mandate 核验通过记录**：audit 首条 decision=approved、stage=settled、
  txHash 同上
- **Registry 注册信息**：`data/agent-cards.json` 已按 REGISTRATION.md 真实记录更新
  （原为静态占位摘要）——买方卡含 token_id 1830、注册 tx
  `066a8dcdf304fc3c9f0aa0e7f0895938137bebb2b5df05995dcddd40966c383b`、metadata_hash、
  Active、verify match=true；卖方卡含 token_id 1832、注册 tx
  `66d82ee16913fde6795b3d3499ebedfeaba81291ce210dd08b77f67d3cc1536b`、metadata_hash、
  Active、verify match=true。看板 state 的 agentCards 已带上述字段。

## 余额对账（µCCD，看板 /api/state 跑前/跑后实查）

| 账户 | 跑前 | 跑后 | 差额 |
|---|---|---|---|
| 买方 3k3jKY7YTtRTfKX2CmMVygBneMchhHJ8qRGdSh5UsCsFPxQYwZ | 19,884,494,060 | 19,883,494,060 | **−1,000,000**（恰 1 CCD，零能耗）✓ |
| 卖方 4EwtwXqUpczLaCVjHJQ91JTK4fXd6AcHUMrTTxNUvQchexfFsK | 19,914,985,273 | 19,915,985,273 | **+1,000,000** ✓ |
| facilitator 4QsyWsQkYDQQ6h13GoViPxTAApf8qb56iYgrotBe68sJwLPLqU | 19,986,575,864 | 19,979,829,301 | **−6,746,563**（赞助能耗全额）✓ |

注：跑前余额与自测段（segment2-selftest）跑后余额的差额来自其后 Registry 注册
各笔交易能耗（买卖双方各自付注册/CIS-8 交易费，facilitator 未参与故与自测值
完全一致 19,986,575,864），本轮对账以本文件跑前值为基准，三方差额自洽。

## 收尾

- 本地服务 seller/facilitator/dashboard 已全部停掉（4021/4022/4030 端口实查无监听）。
- 本轮新增/变更文件：registry/verify-seller.mjs（新）、data/agent-cards.json（更新）、
  data/audit.jsonl + data/events.jsonl（本轮记录各追加）、evidence/fullloop-*（本文件及
  9 个原始证据文件）。PROGRESS.md 未动（协调者统一更新）。
