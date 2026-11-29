# 移植方案（一页纸）— MandateMesh：HSK/EVM → Concordium

## 结论先行

业务逻辑（Mandate 策略、402 议价流、信号引擎、看板）链无关，可大部复用；
**支付与结算层必须重写**：Concordium 不是 EVM——账户是 Base58 + identity 派生、
交易走 gRPC v2、x402 用原生 CCD 的「V1 赞助交易」方案而非 EIP-3009。
已有官方 TS 包 `@x402/concordium` 和一个跑在测试网的同题材参考 demo
（concordium-agent-commerce.vercel.app：买/卖 Agent、1 CCD/份数据、facilitator
代付费、公开审计日志），证明这条路在测试网端到端可行。
预计 **4–5 个工作日**，排在 12-04 → 12-09 窗口内，降级杠杆明确（见末尾）。

## 技术事实（已核实）

| 项 | Concordium 侧 | 出处 |
|---|---|---|
| 节点接入 | `grpc.testnet.concordium.com:20000`（gRPC v2 / gRPC-web，TLS） | 官方文档 |
| 网络标识 | CAIP-2 测试网 `ccd:4221332d34e1694168c2a0c0b3fd0f27` | x402 SDK 网络表 |
| x402 实现 | 官方 TS 包 `@x402/concordium`（exact 方案、原生 CCD、6 位小数）；Rust 侧有 r402-concordium | docs.rs / x402 文档 |
| exact 机制 | 买方签 V1 **赞助交易**（只签 sender、sponsor 槽留空）→ facilitator 补 sponsor 签名代付能耗 → gRPC 广播 → ConcordiumBFT 终局约 10s | r402-concordium 源码文档 |
| 支付资产 | 原生 CCD（测试币水龙头免费），无需自部署代币 | 赛事页 + 官方文档 |
| Registry | CIS-8004 NFT 合约 + 官方托管 **MCP Server**（build_agent_card / build_register / verify_agent_card / build_cis8_*）；CIS-8 外键合约 index 10081（文档值，测试网开工时复核） | docs.concordium.com |
| Agent Card | JSON 托管公开 URL，SHA-256 上链；格式兼容 A2A/ERC-8004 | 同上 |
| SDK | `@concordium/web-sdk`（concordium-node-sdk-js）；合约语言为 Rust（cargo-concordium）——本方案尽量不写新合约 | 赛事页 starter pack |
| 账户/钱包 | Concordium Wallet for Web；testnet identity 由 testnet IP 签发、**不核验无证件**；账户 key 可导出给 concordium-client/SDK 用（文件只存仓库外） | 官方文档 |

## 复用 / 新写对照

| 模块 | 处置 | 说明 |
|---|---|---|
| 信号引擎（确定性规则） | ♻️ 原样复用 | `agents/` 内的规则逻辑与链无关 |
| Mandate 策略模型（单笔/总额上限、有效期、范围） | ♻️ 模型复用、执行层适配 | HSK 侧靠 EIP-712+合约核验；CCD 侧改为 facilitator 在补签前做策略核验（链下核验 + 回执上链留痕），文案如实表述 |
| 卖方 x402 API（402→付款→交付） | ♻️ 骨架复用 | HTTP 流与状态机不变，付款校验换 `@x402/concordium` |
| 买方 Agent 编排 | ♻️ 大部复用 | 多加一步：付款前查 Registry/Agent Card（MCP）核对卖方身份与收款账户 |
| 看板 dashboard | ♻️ UI 复用、数据源重接 | 事件结构不变；链接从 HSK 浏览器换 CCDExplorer；数据源换 gRPC 查询 + 本地 events 流 |
| 演示视频脚本结构 | ♻️ 复用 | 按 HSK 的 VIDEO_SCRIPT 骨架改词（2–3 分钟内） |
| 支付轨（TestUSD + EIP-3009） | 🆕 重写 | 原生 CCD + `@x402/concordium` exact；不再需要自部署代币 |
| Facilitator | 🆕 重写 | EVM 双签结算 → 赞助交易补签：策略核验 → sponsor 签名 → gRPC 提交 → 等终局 → 写回执 |
| 回执层 ReceiptRegistry.sol | 🆕 替代实现 | 默认不写 Rust 合约：回执 = 结算交易本身 + 带 memo 的链上记录 + 看板审计日志，提交物给 CCDExplorer 交易链接（参考 demo 同做法）；时间富余再考虑极简 CIS 合约 |
| Registry 接入 | 🆕 新写 | Agent Card 生成/托管、CIS-8004 注册脚本（调官方 MCP）、`verify_agent_card` 校验、CIS-8 绑定 MandateMesh 的 EVM 侧地址（跨链同一 Agent 叙事） |
| 钱包层（viem） | 🆕 重写 | `@concordium/web-sdk` + 测试网账户；私钥/导出文件只存仓库外本地路径 |
| MiniAMM / 交易执行 | ✂️ 砍 | 本赛事无交易赛道；买信号后的「交易」只在看板做模拟呈现或整段略去，聚焦支付+问责主线 |

## 排期（HSK 12-03 提交后启动；截止 12-09 23:59 UTC）

| 日期 | 事项 | 工时 |
|---|---|---|
| 12-04 | Yi 完成注册+钱包+领水（本人步骤）→ 环境搭建、SDK 装通、**x402 spike**：用 `@x402/concordium` 在测试网跑通一笔 1 CCD 的 402→赞助结算 | ~1 天 |
| 12-05 | Agent Registry：Agent Card 生成+托管、双 Agent 注册、CIS-8 绑定 EVM 地址、verify 校验 | ~0.5–1 天 |
| 12-06 | 全闭环串联（查 Registry → Mandate 核验 → x402 付款 → 回执）+ 看板重接 CCDExplorer | ~1 天 |
| 12-07 | 缓冲/联调修复 +「path to production」文案（主网 IdP 核验、真 CCD、生产 facilitator 如实写明） | ~0.5 天 |
| 12-08 | 演示视频（≤3 分钟）+ 提交文案定稿 + 自查清单核对 | ~0.5 天 |
| 12-09 | **提前提交**（官方明示平台到点锁定），留半天余量 | ~0.5 天 |

合计约 4–5 天。降级杠杆（按顺序砍）：① CIS-8 跨链绑定 → ② 看板实时性（改静态证据页）→ ③ 回执合约化（本来就是可选）。核心三件（x402 结算、Registry 登记、端到端 demo）不可砍。

## 开工前置（阻塞项）

1. Yi 注册 Encode Club + 建 project page（确认晚入场可行）；
2. Yi 建 Concordium 测试网钱包并领水、备好账户 key 导出（仓库外）；
3. 向主办方确认领奖发放/KYC 口径（Discord/office hours，不阻塞开工、阻塞加码投入）。
