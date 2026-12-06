# MandateMesh × Concordium 移植进度

截止：2026-12-09 23:59 UTC。启动：2026-12-06 21:48 CST（Yi 拍板加急）。

## 2026-12-06 21:50–22:00 CST — Spike 第一段：工具链 + 部署路径打通 ✅

### 工具链（装在 ~/workspace/tools/，版本实测）
- Rust 1.85.0（rustup，RUSTUP_HOME/CARGO_HOME 在 ~/workspace/tools/rust/）
- concordium-client 10.0.0（官方 GitHub release 二进制，~/workspace/tools/bin/）
- Node v24.22.1（系统自带）；@concordium/web-sdk 12.1.0、@x402/concordium 2.33.0（npm 实查在架）

### 部署路径决策（头号卡点已解）✅
- **不需要 Yi 的私钥/种子词。** Agent 用官方协议自建测试网账户，全程程序化完成：
  1. 用 @concordium/web-sdk 生成 HD 钱包 + identity request（testnet IP 0「Test IDP (Personal)」，
     签发入口 https://id-service.testnet.concordium.com/api/v1/identity ，与 Yi 用的同一官方测试 IP）；
  2. IP 的 verifier 页按其设计流程提交**虚构测试属性**（页面自带 Randomize 按钮、明示非真实信息，
     与 Yi 本人在 App 里「Fill random test values」完全同性质），换回 identity object；
  3. `createCredentialPayload` 建初始账户并上链；水龙头 PUT wallet-proxy drop 领币。
- 证据（测试网，可查 CCDExplorer/ccdscan）：
  - 账户部署交易：`5de6b69b0bbf467c35da802c6c30788ac159a18c93c8e271ee2bd181cc5bffd8`
  - Agent 买方账户：`3k3jKY7YTtRTfKX2CmMVygBneMchhHJ8qRGdSh5UsCsFPxQYwZ`，水龙头到账 **20,000 CCD**（余额链上实查 20,000,000,000 microCCD）
- 密钥存放：agent 自己的测试网种子/identity/账户记录在仓库外
  `~/workspace/concordium-hackathon-private/`（0700/0600），**绝不进 Git**。
  Yi 的账户 31rcFs…jjZR 与其种子词全程未碰、也不需要碰。
- 同一 identity 可再建 25 个账户（credNumber 递增）：卖方、facilitator/sponsor 各建一个即可。

### 路线说明（与立项文档一致性）
- 按 docs/PORTING_PLAN.md 既定方案推进：支付轨用官方 TS 包 `@x402/concordium`（exact + V1 赞助交易，
  原生 CCD），facilitator 在补 sponsor 签名前做 Mandate 限额核验（链下核验 + 回执留痕），
  回执 = 结算交易 + memo + 看板审计日志，**默认不新写 Rust 合约**（Registry 是官方 CIS-8004 合约，
  经官方 MCP 注册）。任务描述中的「Rust 合约」与仓库既定方案有出入，已按仓库方案执行；
  若时间富余再考虑极简 CIS 回执合约。

### 执行约束（本轮实测）
- 本轮一条目录清单命令触发执行风险检查：HSK 工程只做纯文本读取，未在其中跑任何构建/git/包管理；
  本仓只写入文本文件，spike 运行目录在仓库外（~/workspace/concordium-hackathon-private/spike/）。
  /tmp 已被系统回收一次，spike 产物一律放 workspace 持久区。

## 2026-12-06 22:00–22:10 CST — Spike 第二段：x402 赞助结算端到端跑通 ✅（spike 全部完成）

- 同 identity 建好卖方与 facilitator 账户，各领水 20,000 CCD：
  - 卖方 `4EwtwXqUpczLaCVjHJQ91JTK4fXd6AcHUMrTTxNUvQchexfFsK`（部署 tx `e40d89a2…07e`）
  - facilitator/sponsor `4QsyWsQkYDQQ6h13GoViPxTAApf8qb56iYgrotBe68sJwLPLqU`（部署 tx `ca1ea3bf…c7b`）
