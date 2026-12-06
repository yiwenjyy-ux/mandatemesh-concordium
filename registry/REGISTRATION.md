# Agent Registry 注册记录 — MandateMesh（Concordium 测试网）

执行时间：2026-12-06 16:24–16:37 UTC。全程测试网、测试 CCD，未碰任何真实资金；
未碰 Yi 的账户（31rcFs…jjZR），未申请/展示 Verified by Concordium 徽章，未做任何身份实名核验组件。
签名账户为 spike 自建的三个测试网账户，密钥只存仓库外 `~/workspace/concordium-hackathon-private/`。

## 合约地址（测试网实查，与文档值不同，已复核）

经官方托管 MCP Server（https://agent-registry-mcp.concordium.com/mcp）的 `contract_info`
在 testnet 实查：

| 合约 | 测试网地址 | 备注 |
|---|---|---|
| CIS-8004 Agent Registry | index **12802**, subindex 0 | PORTING_PLAN 未给 index；另一参赛队公开记录同为 <12802,0> |
| CIS-8 External Key Registry | index **12801**, subindex 0 | ⚠️ 文档/计划里的 10081 是**主网**值，测试网不是它 |

网络 CAIP-2：`ccd:4221332d34e1694168c2a0c0b3fd0f27`；节点 `grpc.testnet.concordium.com:20000`。

## Agent Card（build_agent_card 生成，逐字节托管）

| Agent | 本地文件 | 公开 URL（agent_uri） | SHA-256（metadata_hash） |
|---|---|---|---|
| MandateMesh Buyer | `registry/buyer-agent-card.json` | https://raw.githubusercontent.com/yiwenjyy-ux/mandatmesh/master/concordium-registry/buyer-agent-card.json | `5c7de41af511db9abfffa7da20e7b0630a45e44fec5d1841f9fc1ff4267c237d` |
| MandateMesh Seller | `registry/seller-agent-card.json` | https://raw.githubusercontent.com/yiwenjyy-ux/mandatmesh/master/concordium-registry/seller-agent-card.json | `0dfc10c93d1c3adbcca29ae3d14b21ec1a1704adfb316e37088866c60ff8064e` |

- 卡片含：名称/能力（skills）、Concordium 账户地址、x402 支付信息（exact 方案、原生 CCD、
  网络 CAIP-2、payTo/付款账户、卖方 1 CCD/份信号），格式兼容 A2A / ERC-8004。
- 托管字节与 MCP 返回字节逐字节一致（远程抓取重算哈希 == 工具返回哈希，已双向核对）。
- 红线说明：卡片中 `capabilities.extensions` 里的 Concordium 扩展块是 `build_agent_card`
  工具按官方规范自动注入的标准结构（承载 owner/合约坐标），其中 `tokenAddress` 为 null、
  无任何 verified 断言；本项目未申请徽章、未调用任何徽章发放/核验流程，也未按工具建议在
  铸造后重建带 tokenAddress 的卡片。

## CIS-8004 注册结果（build_register → 自建账户签名提交 → verify_agent_card）

### MandateMesh Buyer ✅
- 所有者账户：`3k3jKY7YTtRTfKX2CmMVygBneMchhHJ8qRGdSh5UsCsFPxQYwZ`
- **token_id：1830**；CIS-2 token address：`JyP9Uc2E7aKGkE8WQuPMZ`
- 注册交易：`066a8dcdf304fc3c9f0aa0e7f0895938137bebb2b5df05995dcddd40966c383b`（区块 51757540）
  - CCDExplorer：https://ccdexplorer.io/testnet/transaction/066a8dcdf304fc3c9f0aa0e7f0895938137bebb2b5df05995dcddd40966c383b
- `verify_agent_card`：**match: true**（链上 agent_uri 与 metadata_hash 与托管卡片一致）；状态 Active
- ⚠️ 重复注册说明：首轮脚本在交易终局后因一行调试代码报错，回报核查时误重跑了一次，
  同账户同卡片多铸了一个 **token_id 1831**（交易
  `a71437a8eecb8e4c0479c2dfbc9d5b533079f17c378e08ce5572486850fefa81`，区块 51757545，同样 Active）。
  本项目的买方注册以 **1830** 为准；1831 如需清理可用 MCP `build_revoke` 撤销，本轮未擅自撤销。

### MandateMesh Seller ✅
- 所有者账户：`4EwtwXqUpczLaCVjHJQ91JTK4fXd6AcHUMrTTxNUvQchexfFsK`
- **token_id：1832**；CIS-2 token address：`JyP9UeDBydK8QUc4Sff3H`
- 注册交易：`66d82ee16913fde6795b3d3499ebedfeaba81291ce210dd08b77f67d3cc1536b`
  - CCDExplorer：https://ccdexplorer.io/testnet/transaction/66d82ee16913fde6795b3d3499ebedfeaba81291ce210dd08b77f67d3cc1536b
- `verify_agent_card`：**match: true**；状态 Active；能耗 2,636 energy（约 28.01 测试 CCD，测试网汇率）

## CIS-8 跨链绑定 ✅（降级杠杆第一位 — 已完成，未降级）

把 MandateMesh 在 HashKey Chain 测试网（`eip155:133`）的 EVM 侧 agent 地址绑到 Concordium：
流程为 `build_cis8_canonical_bytes` → EVM 密钥 ethereum-personal-sign 签名（测试网专用密钥，
只在仓库外进程内使用、未落盘未外传）→ `build_cis8_register` 提交 CIS-8（12801）
→ `build_set_external_reference` 把 Cis8 引用挂到 CIS-8004 token 上。

| 侧 | EVM 地址（eip155:133） | CIS-8 registerExternalKey 交易 | setExternalReference 交易 | 核验 |
|---|---|---|---|---|
| Buyer | `0x50Cd889188b82E907B6aA917791513a88a198A1B` | `9ca62acd4002b4cec7137e442f13ba3322769d94835ca735f8449d5726b020c8` | `56f589b9aa5321532910bbee9a1aba42fbfc7a4f1f5e9169cb3ea137d00f24d7` | `owner_of_key` → 买方 CCD 账户、Active；`agent_by_external_reference` → token 1830 ✅ |
| Seller | `0x74a561A7A78A126e916e6B318E6212D9bfa63C64` | `e655f1df3c718cbb37c709090f17bcb47e62956731b6a359a70452f920b26302` | `e7d4554876ee89070541a5dc238ec8582e2a0ed8abd7e1a71822310688ab2523` | `owner_of_key` → 卖方 CCD 账户、Active；`agent_by_external_reference` → token 1832 ✅ |

CCDExplorer 链接格式：`https://ccdexplorer.io/testnet/transaction/<交易哈希>`（已实测可达）。
注：CIS-8 合约在链上把公钥规范化存为 compressed 形式（买方 `02132ca0…e4a`、卖方 `027237fb…196`），
按 uncompressed 形式查询 `owner_of_key` / `agent_by_external_reference` 均可正常解析。

## 复现/续办信息

- 注册脚本（仓库外）：`~/workspace/concordium-hackathon-private/spike/registry-register.mjs`
  （register / cis8-register / set-external-ref 三个子命令）、`cis8-prep.mjs`（CIS-8 规范字节+签名生成）。
- 原始链上结果存档（仓库外）：`registry-register-seller.json`、`registry-cis8-{buyer,seller}.json`、
  `registry-setref-{buyer,seller}.json`、`cis8-spec-{buyer,seller}.json`（仅公钥+签名，无私钥）。
- 后续若改卡片内容：重托管新字节后用 MCP `build_set_agent_uri` 更新链上 URI/哈希即可。
