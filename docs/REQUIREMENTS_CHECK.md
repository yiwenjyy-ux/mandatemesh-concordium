# 参赛要求核查（2026-11-29，全部来自官方页面原文）

来源：
- Encode Club 赛事页 https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon
- Concordium 官方说明 https://www.concordium.com/article/concordium-trusted-agents-hackathon-encode-club
- Concordium 官方文档 docs.concordium.com（Agent Registry 指南 / 开发环境设置 / 交易所接入指南 / Request test CCD）

## 1. 组件要求：只用 x402 + Registry + 赞助交易、不碰 ID —— ✅ 形式上满足

赛事页 Requirements 原文：

> "It must make meaningful use of at least one Concordium component: Concordium ID or
> Verify and Access, the Agent Registry and Verified by Concordium badge, **x402
> payments**, Protocol-Level Tokens, **sponsored transactions**, or the **Agent
> Registry MCP server**."

这是「至少一个」的析取清单：x402 payments、sponsored transactions、Agent Registry
MCP server 每一项都独立成项。本项目用三项（x402 + 赞助交易 + Registry/MCP），
形式合规不依赖任何 ID 组件。

配套原文（同页）：

> "Your project must run on **Concordium testnet**. Test CCD is free from the faucet,
> so you never need to buy anything."

**但要如实提示评分现实**：评审第一维是 "Depth of integration: how meaningfully the
project uses Concordium **identity, the Agent Registry and agent payments**"，且赛事
主题核心是「证明 Agent 背后有 verified human」。不挂 badge 会在这一维天然吃亏。
对冲打法（已写进移植计划）：Registry 真登记 + Agent Card 真发布 + CIS-8 把
MandateMesh 已有的 EVM 侧 Agent 地址跨链绑定过来，再主打「Accountable agents」
方向（Mandate 授权账本 + 回执 = EU AI Act 记录留存，赛事建议方向之一），
用问责深度补身份深度。

### 关于 Registry 注册本身是否强制实名

官方 Agent Registry 指南（docs.concordium.com/en/mainnet/how-to/integrations/agent-registry.html）
的原生注册流程只有五步，全程无实名环节：

1. MCP 工具 `build_agent_card` 生成 Agent Card JSON + SHA-256；
2. 把 Card 托管到公开 URL（须逐字节一致）；
3. MCP 工具 `build_register` 生成待签交易（参数：agent_uri、metadata_hash、Concordium 账户）；
4. 用 Concordium 钱包签名提交，铸出 CIS-8004 NFT，拿到 token_id；
5. `verify_agent_card` 校验链上哈希与托管文件一致。

Badge 是注册之上的另一层（原文只说 agents "**can be** linked to verified human
owners"），不是注册前置。本项目只做注册、不申请 badge，Agent Card 不写任何
verified 断言。

### 关于测试网账户与「identity object」（必须向 Yi 透明说明的一点）

Concordium 的账户模型要求账户从一个 identity object 派生，测试网也不例外；
但官方文档明文测试网 identity **不做核验、不需要证件**：

- 开发环境设置页原文："Configure it to run on testnet with an identity created from
  the Concordium testnet IP… **You don't have to provide an ID to create an identity
  on testnet when selecting `Concordium testnet IP`.** Test identities are meant for
  testnet testing only."
- 交易所接入指南原文："Start on testnet. **No identity verification is needed.** …
  identities are issued without verification."

即：建测试网钱包时会走一个「创建 testnet identity」的协议动作，但不提交任何真实
证件、不做实名核验，与红线（不做 Concordium ID 实名/Verified badge 路径）不冲突。
主网才需要真实 IdP 核验——那只写进提交物的「path to production」文案，本次不做。

## 2. 报名/注册流程与 Yi 本人必须做的步骤

官方说明原文："To take part, **create an Encode Club account and apply on the
programme page**." 提交从 Encode 的 project page 发起（"Submit from your project
page by Wednesday 9 December, 23:59 UTC"）。

**Yi 本人步骤清单**（agent 不能代做）：

1. 注册 Encode Club 账号（邮箱）并在赛事页点 Apply 报名；
2. 在 Encode 平台创建 project page（Checkpoint 1 已于 11-22 过，见风险 3，
   注册后须第一时间确认还能建项目页）；