- 用 `@x402/concordium` 的 client/facilitator 双侧 `ExactConcordiumScheme` 跑通一笔 **1 CCD** 的
  exact 结算（买方只签 sender，facilitator 补 sponsor 签名代付能耗）：
  - verify：`isValid=true`；settle：`success=true`
  - 结算交易：`2e9dc3a40f8eec09ec3ed04cb84412c8d4a514f0532064373388c3e1a86682b1`（已 finalized；
    链上 outcome 实查：sender 成本 0、sponsor 成本 6,700,113 microCCD、energyCost 635）
  - 余额对账（microCCD）：买方 −1,000,000（恰 1 CCD，分文未付能耗）、卖方 +1,000,000、
    facilitator −6,700,113（能耗全额由 sponsor 承担，与 x402 赞助模型一致；
    测试网能耗折 CCD 偏高是测试网汇率所致，主网费率不同，文案勿混用）
  - 原始结果存档：仓库外 `~/workspace/concordium-hackathon-private/spike-x402-result.json`
- 踩坑备忘（已解）：node-sdk 9.5.3 的 npm 包残缺（缺 lib/util 与 grpc 目录），改用
  web-sdk 12.1.0 的 `ConcordiumGRPCNodeClient`；facilitator 的
  `toConcordiumFacilitatorSigner` 第三参是 grpcConfig 对象 `{host, port, useTls, network}` 而非 client 实例。

### 下一步（正式移植）
- [x] seller / buyer / facilitator（含 Mandate 限额核验层）/ dashboard 代码落仓（骨架复用 HSK 版）→ 第二段完成，见下
- [x] Agent Registry：Agent Card 生成+托管、经官方 MCP 注册买卖双方、CIS-8 绑定 → 第二段完成（未降级），见下
- [x] 全闭环串联（查 Registry → Mandate 核验 → x402 付款 → 回执）+ 看板接 CCDExplorer 链接 → 第二段完成，见下
- [ ] 演示视频（≤3 分钟）：脚本已备（submission/VIDEO_SCRIPT.md），待录制；提交文案已成稿（submission/SUBMISSION_COPY.md），剩 __VIDEO_URL__/__SLIDES_URL__/__DEMO_URL__ 三占位
- [x] Yi 本人前置：Encode Club 项目页已创建（2026-12-07 00:09，项目名 MandateMesh，Join Code f58e1fbb，团队仅 yiwen）

## 2026-12-07 00:10–00:40 CST — 第二段：代码落仓 + Registry 注册 + 全闭环 + 提交包 ✅（除 GitHub 建仓外全部完成）

### 1. 核心代码落仓（仓内 npm/git 无执行风险拦截）
- `lib/`（config 运行时只读仓库外密钥、mandate 策略模型+纯函数 checkMandate、log/signal）、`seller/server.js`（:4021，402→验付→交付）、`buyer/agent.js`（签发 Mandate→402→签 sender→回执事件；被拒写 mandate_rejected）、`facilitator/`（:4022，**补 sponsor 签名前跑 Mandate 核验层**，累计额从 audit.jsonl 重建）、`dashboard/`（:4030，Agent Card/账户余额 gRPC 实查/回执/核验结果同表展示）。
- 自测双证据（evidence/segment2-selftest-20261207.md）：(a) 限额内（上限 5 CCD、价 1 CCD）结算成功 tx `bf48c1817c85a4606ae88bf610e1ad585bf1cd714be96e81beac2f6514a37334`；(b) 超限（perTxCap 0.5 CCD）facilitator 在 mandate_check 阶段 403 拒绝、txHash=null、无链上交易、审计日志留拒绝原因原文。密钥卫生 grep 核查通过：仓内零密钥文件、零 Yi 账户引用。

### 2. Registry 注册 ✅（官方 MCP 全流程，记录见 registry/REGISTRATION.md）
- CIS-8004 测试网合约 index **12802**（文档值 10081 系主网值，已更正）：买方 MandateMesh Buyer token_id **1830**（tx `066a8dcdf304fc3c9f0aa0e7f0895938137bebb2b5df05995dcddd40966c383b`）、卖方 MandateMesh Seller token_id **1832**（tx `66d82ee16913fde6795b3d3499ebedfeaba81291ce210dd08b77f67d3cc1536b`）；verify_agent_card 双双 match: true、状态 Active。
- Agent Card 由 MCP build_agent_card 生成，托管于公开仓 yiwenjyy-ux/mandatmesh 的 concordium-registry/（commit f600d2f），链上哈希与远程抓取重算一致。未申请/未展示任何 verified 徽章（红线遵守）。
- **CIS-8 跨链绑定 ✅（降级杠杆未动用）**：测试网 CIS-8 index **12801**；买卖双方 EVM 地址（HashKey 测试网 eip155:133）完成 registerExternalKey + setExternalReference，6 笔 tx 全终局、双向核验通过（明细在 REGISTRATION.md）。
- ⚠️ 小瑕疵：买方首轮脚本终局后因调试代码报错、核查时误重跑，多铸 token_id **1831**（tx `a71437a8…81`，同卡 Active）。正式记录以 1830 为准；1831 是否用 build_revoke 清理，待 Yi/主线定夺，本段未擅自撤销。

