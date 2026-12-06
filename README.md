# MandateMesh × Concordium — Trusted Agents Hackathon 立项仓

**赛事**：Concordium Trusted Agents Hackathon（Encode Club 主办）
**截止**：2026-12-09 23:59 UTC（北京时间 12-10 07:59）
**奖金**：前三名各 1M CCD（共 3M CCD；CCD ≈ $0.0025，1M ≈ $2,500，以 2026-11-29 扫描价计）
**状态**：已注册 Encode Club、项目页已建；移植进行中（x402 赞助结算已在测试网跑通、CIS-8004 双 Agent 已注册、CIS-8 跨链绑定已完成，见 registry/REGISTRATION.md）；尚未提交。

## 项目一句话

把已在 HSK 黑客松跑通本地闭环的 **MandateMesh**（AI Agent 之间「先授权、后付款、
全程可审计」的支付轨道：Mandate 签发 → x402 支付 → 链上结算 + 可验证回执）
移植到 Concordium 测试网：买方 Agent 先在 **Agent Registry** 查到卖方 Agent 的
ERC-8004/CIS-8004 身份与 Agent Card，再在 **Mandate 限额内**用 **x402（原生 CCD）**
付款，**赞助交易**让终端用户不碰手续费，每笔付款与回执都进可审计记录，
看板实时呈现——正对赛事「Accountable agents / Agent commerce」两个建议方向。

## 参赛组件策略（避开实名红线）

赛事要求是「有意义地使用**至少一个** Concordium 组件」（析取清单，原文见
docs/REQUIREMENTS_CHECK.md）。本项目用其中三个、**不碰 ID 类组件**：

| 用 | 不用 |
|---|---|
| ✅ x402 payments（原生 CCD，exact 方案） | ❌ Concordium ID / Verify and Access |
| ✅ Sponsored transactions（facilitator 代付手续费） | ❌ Verified by Concordium badge（不申请、不展示） |
| ✅ Agent Registry + Agent Card（经官方 MCP 注册，只登记不挂 verified 徽章） | |

红线：纯免费、只用测试网、零真实资金、绝不做身份实名核验；
钱包私钥只存仓库外本地文件，绝不进 Git/聊天。

## 文档

- [docs/REQUIREMENTS_CHECK.md](docs/REQUIREMENTS_CHECK.md) — 官方要求逐项核查（含原文证据、Yi 本人步骤清单、奖金/KYC 结论）
- [docs/PORTING_PLAN.md](docs/PORTING_PLAN.md) — 技术差距分析 + 移植方案（一页纸：复用/新写/工时/排期/风险）

## 排期速览

12-03 HSK 提交 → 12-04 环境+x402 spike → 12-05 Registry/Agent Card →
12-06 全闭环+看板 → 12-07 缓冲+生产路径文案 → 12-08 视频+提交草稿 →
**12-09 提前提交**（官方提醒平台到点锁定，须早交）。