3. 安装 Concordium Wallet for Web（浏览器扩展），选 testnet + `Concordium testnet IP`
   创建测试网 identity 与账户，**24 词恢复短语由 Yi 本人离线保管**；
4. 在钱包内点 Request CCD 领测试币（每账户一次，2,000 CCD，见 §4）；
5. 构建期需要账户密钥时：由 Yi 导出账户 key 文件并放到仓库外指定本地路径
   （或关键交易 Yi 本人签），二选一在开工时定；
6. 12-09 提交前 Yi 确认提交内容、点最终提交（沿用既有口径：正式提交前再确认一次）。

agent 可做：全部代码移植、Agent Card 生成与托管、注册交易构造、看板、视频、
提交文案草稿（钱包签名与平台账号动作除外）。

## 3. 提交物清单（赛事页 "What to submit" 原文）

- A description of what you built, how it works and which Concordium components it uses
- A public code repository
- A demo video of up to 3 minutes
- A CCDExplorer link showing your agent, contract or transactions
- Your path to production: what it would take to go live on mainnet, in front of real users

评审四维：Depth of integration / A credible path to production / It works（端到端
demo）/ Usefulness。官方提醒："The platform locks at the deadline, so submit early."

关键日期：构建窗 11-19 已开；office hours 每周二、五 15:00 UTC 至 12-08；
**提交截止 12-09 23:59 UTC**；评审 12-10–11。

## 4. 测试网与水龙头（官方文档实证）

- 公共测试网节点：`grpc.testnet.concordium.com:20000`（gRPC v2，TLS）。
- x402 测试网 CAIP-2：`ccd:4221332d34e1694168c2a0c0b3fd0f27`（x402 SDK 网络表）。
- 水龙头：钱包内 Activity → **Request CCD**，每账户一次。数量两处官方文档不一致：
  开发环境页写 2,000 CCD；Request test CCD 页写 20,000 CCD（且要求账户无入账记录）。
  另可 `curl -X PUT https://wallet-proxy.testnet.concordium.com/v0/testnetGTUDrop/<账户地址>`
  直领一次。任何一种都远超演示所需（x402 演示单笔 1 CCD 量级）。
- 浏览器：CCDExplorer（ccdexplorer.io，有 testnet 视图），提交物里的链接用它。

## 5. 奖金发放方式与 KYC —— ⚠️ 官方未写明（开放风险）

- 赛事页只写奖金数额（前三各 1M CCD）与 Grants Program 资格，**通篇未提发放方式、
  发放时间与 KYC 要求**（已逐行核对赛事页与 Concordium 官方说明）。
- 第三方旁证（非官方，仅作先验）：gigs.sh 的 Encode Club 指南称其活动奖金一般以
  赞助方代币/USDC 链上发放、"KYC required: no"、法币赛道才涉及赞助方 KYC；
  但另一个 Encode 赛事（Mezo）明文要求获奖者完成 KYB 才发放——**逐赛事差异真实
  存在，不能推定**。
- 处置：Yi 注册后第一时间在官方 Discord / office hours 向主办方确认两件事——
  ① 1M CCD 发到什么地址（测试网身份对应的主网账户？）；② 发放前是否需要任何
  身份核验。**参赛与构建本身不触发任何核验**；若领奖环节被要求实名，按红线停下
  报 Yi 拍板（最坏情况是弃奖，不影响已投入的零成本）。

## 6. 风险清单

1. **领奖 KYC 未明示**（见 §5）——开工前先问清，避免白干；问清渠道：Discord/office hours（免费）。
2. **评分身份维吃亏**——不用 badge 是主动取舍；用 Registry+CIS-8 跨链绑定+问责账本对冲，预期名次上限低于全栈身份方案，如实接受。
3. **晚入场**——Checkpoint 1（11-22，建项目页）已过；第三方列表称 registration closes Dec 9，官方页仍挂 Apply。注册后若无法创建 project page，本项立即止损。
4. **@x402/concordium 成熟度**——官方 TS 包（r402 文档称其默认端点与 @x402/concordium 2.24 对齐）；12-04 先做 spike 验证，失败则用 @concordium/web-sdk 按 sponsored tx 规范手写 facilitator（r402-concordium 源码可作参照）。
5. **CCD 价格波动**——1M CCD 的美元价值以发放时为准，可能与 $2,500 出入较大；定位为零成本彩票，不为它加码投入。