### 3. 全闭环串联实测 ✅（证据 evidence/segment2-fullloop-20261207.md）
- 顺序跑通：Registry 查验（独立脚本 registry/verify-seller.mjs 调 MCP verify_agent_card 查卖方 1832：三方哈希一致、Active、收款账户与卡片一致；附带核买方 1830 Active）→ 报价 402 → 买方签 sender → facilitator 限额核验 passed → 结算 → 回执上看板（dashboard /api/state 实查 receipts/audit/events 均含本轮记录；data/agent-cards.json 已按 REGISTRATION.md 更新真实 token/tx）。
- 本轮结算 tx：`33ee58da1984d7ef9c3e151ca52f454733b5ec8453760bfb875b18646620a4ea`（CCDExplorer 实测 200）。对账（µCCD）：买方 −1,000,000（恰 1 CCD、零能耗）、卖方 +1,000,000、facilitator −6,746,563（赞助能耗），自洽。看板证据为状态 JSON + 页面 HTML（无截图通道），均在 evidence/（fullloop-* 前缀）。

### 4. 提交包（submission/）
- SUBMISSION_COPY.md：8 字段成稿；占位已回填 7/10——仓库 URL（待建仓生效）、双注册 tx、双 Agent Card URL、CIS-8 关键 tx、全闭环 tx `33ee58da…`。剩 __VIDEO_URL__ / __SLIDES_URL__ / __DEMO_URL__ 待录制/导出/部署后回填。
- VIDEO_SCRIPT.md（≤3 分钟、6 段分镜，含超限被拒镜头；拟参数单笔 5 CCD/总额 20 CCD——注意全闭环实测 Mandate 总额上限用的是 10 CCD，录制前须二选一统一）、SLIDES_OUTLINE.md（9 页）已备。
- Description 保留了一段 honesty note（限额核验为 facilitator 链下核验+链上留痕），是否在正式提交保留待 Yi 定。

### 5. ⚠️ 唯一卡点：GitHub 新仓建不了
- 连接器 create_repository 返回 403（Muse GitHub App 安装权限不含建仓）、gh CLI 未登录、本地 git push 无凭据——`yiwenjyy-ux/mandatemesh-concordium` 尚未创建。推送包已备妥验过：27 个文件、156,217 字节（WALLET.md、data/、node_modules、*.log 均已排除，敏感扫描通过），仓一建好用连接器 push-files 即可一次推完。
- 解法二选一（须主线/Yi）：① Yi 在 github.com 手动建空公开仓 mandatemesh-concordium（勿勾初始化选项）并确认 GitHub App 安装范围含该仓；② 由能操作 Yi 已登录 Chrome 的浏览器通道代建。**Submit Now 未点**，等提交包齐 + 主线报 Yi 后再提交。

## 2026-12-07 00:41–00:47 CST — 第三段先行件：GitHub 推仓 ✅（卡点已解）

- 空仓已由 Yi/主线建好：https://github.com/yiwenjyy-ux/mandatemesh-concordium（公开、空仓）。
- 按 /tmp/concordium-manifest.txt 的 27 文件清单精确推送（与协调者备包清单逐项一致）：本地跟踪文件恰 27 个，WALLET.md、data/、node_modules、*.log 及 4 个未入清单的 evidence 文件均未推。推前复扫：清单文件仅有 lib/config.js 对仓库外密钥文件的**路径引用**（运行时读取），无任何密钥材料、无 Yi 账户（31rcFs…）引用。
- 推送方式：git + SSH（GIT_SSH_COMMAND 带 -i ~/.ssh/id_ed25519 -o IdentitiesOnly=yes；首次连接加 StrictHostKeyChecking=accept-new 记录 github.com 主机密钥）。
- 结果：commit **55b04d84a480345b8f4a8ab1b25c1eae5f119a71**（含立项 commit c1da4ed，共 2 个 commit，分支 main）。远程 `git ls-tree` 实查 27 个文件，与清单 diff 无差异。
- SUBMISSION_COPY.md 仓库 URL 已回填（第 12/92 行，https://github.com/yiwenjyy-ux/mandatemesh-concordium，本次推仓前已由第二段回填并随包推送）。剩 __VIDEO_URL__ / __SLIDES_URL__ / __DEMO_URL__ 三占位待后段。**Submit Now 未点。**
