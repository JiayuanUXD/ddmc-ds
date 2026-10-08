# 阶段 4–5 接手修复最终验收记录（待设计负责人验收）

> 日期：2026-10-08 ｜ 执行：Claude Code（接手计划 T16 实现方；同日按全分支整体评审做了一轮修复，见 §1 末）｜ 分支 `fix/phase45-takeover`（起点 main `fc29499`）
> 依据：接手计划 `docs/superpowers/plans/2026-09-30-phase4-5-takeover.md`；复验收报告 `docs/superpowers/reports/2026-09-30-phase4-5-reacceptance.md`（下称「复验收」）；原评审 `docs/superpowers/reports/2026-09-29-phase4-5-review.md`（下称「评审」）；交接文档 §4.3、§5；全分支整体评审 `EVI/t16-final/process/final-review.md`。
> 证据：`docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/`（下称 `EVI`），本任务的在 `t16-final/`：`gates/`（P1 每条命令的原始输出，含 `exit=` 行与 `summary.md`）、`commit.txt`、`click-through.txt` 与 `shots/`、`components.md`、`verify-table.txt`、`status-proposal.md`、`process/`（主会话台账与各任务评审的归档）、`review-fixes/`（整体评审修复波的 RED/GREEN）；首次终验（`593ad0d`）的日志留在 `gates-593ad0d/`、`click-through-593ad0d.txt`。脚本在 `scripts/`（`p1-gates.sh`、`p1-summary.mjs`、`click-through.mjs`、`check-record.mjs`、`verify-table.mjs`）。
> 本记录的数字取自干净检出 `388aee8` 上的命令输出（P2：`git bundle` 克隆到会话 scratchpad，跑完删除）。`388aee8` 之后的提交只有证据、本记录、README 与 STATUS 提案，不改代码。

## 1. 结论与范围

**结论：接手修复完成，提请设计负责人验收。** 在干净检出 `388aee8` 上，P1 全套门禁通过（g0–g9 exit 0；216 个测试文件 / 7126 个用例，失败 0；阶段 4、5 治理无待确认项、各阶段无漂移；覆盖率 99.5%；工作区干净）；7 个导出页逐页、逐状态、逐个可交互元素的点击记录失败 0（判定比首次终验更严：Tab 只换选中态、页面内容不变也判失败）；C1 的 3 条 DeepSeek 真实生成已完成。STATUS 只写了变更提案（`t16-final/status-proposal.md`，拟 `READY`），没有改 `docs/handoff/STATUS.md`。

范围：接手计划的 T1–T16，加主会话插入的整修 A、整修 B 与整体评审修复波（台账归档 `EVI/t16-final/process/progress.md`）。覆盖复验收 §1.1 的全部决定、§3 的 C1–C5/I1–I6/M1–M8、§4 的严重 2 项/重要 9 项/次要 6 项、§5 的 5 条文档站跟进项，以及评审 §8 的复验收清单（逐条见 §3）。不在范围内（计划「范围」一节）：删除三个并行分支、合并 main 与推送、文档站视觉工作（F1–F6、F8）——均由主会话处理。

T16 本身的改动（都先写失败用例，RED/GREEN 日志在 `t16-final/` 与 `t16-final/review-fixes/`）：
- `76a3731`：补整修 A 评审遗留——分类页二级分类选中行的淡阴影（ddds `分类页.tsx:382`；评审与补充说明写的 `:384` 经 `verify-table.mjs` 报错后核对源码更正为 `:382`），对照表 §4.2 加一行，`category-view/rules.md` 两处旧内容改为现状。
- `001e4c4`：逐页点击记录第一轮发现的问题，回到对应楼层修（见 §9）。
- `593ad0d`：逐页点击脚本与记录一致性检查脚本（首次终验在这个提交上，全绿、点击失败 0）。
- 整体评审修复波（`process/final-review.md`：Needs fixes，I-1–I-3 与 Minor 1–15；整修 B 评审 Minor 一并做）：
  - `ab966bf`：I-1 一级页 TabBar 只切选中态、页面不变是假跳页——`navigate.to` 可写 `{ "$event": "<字段>" }`（schema、校验 `E_EVENT_FIELD`、运行时 `E_ACTION_TARGET`、AI 上下文签名），PrimaryTemplate 的 `tabChange` 载荷加 `page`（home/category/cart/profile 页面 id，AI 位「吃什么」），点当前 Tab 不发事件，四个一级页改为 `set activeTab` + `navigate {"$event":"page"}`，导出页提示「将跳转到 <页>」；点击脚本对「Tab 只换选中态」判失败。I-2 `rules.orderPagesStatesSource` 的 detail 按 T16 后的实情改写，经 CLI seed 后以授权标注重新入账。I-3 商详「收藏」带 `aria-pressed`。
  - `0aa5393`：Minor——跳转改用真实页面 id；HomeHeader、SoulRecipe、QualityTraceability、Faq 进 `COVERED_BLOCKS`；第三方许可声明脚本挪到 `tools/third-party-notices`（文档站声明挪动前后逐字节相同）、导出目录页列出声明文件；离线兜底补两条断言；`.env.example` 补 DeepSeek 空键；陈旧注释更正。
  - `5c67b69`：台账与评审归档到 `process/`，路线图点名首页导出余量。
  - `388aee8`：在 `5c67b69` 的干净检出上跑新判定的点击脚本，20 条失败全是分类页「筛选结果为空」状态下切分类（内容本来就是空态，切换后如实保持为空，`click-through-5c67b69-before-empty-state.txt`）；给分类页空态加 `data-part="empty-state"`，脚本对「前后都是空态」的 Tab 切换单列为「空态内切换」。

## 2. 门禁表（干净检出 `388aee8`）

被验证的提交：`388aee8`（`t16-final/commit.txt`）。按 P1 顺序执行（`scripts/p1-gates.sh`），环境 arm64（`gates/arch.txt`）、Node 24、pnpm 11.7。每行的 exit 与摘录都来自同名日志；`scripts/check-record.mjs` 逐项比对本节的表格与日志（§10 末尾有它的输出）。

### 2.1 各门禁退出码

| 日志 | exit | 命令 | 关键输出 |
|---|---|---|---|
| `g00-install` | 0 | `pnpm install --frozen-lockfile` | — |
| `g01-tokens-build` | 0 | `pnpm tokens:build` | — |
| `g01b-tokens-build-diff` | 0 | 核对 g1 后的变化 | 只有 `tokens.json`、`tokens-lite.json` 的时间戳变化 |
| `g02-typecheck` | 0 | `pnpm -r run typecheck` | — |
| `g02b-manifest-before-test` | 0 | `pnpm manifest`（测试前） | tokens.json（896 个设计变量）、components.json（49 个组件）、blocks.json（46 个楼层/骨架）、pages.json（7 个页面） |
| `g03-test` | 0 | `pnpm -r --no-bail run test` | 见 2.2 |
| `g04-lint-tokens` | 0 | `pnpm lint:tokens` | 检查了 523 个文件，没有发现写死的数值。 |
| `g05-check-pages` | 0 | `pnpm check:pages` | 检查了 7 个页面，没有发现问题。 |
| `g06-manifest` | 0 | `pnpm manifest` | 同 g2b |
| `g07-export-pd` | 0 | `pnpm export product-detail` | product-detail.html 1108 KB |
| `g08-export-all` | 0 | `pnpm export` | 见 2.3 |
| `g09-docs-build` | 0 | `pnpm docs:build` | ✓ built in 2.37s |
| `g10-governance-check-p0` | 1 | `pnpm governance check --phase 0` | 见 2.4（有待确认项时以 1 退出是正常的） |
| `g10-governance-check-p1` | 1 | `… --phase 1` | 同上 |
| `g10-governance-check-p2` | 1 | `… --phase 2` | 同上 |
| `g10-governance-check-p3` | 1 | `… --phase 3` | 同上 |
| `g10-governance-check-p4` | 0 | `… --phase 4` | 阶段 4 没有待确认项。 |
| `g10-governance-check-p5` | 0 | `… --phase 5` | 阶段 5 没有待确认项。 |
| `g11-tokens-coverage` | 0 | `pnpm tokens:coverage` | 总体覆盖率 99.5%（1810/1819 次） |
| `g11b-coverage-diff` | 0 | 核对 g11 后的变化 | 只有 `coverage.json`、`coverage.md`、`tokens.json`、`tokens-lite.json` 的时间戳变化 |
| `g12-git-status` | 0 | 还原只有时间戳变化的文件后 `git status --short` | 输出为空 |
| `g12b-failure-screenshots` | 0 | `find packages apps -path '*/__screenshots__/*' -name '*-[0-9].png'`（另查两位数） | 没有失败截图 |

### 2.2 g3 各包测试数

| 包 | 测试文件通过 | 测试文件失败 | 用例通过 | 用例失败 | 用例跳过 |
|---|---|---|---|---|---|
| packages/tokens | 5 | 0 | 304 | 0 | 0 |
| tools/governance | 7 | 0 | 100 | 0 | 0 |
| tools/token-lint | 6 | 0 | 125 | 0 | 0 |
| packages/ui | 48 | 0 | 1677 | 0 | 0 |
| tools/figma | 23 | 0 | 401 | 0 | 0 |
| packages/biz | 16 | 0 | 373 | 0 | 0 |
| packages/blocks | 21 | 0 | 1167 | 0 | 0 |
| tools/structure | 5 | 0 | 1346 | 0 | 0 |
| packages/page | 30 | 0 | 458 | 0 | 0 |
| apps/export | 7 | 0 | 81 | 0 | 0 |
| apps/docs | 48 | 0 | 1094 | 0 | 0 |
| 合计（11 个包） | 216 | 0 | 7126 | 0 | 0 |

与整修 B 的终验（`6478c33`，215 / 7074）相比：T16 首次终验（`593ad0d`，215 / 7080）多 6 条（tokens 1、ui 1、blocks 3、page 1）；整体评审修复波再多 1 个测试文件、46 条用例——blocks 31（PrimaryTemplate 事件 2 条；四个楼层进 `COVERED_BLOCKS` 后自动生成的契约存在 4、事件有用例 8、点击 8、键盘 8；分类页空态标记 1）、page 8（navigate `$event` 运行时 2、校验 2、真实一级页跳转 1、商详收藏 1、离线兜底 2）、export 4（新文件 `notices-source.test.ts` 3、目录页 1）、governance 1、token-lint 1、biz 1。另有 4 条是改写（§10「断言变化」）。`tools/third-party-notices` 是新的工作区包，没有测试脚本（它的测试仍在 `apps/docs/test/third-party-notices.test.ts`、`build-notices.test.ts`，经文档站原路径的再导出覆盖）。

### 2.3 g8 七页导出体积（预算 2253 KB，D-5）

| 页面 | 体积 |
|---|---|
| cart.html | 860 KB |
| category.html | 1537 KB |
| checkout.html | 613 KB |
| home.html | 2212 KB |
| order-detail.html | 898 KB |
| product-detail.html | 1108 KB |
| profile.html | 1046 KB |

每页旁边另有 `<id>.third-party-notices.txt`（整修 B `6478c33`），目录页 `index.html` 列出了它们（`0aa5393`）。首页余量 41 KB，是七页里最紧的（路线图第 14 条已点名）。

### 2.4 g10 治理检查

「漂移/尚未写入」一列是日志里「内容已经漂移」「尚未写入阶段」两种提示的条数，必须为 0。

| 阶段 | exit | 待确认 | 代为决定待追认 | 漂移/尚未写入 | 说明 |
|---|---|---|---|---|---|
| 阶段 0 | 1 | 1 | 2 | 0 | 阶段 0 的历史项（§7） |
| 阶段 1 | 1 | 3 | 0 | 0 | 同上 |
| 阶段 2 | 1 | 5 | 19 | 0 | 同上 |
| 阶段 3 | 1 | 6 | 0 | 0 | 同上 |
| 阶段 4 | 0 | 0 | 0 | 0 | — |
| 阶段 5 | 0 | 0 | 0 | 0 | Q1–Q10 都已按授权入账（补充说明裁定 5）；I-2 改写 detail 后重新入账，仍然干净 |

### 2.5 g11 覆盖率

总体覆盖率 99.5%（1810/1819 次）——与 D-4 接受的数字一致，T2（390 机型）、T16（新增组件值 `category-view.sidebar-active-shadow`）与整体评审修复波都没有改变它。

## 3. 逐条对照

状态取值：**已解决**（修复提交与守住它的测试都在）、**已按决定处理**（设计负责人决定或授权决定改变了要求）、**范围外**（计划明确不做，写明由谁处理）。提交号是主体提交；测试写「文件：用例名（节选）」。

### 3.1 复验收 §3：原评审 C1–C5、I1–I6、M1–M8

| ID | 状态 | 修复提交 | 测试与证据 |
|---|---|---|---|
| C1 AI 生成 | 已解决（含完成标准后半段） | T6 `862d86e`（只接 DeepSeek、上下文补使用规则与组件清单）；T15 `099965d`（第一轮 3 条全部失败，如实入档）→ T15 修复 `064fadc`（提示词给可用图片清单、资源错误回传附候选）、`d0d12c0`（重跑 3/3 第 1 轮成功）；整修 B `bd4b7bb`（E_TOAST_ONLY 校验 + 提示词 P9）、`679374d`（P9 之后重跑 3/3 成功、只弹 toast 0 条） | `packages/page/test/ai-llm.test.ts`：「其它厂商的密钥一律不启用（D-1）」「源码里没有写死任何模型名」；`ai-env.test.ts`：「只返回 DeepSeek 的键，不含 FIGMA_TOKEN」；`ai-assets.test.ts`；`ai-toast-only.test.ts`：「楼层事件只有 toast → E_TOAST_ONLY…」；真实生成输出 `…-takeover-evidence/t15-llm/`（`gen-*-run3.log`、`check-pages-run3.log` 覆盖 10 页 exit 0，`review.md`「P9 之后」） |
| C2 视觉还原与出处 | 已解决（保留偏差见 §8） | T8 `1e15994`（划线价 #C0C0C0、首页头图）；T9 `435a2af`（「我的」页按 ddds、删除无来源黑金卡）；T11 `aab4c8c`（订单变量出处改 Figma 节点）；T14 `687aa5e`、`08b1544`（对照表整篇重做与数值校验）；整修 A `c46bebb`（T14 建议修复 1–7）；T16 `76a3731`（分类侧栏选中行阴影） | `packages/tokens/test/provenance.test.ts`：「描述是 ddds src/…:行、Figma 节点 id、由已有变量推导或『无出处（…治理项…）』之一」；`packages/blocks/test/browser/ddds-restore.test.tsx`（「建议修复 1–7」与 T16「选中行淡阴影」）；对照表复核 `scripts/verify-table.mjs`：422 行、PASS 404、MANUAL 18、FAIL 0（`t16-final/verify-table.txt`） |
| C3 离线、截图、素材、图文 | 已解决 | T7 `bb1fcfd`（购物车 mock 图文对上）；T9 `435a2af`（删未引用资产与 `_archive/`、「我的」页用 ddds 素材、PROVENANCE） | `packages/page/test/content-assets.test.ts`：「每个图片文件都被某个页面引用」「…PROVENANCE 写了图片内容（subject）的，标题必须包含它」；`apps/export/test/export.test.ts` 断网用例；本次逐页点击：外部请求 0、坏图 0（§9） |
| C4 假交互 | 已解决 | T4 `eb98340`、`d66460a`（守卫）；T7 `bb1fcfd`（购物车/分类真交互）；T12 `f1718a6`、T13 `ba8d630`（两页按 P9 绑定）；整修 B `bd4b7bb`；T16 `001e4c4`（逐页点击发现的 5 类问题）；整体评审修复波 `ab966bf`（一级页 TabBar 改为如实跳转提示、收藏 `aria-pressed`） | `packages/page/test/no-toast-only.test.ts`：「<页>：没有任何只弹 toast 的事件绑定」；`packages/page/test/browser/cart-page.test.tsx`：「点『增加…数量』：数量 2→3，合计 ¥46.60…」；`category-page.test.tsx`：「点『肉禽蛋』→ 选中切过去…」；`tab-change.test.tsx`：「四个一级页的 tabChange 都是 set activeTab + navigate { $event: "page" }…」；`packages/blocks/test/blocks.test.tsx`：「楼层：事件全部未绑定时不渲染任何可交互控件（…全部变体）」；完成标准「7 个导出页逐一点一遍并附操作记录」：`t16-final/click-through.txt`（§9） |
| C5 记录与事实 | 已解决 | T1 `d3e00a3`、`08d8d7d`（勘误、截图数更正）；T3 `2af8ec3`（决定入账、组件状态段）；整修 B `27ce848`（README 95）；T16 本记录与 README、路线图 | 本记录 §2 由 `scripts/check-record.mjs` 与日志逐项比对（exit 0）；组件清单 §4、截图数 §5、决定汇总 §6、待确认项 §7 |
| I1 stable 标注 | 已解决（修复波） + T3 守卫扩展 | 修复波 `ec2de0d..0ebfd28`；T3 `2af8ec3`（26 份组件状态段、守卫覆盖 biz 与 blocks） | `tools/structure/test/status-pass.test.ts`：「<契约>（draft）：rules.md 写明了 draft 原因」 |
| I2 契约与实现 | 已解决（修复波） + T4 补 3 处接口违规 | T4 `eb98340`（AddToCartBar 回调名、ProfileOrderBelt badge、PrimaryTemplate cartBadge）；T11 `aab4c8c`（订单楼层事件拆细、英文枚举） | `packages/biz/test/callback-signatures.types.ts`；`packages/blocks/test/browser/event-payloads.test.tsx`：「每条用例的事件都在契约里声明过…」 |
| I3 设计变量规则 | 已解决 | T1 `d3e00a3`、`08d8d7d`（漂移守卫）；T3 `7c293a5`（P3-R9 残留按 Q5 A′ 入账） | `tools/governance/test/repo-drift.test.ts`：「阶段 N：固定待确认项都已写入，摘要没有漂移…」；g10 无漂移、g11 99.5%（§2） |
| I4 阶段 5 页面还原 | 已解决 | T5 `f3a1d66`（来源字段与占位标注）；T7 `bb1fcfd`（分类页滚动）；T12 `f1718a6`、T13 `ba8d630`（两页按帧补齐） | `packages/blocks/test/browser/category-scroll.test.tsx`：「8 个商品：右侧列表 scrollHeight > clientHeight…」；`checkout-page.test.tsx`、`order-detail-page.test.tsx`：「楼层顺序等于帧里的模块顺序…」 |
| I5 交接 §8 跳过的事项 | 已按决定处理（D-6 推迟并标注） | T1（路线图）、T3 `2af8ec3`（`rules.antdWrappers` 写明推迟、理由与代价）、T5 `f3a1d66` | `packages/page/test/overlay-placeholders.test.ts`：「带 placeholder 的浮层恰好是 D-6 覆盖的 8 个（不新增）」 |
| I6 测试与守卫 | 已解决 | T4 `eb98340`、`d66460a` | `event-payloads.test.tsx`（阶段 5 与订单楼层的点击、键盘用例）；`template-events.test.tsx`：「点『分类』：tabChange 恰好被调用一次…」；`packages/page/test/browser/tab-change.test.tsx` |
| M1–M6、M8 | 已解决（修复波，复验收已核实）；M8 并行分支的删除不在本计划范围 | — | 复验收 §3 |
| M7 「待迁移」断言 | 已解决 | T4 `eb98340` | `apps/docs/test/browser/tokens-categories.test.tsx`：补回「待迁移（阶段 N）」与不带阶段号的两条断言（`:124`、`:137` 起） |

### 3.2 复验收 §4：修复波新增问题

| 条目 | 状态 | 修复提交 | 测试与证据 |
|---|---|---|---|
| 严重-1 门禁不绿、数字不实 | 已解决 | T1 `d3e00a3`、`08d8d7d`；每个任务都在干净检出上跑 P1 并归档；T16 终验 | §2（`388aee8` 干净检出；首次终验 `593ad0d` 的日志在 `gates-593ad0d/`）；`check-record.mjs` exit 0 |
| 严重-2 出处不实 | 已解决 | T4 `eb98340`（触控例外原因）；T8 `1e15994`（建出处守卫）；T9 `435a2af`（黑金卡删除）；T11 `aab4c8c`（订单变量改 Figma 节点）；T14 `687aa5e`（对照表） | `provenance.test.ts`；`verify-table.mjs` FAIL 0 |
| 重要-1 划线价回归 | 已解决 | T8 `1e15994` | `packages/biz/test/browser/today-frenzy.test.tsx`：「原价删除线（C2）：…颜色是 ddds #C0C0C0…」 |
| 重要-2 372px 与 9px 页边距 | 已解决 | T11 `aab4c8c` | `packages/blocks/test/browser/order-blocks.test.tsx`：「<楼层>／<变体>：容器宽 390/375 时卡片左 = 容器左 + 9、右 = 容器右 − 9」 |
| 重要-3 按钮样式与节点相反 | 已解决 | T11 `aab4c8c` | `order-blocks.test.tsx`：「配送中（25708:176003）：『再来一单』『分享』『催单』都是描边按钮…」「待支付…只有『去支付』是实心…」 |
| 重要-4 两页结构与帧不符 | 已解决（D-2） | T5 `f3a1d66`、T10 `9f9abbf`/`171f5ad`、T12 `f1718a6`、T13 `ba8d630` | `checkout-page.test.tsx`、`order-detail-page.test.tsx`；取数清单 `t10-figma/inventory.md` |
| 重要-5 预算 2.2 MB | 已按决定处理（D-5） | T1 `d3e00a3`（方案、README、测试标题统一）；T3 `2af8ec3`（入账） | `export.test.ts`：「产物是单个文件且小于 2.2 MB 预算（D-5）」；g8 七页都 ≤ 2253 KB（§2） |
| 重要-6 治理摘要漂移 | 已解决 | T1 `d3e00a3`、`08d8d7d` | `repo-drift.test.ts`（含反证用例）；g10 无漂移 |
| 重要-7 覆盖率原因 | 已按决定处理（D-4） | T1（修复波记录 §5.8 更正）、T3（入账） | g11 99.5%（1810/1819） |
| 重要-8 首页状态栏 | 已解决 | T8 `1e15994` | `packages/blocks/test/browser/home-header.test.tsx`：「内部渲染 StatusBar，时间文字为白色（浅色主题）」 |
| 重要-9 toast 冒充成功 | 已解决 | T4 `eb98340`、T7 `bb1fcfd`、T12 `f1718a6`、T13 `ba8d630`、整修 B `bd4b7bb`、T16 `001e4c4` | `no-toast-only.test.ts`（名单常量已在 T13 删除，Step 1 的 grep 只命中第 2 行历史注释）；`ai-toast-only.test.ts`；逐页点击「只弹 toast」0 条 |
| 次要-1 占位浮层借 Faq | 已解决（D-6） | T5 `f3a1d66` | `overlay-placeholders.test.ts`：「<浮层>：内容楼层里没有 Faq」「8 个浮层的说明与计划给定的原因逐字一致」 |
| 次要-2 组件值取值卫生 | 已解决 | T11 `aab4c8c` | `provenance.test.ts`；按 P3⑤ 直接删除的变量见 §6.4 |
| 次要-3 记录陈旧 | 已解决 | T1、T3 | 修复波记录勘误；`product-card/rules.md` 状态段 |
| 次要-4 大模型自动探测 | 已解决（D-1） | T6 `862d86e` | `ai-llm.test.ts`：「什么都没配 → none」「其它厂商的密钥一律不启用」「有密钥没模型名 → invalid…」 |
| 次要-5 守卫只看第一个变体 | 已解决 | T4 `eb98340` | `blocks.test.tsx`「…全部变体」；`packages/biz/test/no-callback-guard.test.tsx`；`touch-targets.test.tsx`：「楼层触控热区：…（全部变体）」 |
| 次要-6 勾选单选语义 | 已解决 | T7 `bb1fcfd` | `cart-page.test.tsx`：「页面里没有 role="radio" 的勾选控件（多选用 checkbox 语义）」 |

### 3.3 复验收 §5（文档站跟进项，F7 已并入本计划）

| 条目 | 状态 | 修复提交 | 测试 |
|---|---|---|---|
| 1 「更多」热区 28×44 | 已解决 | T4 `eb98340`（扩到 44×44）；T11 重做后保持 | `touch-targets.test.tsx`：「OrderActionBar／<变体>：『更多』（hit-area-min，44×44）的探针没有一个落在别处」 |
| 2 契约文案与中文枚举 | 已解决 | T11 `aab4c8c` | `event-payloads.test.tsx`（按钮级事件 `payPress`/`modifyPress`… 的载荷） |
| 3 已送达显示催单、待支付时间不一致 | 已解决（Q7 取 C：删除「已送达」） | T11 `aab4c8c`、T13 `ba8d630` | `order-detail-page.test.tsx`：页面状态只有 `pendingPayment`；预计送达在预约时段内 |
| 4 11 张失败截图与忽略规则 | 已解决 | T1 `d3e00a3` | `tools/structure/test/screenshots.test.ts`：「没有被跟踪的失败截图」「忽略规则覆盖失败截图、不覆盖基准图」 |
| 5 26 个组件状态段、三份订单 rules.md | 已解决 | T3 `2af8ec3`；T11 `aab4c8c` 改写三份 rules.md；主会话 `19cbc15`（Q6 确认） | `status-pass.test.ts` |

### 3.4 复验收 §1.1：设计负责人的决定

| 决定 | 落实 | 提交 | 证据 |
|---|---|---|---|
| D-1 DeepSeek | 只认 `DEEPSEEK_API_KEY`/`DEEPSEEK_MODEL`/`DEEPSEEK_BASE_URL`，模型名不写死；3 条真实生成完成 | T6 `862d86e`；T15 `099965d`、`064fadc`、`d0d12c0`；整修 B `679374d` | `t15-llm/` |
| D-2 两个 Figma 帧 | 两页按帧补齐，三个订单楼层按节点重做；做不到的写进 rules.md 与对照表 §6 | T10–T13 | `t10-figma/inventory.md`；对照表 §5、§6 |
| D-3 授权不延续 | 修复波的代为决定逐条登记；接手期间按设计负责人 2026-09-30 的新授权由主会话决定（见 §6） | T3 `2af8ec3` | `governance/decisions/phase-5.json` |
| D-4 覆盖率 99.5% | 入账，记录原因已更正 | T1、T3 | g11 |
| D-5 预算 2.2 MB | 入账，方案、README、测试标题统一 | T1、T3 | g8 |
| D-6 选择器推迟、8 个占位浮层 | 入账，浮层改中性说明 | T3、T5 | `overlay-placeholders.test.ts` |
| D-7 390×844 | `layout.screen` 390×844，测试视口取设计变量，基准重建 | T2 `3b76a1d`、`2abaee8` | `tools/structure/test/device-viewport.test.ts` |
| 删除三个并行分支 | 范围外（计划「不在范围内」第 1 条，由主会话处理） | — | — |
| 订单楼层 4 个代码问题、三份 rules.md 恢复草稿 | 文档站分支先修（合入 main）；T11 按 Figma 重做并改写，Q6 确认 | 文档站分支；T11；`19cbc15` | — |

### 3.5 评审 §8 复验收清单

| # | 清单项 | 结果 |
|---|---|---|
| 1 | 交接 §4.3 命令 + `governance check` | §2，干净检出 `388aee8` |
| 2 | C1–C5、I1–I6 都有修复提交与测试 | §3.1 |
| 3 | D-1 之后 3 条真实生成 | 完成（`t15-llm/`，T15 是完成，不是阻塞） |
| 4 | 断网打开 7 个导出页，图片完整 | 外部请求 0、坏图 0（§9） |
| 5 | 逐页点击、键盘可达、焦点环可见 | 失败 0；键盘焦点全部有可见焦点环（§9） |
| 6 | 对照表抽查 | `verify-table.mjs` 逐行复核 422 行 FAIL 0；人工 18 行见 `t14-table/manual-check.md` |
| 7 | stable/draft 与 P3-R25 证据一致 | `status-pass.test.ts`；组件清单 §4 |

## 4. 组件清单与状态（交接 §5.7）

从干净检出 `388aee8` 的 `pnpm manifest` 产物生成（`t16-final/components.md` 是逐条清单）：

| 层 | stable | draft | 合计 |
|---|---|---|---|
| ui | 21 | 14 | 35 |
| biz | 0 | 14 | 14 |
| blocks（楼层 43 + 骨架 3） | 0 | 46 | 46 |
| 合计 | 21 | 74 | 95 |

- ui 的 21 个 stable 与 14 个 draft 名单同 README「核心组件与楼层清单」；biz 14 个、楼层与骨架 46 个全部 draft（阶段 4 的 22 个由修复波降级，接手新建和重做的按 G7 一律 draft），每份 `rules.md` 都有「组件状态：draft」段写明原因与转 stable 的条件（`tools/structure/test/status-pass.test.ts` 守着）。
- **接手新增的楼层（10）**：ProfileBenefitBar、ProfileAdRow（T9）；PageNotice、CheckoutMemberCard、CheckoutPriceDetail（T12）；OrderStatusHeader、OrderRiderPanel、OrderInfoRows、OrderRewardEntry、AdSlot（T13）。
- **接手重做的（按 ddds/Figma 改实现或契约，13）**：OrderActionBar、OrderItem、OrderItemCorridor（T11；T16 让商品条可滑动）；CheckoutAddressDelivery（T12）；ProfileHeader、ProfileOrderBelt、ProfileServiceGrid（T9）；HomeHeader（T8）；CategoryHeader、CategoryView（整修 A；T16 补阴影与 aria-pressed）；CartHeader、CartItemGroup、CartSettleBar（T7、整修 A；T16 空态全选）。另有契约接口修正：AddToCartBar（T4）、PrimaryTemplate、SecondaryTemplate、SheetTemplate、CouponList、CheckoutPayBar，ui NavBar、NoticeBar（T12 加变体）。
- **接手删除**：OrderTimeline（T13，Q8 取 A）。
- 逐条清单（契约名、中文名、版本、status、接手标注）：`t16-final/components.md`。

## 5. 截图基准

`git ls-files '*-chromium-darwin.png'` 按包计数（`388aee8`；整体评审修复波没有改任何基准，与 `593ad0d` 相同）：

| 包 | 起点 `fc29499` | 现在 | 变化 |
|---|---|---|---|
| packages/ui | 175 | 179 | +4 |
| packages/biz | 34 | 34 | 0 |
| packages/blocks | 63 | 73 | +10 |
| 合计 | 272 | 286 | +14 |

各任务的基准变化逐张写在本任务证据目录的 `baselines.md` 里（每张新增/变化的基准都打开看过）：T2 `t02-device/baselines.md`（390×844 全部重建，张数不变）、T4 `t04-guards/baselines/baselines.md`（10 张对齐修正）、T5 `t05-overlay-placeholders/baselines.md`、T7 `t07-interactions/baselines.md`、T8 `t08-visual/baselines.md`、T9 `t09-profile-assets/baselines.md`、T11 `t11-order-blocks/baselines.md`、T12 `t12-checkout/baselines.md`、T13 `t13-order-detail/baselines.md`、整修 A `t15b-fixes/baselines.md`。T1 删除了 11 张被提交的失败截图（`tools/structure/test/screenshots.test.ts` 守着）。

**T16 没有改任何基准**：分类侧栏选中行阴影（扩展 −14，几乎看不见）、OrderItemCorridor 改为同行兄弟节点（初始位置画面相同）都在截图比较器的容差内，先不带 `-u` 跑全量就通过；与整修 A 那 5 张一样，这些视觉只靠计算样式与命中断言守着（§8 第 12 条）。

## 6. 决定汇总

### 6.1 设计负责人亲自决定的（D-1…D-7）

`governance/decisions/phase-5.json` 里 `decidedBy` 为「设计负责人」的 7 条，原文见复验收 §1.1 与 STATUS 的 D-7 进展记录：`rules.llmProvider`（D-1）、`rules.orderPagesDesignSource`（D-2）、`rules.delegatedAuthority`（D-3）、`rules.coverageAcceptance`（D-4）、`rules.exportBudget`（D-5）、`rules.pickerWrappersDeferred`（D-6）、`rules.referenceDevice`（D-7）。

### 6.2 设计负责人授权后由主会话决定的（Q1、Q3–Q10）

设计负责人 2026-09-30 授权「按推荐方案执行，无需拍板」。以下各项由主会话（Claude Code）按计划「待设计负责人决定」的推荐项决定，用治理 CLI 以 `Claude Code（设计负责人授权）` 入账（`governance/decisions/phase-5.json`），可逐条推翻：

| # | 治理项 | 决定 | 理由 | 代价 |
|---|---|---|---|---|
| Q1 | `rules.statusBarModel` | A：状态栏保持灵动岛 59，`layout.safe-area.top` 44 不变 | 改动最小，与 ddds 和较新的组件 `19359:27982` 一致 | 订单详情帧是刘海 44，该页状态栏与帧不一致（§8） |
| Q2 | （未登记） | — | T2 实测覆盖率不变（99.5%），条件不成立 | — |
| Q3 | `rules.touchTargetExceptions` | 12 个非订单楼层的例外接受；两个订单楼层由 T11 重做后去掉例外；之后 T4、T9、T11、T12、整修 A 改动例外时逐次重新入账（共 6 条决定记录：T3、T4、T9、T11、T12、整修 A） | 都是 CONVENTIONS §8.3/§8.4 允许的「相邻目标 / 裁切祖先」情形 | 这些目标的热区小于 44，靠例外放行 |
| Q4 | `component.profileMemberStatesWithoutSource` | A：删除无来源的黑金卡变体、状态与 3 个变量（T9 执行，第二条记录写明删除范围） | ddds 全仓库没有黑金卡，设计负责人没有给参考 | 「我的」页只剩 ddds 的过期会员态 |
| Q5 | `rules.p3r9Residual` | A′（主会话 2026-10-01 裁定，替代原推荐 A）：`exception.insufficient-attribution-evidence` 按 accepted 以授权标注重新入账并写明范围 | A 用 modified 会让整条例外失效、覆盖率降到 99.4%，与 D-4 冲突，且 CLI 撤不回 | CLI 改不了取值清单，清单里仍有已变量化的 `#FFFFFF@0.5`，路线图保留「未闭环」 |
| Q6 | `rules.orderBlocksRulesDraft` | 确认三份订单楼层 rules.md（T11 评审通过后，主会话 `19cbc15`） | 已按 Figma 节点重做并经评审 | — |
| Q7 | `rules.orderPagesStatesSource` | C：只保留帧与组件变体推得出的状态（提单页删「未选地址」、「站点自提」不绑定；订单详情只留待支付、配送中，删「已送达」「待分拣」）；共 3 条决定记录：T12 提单页部分、T13 订单详情部分、整体评审 I-2 按 T16 后的实情改写 detail（「加购物车」→ navigate cart） | 设计负责人没有指定其它帧 | 两页可演示的状态少；没有去向的控件不绑定 |
| Q8 | `component.orderTimelineOrphan` | A：删除 OrderTimeline 楼层（T13） | 没有设计来源、没有使用者 | — |
| Q9 | `rules.epidemicContent` | B：保留结构为可选参数，页面 mock 用中性文案或不传 | 帧里防疫头部本来就隐藏 | 可选参数传入时图标不完整（rules.md 写明） |
| Q10 | `rules.navBarHeightConflict` | A：标题栏保持 42 | 与订单详情帧、ddds、`nav-bar.height` 一致 | 提单页帧是 44，差 2px |

### 6.3 主会话的裁定（台账归档 `EVI/t16-final/process/progress.md`）

以下是执行过程中主会话依据同一授权做的裁定（台账原文在 `EVI/t16-final/process/progress.md`，各任务评审在同目录）。执行方（实现子代理）没有代为决定任何设计取值；T16 执行方为让逐页点击失败为 0 改的两处交互（§8 第 11、12 条）列入待认可清单。

| 裁定 | 决定 | 理由 | 代价 |
|---|---|---|---|
| P1 加 g2b | 测试前先 `pnpm manifest`（计划修订 `d8c87ab`） | 文档站一条测试读 git 忽略的 `dist-manifest/` | 门禁多一步；文档站分支改 globalSetup 后可去掉 |
| `layout.screen` 去掉 provisional | T3 执行 | 取值已由 D-7 定下 | — |
| 交接 §5.5 新增「button 卡片显式左对齐与铺满」 | T3 写规则、T4 加守卫 | T2 发现 Faq/SoulRecipe 继承 button 居中 | 守卫判定收窄（tab/radio、纯图标按钮不算卡片） |
| Q5 改 A′ | 见 §6.2 | — | — |
| T4 多写的 STATUS 进展条目保留 | 保留 | 是主会话补充说明要求的 | 与 G14 不一致（无害） |
| stable ui 组件加显式对齐声明不降级（T4 M-2） | 不触发 G7 | 计算值与 API 不变 | 若判错，把三个组件降为 draft 即可 |
| 不改触控例外表、改加「misses 为 0」断言（T4 M-4） | — | 改表会触发种子镜像与重新入账 | — |
| 两个无障碍缺陷当轮修（T4 M-7） | IngredientNutrition 说明按钮、ModuleTitle 按钮补可访问名称 | — | — |
| 免配送费门槛 39 元 | 是 mock 示例数据，不登记治理项 | 不是设计取值 | rules.md 写明示例值 |
| 提示词压缩④（T9） | 示例入参里的 data: URI 换短标记，三个契约变体改回占位图 | 腾出约 1.6 万字，不动契约/参数/事件名/上限 | 提示词示例不够直观 |
| T10 远程库组件 404 | 每个 key 只请求一次、原始响应存证后继续；取不到的变体按 Q7 C | 不反复重试 | 23 个远程库组件取不到（§7） |
| 绿卡/余额切换只改变量（T12） | 可接受 | 帧里没有金额数字 | 切换不改合计 |
| 对照表建议修复属于 C2 还原范围 | 整修 A 一并修 | 实现与 ddds 不符 | — |
| 对照表范围不含阶段 1–3 组件 | — | 阶段 1–3 已有各自验收 | — |
| T14 cartCount 测试借派生配置挂显示位置 | 接受（T16 已随绑定改写删除，见 §8 第 11 条） | 测试手段，不改页面 | — |
| T15 失败属于 T6 缺陷 | 补「T15 修复」 | 提示词没有可用资源清单 | 多一轮 |
| T16 前加整修 A、B | 先修已知缺陷再终验 | 留到 T16 之后会让终验证据失效 | — |
| 导出引用文档站许可声明脚本 | 接受到整体评审 | 复用同一实现 | 应用跨应用依赖（整修 B 评审疑虑 4） |
| 两个工作树并行执行 | 文件不重叠，dist 冲突重新生成 | 提速 | 合并时要重新生成 tokens dist |
| ui Stepper（stable）small 描边改为 inset 阴影（整修 A `85a431a`） | 不降级 | 按 T4 M-2 的既有裁定：API 不变；改动是为了 0.5px 描边下热区不落空 | **外观有变化**：small 三格描边由 border 改为内侧阴影，中间数字格少两条描边的宽度，4 张 small 基准随之更新（`t15b-fixes/baselines.md` 第 11–14 行），写在 `packages/ui/src/stepper/rules.md`「决策：small 每格的 0.5px 描边用内侧阴影画」；若判错，降为 draft |
| ui NoticeBar（stable）新增 `white`、`white-button` 两个可选类型（T12、T13） | 不降级 | 按 T12/T13 补充说明「新增可选项不降级」：既有类型的 API 与外观不变 | 新类型的视觉证据只在订单两页的对照表 §5 里 |
| 一级页 TabBar 如实跳页（整体评审 I-1） | `navigate.to` 可取事件载荷 `{ "$event": "page" }`，PrimaryTemplate 的 `tabChange` 载荷加 `page`（Tab 标识 → 页面 id 的映射写在骨架里，AI 位写中文页名），四个一级页 `set activeTab` + `navigate` | 只切选中态、页面内容不变是 P9 一类的假交互 | 骨架知道页面 id（与 Tab 文字、图标同处）；契约事件载荷多一个字段 |
### 6.4 按 P3⑤ 直接删除的变量

`fc29499` 与 `388aee8` 的 `packages/tokens/dist/tokens.json` 路径对比（814 → 896 个；删除 18、新增 100）。删除的 18 个都是阶段 4–5 新增、`provisional`、改完后没有消费者：

| 组 | 删除的变量 | 任务 | 原因 |
|---|---|---|---|
| home-header | `bg-gradient` | T8 | 编造的绿色渐变；首页改用 ddds 的 `hero-bg.png` + 黑色遮罩（新组 `primary-template.hero-*`），整组删除 |
| order-action-bar | `button-text-line-height`、`secondary-border`、`secondary-radius` | T11 | 按 Figma 节点重做：行高用现有文字样式 16、描边改 inset box-shadow 用已有变量、100px 归并 `radius.full` |
| order-item | `card-width`、`cart-button-radius`、`cart-button-text-line-height`、`image-radius` | T11 | 去掉写死的 372 宽；100px → `radius.full`、9px → `radius.9`、行高用现有文字样式 |
| order-item-corridor | `card-width`、`item-radius`、`more-area-height`、`more-area-width`、`more-overlay-gradient`、`temperature-tag-bg`、`temperature-tag-text-line-height` | T11 | 同上；「查看更多」按 Figma 改为阴影 + 模糊（新变量 `more-shadow`、`more-shadow-blur`）；温层标签改渐变；行高重复 `type-standard-10` |
| profile-header | `black-gold-bg`、`black-gold-tag-bg`、`black-gold-text` | T9 | Q4 取 A：ddds 没有黑金卡，删除无来源的变体与变量（这 3 个是按 Q4 删除，不是 P3⑤ 的「无消费者」情形，一并列出） |

删除前各任务都按 P3⑤ 核对过没有消费者（`grep` 访问路径与 CSS 变量名为空）。

## 7. 待确认项

阶段 4、5：**没有待确认项**（g10）。Q1–Q10 都已按设计负责人 2026-09-30 的授权入账（§6.2；Q2 条件不成立未登记），计划 Step 1 里「阶段 5 列出的待确认项与『待设计负责人决定』一一对应」按补充说明裁定 5 作废。

阶段 0–3 的历史待确认项照实列出（g10 日志原文，本计划没有处理它们）：

| 阶段 | 待确认 | 代为决定、待追认 |
|---|---|---|
| 0 | `conventions.naming`（命名规范 v1） | `rules.snap`、`rules.lintExemptions` |
| 1 | `conventions.namingRevision`、`rules.figmaWriteback`、`tokens.provisional`（暂定设计变量，当前 821 个） | — |
| 2 | `conventions.modes`、`rules.deprecationFlow`、`rules.figmaCompare`、`rules.phase2Exceptions`、`tokens.yellow50Placeholder` | 19 条（`exception.*` 与 `scale.*`，名单见 `gates/g10-governance-check-p2.log`） |
| 3 | `component.candidates`、`component.derivedIconFamilies`、`component.visualNormalizations`、`rules.antdWrappers`、`rules.componentStatus`、`rules.contractV2Migration` | — |

## 8. 与 Figma/ddds 的已知偏差（待设计负责人认可）

逐条附证据位置；这些是保留的现状，不是本次要修的缺陷。

| # | 事项 | 现状 | 证据位置 |
|---|---|---|---|
| 1 | 订单详情标题栏红包 | 帧里客服图标后有 30×30 红包图形（`25708:176045`），实现没有；切图已导出 | 对照表 §6 第 1 行；T13 评审 Minor-1；`t10-figma/images/` |
| 2 | 订单详情头部背景 | 帧里状态栏与标题栏透明、透出 #F5F5F5 并带模糊；实现是 SecondaryTemplate `standard` 白色标题栏（没有「透明 + 深色图标」写法） | 对照表 §6 第 2 行；T13 评审疑虑 4 |
| 3 | 订单详情状态栏机型 | 帧是刘海 44（`25708:176037`），实现按 Q1 统一为灵动岛 59 | 对照表 §6 第 3 行；`rules.statusBarModel` |
| 4 | `rules.orderPagesStatesSource` 的 detail 把红包算在 Q7 下 | 说明错放（红包是「可见元素未还原」，不是 Q7 管的「状态与去向」）；治理项已入账，按补充说明不改，记录在案 | T13 评审 Minor-1；T14 报告「六」；`governance/decisions/phase-5.json` |
| 5 | 对照表保留的 19 条偏差 | SoulRecipe 封面字族（ddds 的 `zihunbudingti` 两边都没有字体文件）、分类侧栏底色 #FAFAFA 复用 #F5F5F5（ΔE2000 1.02）、购物车满减条版式与送达时效位置、若干 ΔE < 2 或 ≤ 2px 的小偏差、Figma 换算类（模糊半径、渐变起点、母版尺寸）等；按主会话裁定不处理 | 对照表（`docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md`）结论列以「偏差：」开头的 19 行；`t16-final/verify-table.txt` |
| 6 | 购物车勾选框热区与商品图重叠 2px（G8） | 勾选框 44 热区向右探出 10px，与商品图只隔 `space.8`，改版前就重叠；整修 A 给勾选框加 `z-sticky` 保持原归属，探针量不到 | 整修 A 报告「疑虑」第 1 条、评审 Minor-3；`packages/blocks/src/cart-item-group/index.tsx:86-88` |
| 7 | ui Button secondary 在 2 倍屏上比 ddds 窄 1px | ddds `按钮.tsx:44` 是占盒宽的 `border-[0.5px]`，整修 A 改为不占宽的 inset box-shadow（为了热区不落空）；差值 ≤ 2px | 整修 A 评审 Minor-4；`packages/ui/src/button/rules.md`「决策：secondary 的 0.5px 描边用内侧阴影画」 |
| 8 | 购物车结算按钮禁用态 | ddds 结算按钮没有禁用态；现为红色渐变置灰（沿用 ui Button 的 `opacity-disabled`），是执行方推断，无出处 | 整修 A 报告「疑虑」；评审疑虑四 |
| 9 | 分类页排序项选中态 | ddds 排序项没有选中态；保留「选中项换品牌色」（T16 另加 `aria-pressed`），无出处 | 同上；`category-view/rules.md`「交互事件」 |
| 10 | T10 取不到的远程库组件 | 23 个组件 key（25 个节点存根）在库文件里查不到（404），原始响应已存证；涉及的变体按 Q7 C 不做 | `t10-figma/remote/remote-unresolved.json`、`t10-figma/README.md`（`fix1/pull-8-resolve-remote.log`） |
| 11 | 订单详情「加购物车」改为 `navigate cart`（T16） | 原绑定 `increment cartCount` + toast「已加入购物车」在页面上看不到任何变化（帧里没有显示购物车计数的位置），逐页点击判为「只弹 toast」；改为与「再来一单」一样的跳转提示。若要停留在本页加购并显示计数，需要给出显示位置。治理项 `rules.orderPagesStatesSource` 的 detail 已按此改写并重新入账（整体评审 I-2，`ab966bf`） | `001e4c4`；`ab966bf`；`order-detail-page.test.tsx`「『加购物车』→ navigate cart…」；`order-item/rules.md` |
| 12 | 提单页商品条改为可横向滑动（T16） | 原来商品条裁切、「共 N 件」盖在右端，第 6 件以后点不到且 Tab 能聚焦到；现在可滑动、滑到底最后一件停在「共 N 件」左侧，初始画面不变。Figma 帧是静态画面，没有画滑动；如果要的是「不能滑、只能点『共 N 件』」，被盖住的商品应改为不可聚焦 | `001e4c4`；`order-blocks.test.tsx`「商品条可横向滑动…」；`order-item-corridor/rules.md` |
| 13 | 容差内未更新的截图 | 整修 A 的 5 张（`home-icon-grid`、两张 `order-item-corridor`、`soul-recipe`、`ingredient-nutrition`）与 T16 的两处改动在比较器容差内，基准没有更新，视觉只靠计算样式断言守着 | 整修 A 报告「疑虑」第 2 条；§5 |
| 14 | 分类页三级标签只换选中态、商品列表不变 | 点「崇明好菜」等标签只有 `aria-pressed` 与颜色变化，右侧列表不按标签过滤：mock 商品没有按三级标签分的数据（分类页 mock 只有「水产海鲜」一份，标签却是蔬菜类）。点击脚本的「只换选中态判失败」只对 `role=tab` 生效，这些按钮不在其内，按整体评审 Minor-8 写在这里。若要真过滤，需要补带标签的 mock 数据 | `click-through.txt` 的 category/default 三级标签各条；`category-view/rules.md`「交互事件」 |
| 15 | 阶段 1–4 契约里另一个 Figma 文件 key 的节点未核实 | 多份阶段 1–4 契约的 `figma.file` 写 `An7YbG0EWIpL2ha3r1Wd0B`（组件库「Design System - Mobile」），其中 25 个节点（如 SoulRecipe `25708:143149`、Faq `25708:143133`）不在 T10 的取数结果里，属于哪个文件没有核实；对照表不引用这些节点，契约也没改 | 对照表表头「另一个 Figma 文件 key」一条（`ddds-comparison-table.md` 第 15 行）；T14 报告 |

文档站跟进轮的认可项（新原始色 `neutral.600` 等）不在本记录，另见文档站分支的验收记录。

## 9. 逐页点击记录摘要

完整记录 `t16-final/click-through.txt`（干净检出 `388aee8` 的 `dist-html/`，`scripts/click-through.mjs`），每页每个状态一张截图在 `t16-final/shots/`。首次终验（`593ad0d`）的记录在 `click-through-593ad0d.txt`。

**做法**：390×844（`layout.screen`）、`http(s)` 请求一律拦截并计数（断网）；状态取查看器下拉里的全部状态（`#state=<名>`）；候选元素是手机框里的 `button`、`[role=button|checkbox|tab|switch|radio|link|menuitem|option]`、`a[href]`、表单控件、`tabindex≥0` 的元素，**外加计算样式为 `cursor: pointer` 的「看起来可点」元素**；每个元素点击前重新加载页面，先滚到可视区再记快照，真实鼠标点击（被挡住只能 force 点到也判失败），点击后比较各楼层文字、`aria-checked/selected/pressed/expanded/current`、表单值、滚动位置、DOM、浮层与 toast；点开浮层的，再把浮层里新出现的元素逐个点一遍。

**判失败**：只弹 toast 没有别的变化；可聚焦或看起来可点却没有任何变化；**Tab（`role=tab`）只换了选中态、页面内容不变、也没有跳转提示**（整体评审 I-1 后新加；首次终验时这类记录被归为「状态变化」，一级页 TabBar 因此漏过）。**不算失败、单列归类的四种**（规则写死在脚本头注释里）：单选组里已选中的那一项再点一次保持不变；状态自带的模态浮层打开时，浮层外的元素点到浮层面板或遮罩（这些元素在没有浮层的状态里都逐个点过；这一支对任何结果都不判失败，注释写明了前提）；禁用的元素；点之前与之后楼层都处在自己标出的空态（`data-part="empty-state"`）时切 Tab——分类页「筛选结果为空」状态下切一级/二级分类，内容本来就空、如实保持为空。

**结果**：7 页、15 个状态，点击 380 个元素、另有浮层里的 56 个，**失败 0**；外部请求 0、坏图 0、页面错误 0；键盘 Tab 一圈在手机框里获得焦点 311 次，全部有可见焦点环。

| 页面 | 状态数 | 点击的元素 | 浮层里的元素 | 状态变化 | 跳转提示 | 打开/关闭浮层 | 已选中项 | 禁用 | 被模态浮层遮住 | 空态内切换 | Tab 焦点 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| cart | 3 | 37 | 0 | 11 | 20 | 0 / 0 | 3 | 3 | 0 | 0 | 23 |
| category | 2 | 79 | 2 | 33 | 15 | 2 / 2 | 9 | 0 | 0 | 20 | 53 |
| checkout | 1 | 16 | 2 | 3 | 11 | 2 / 2 | 0 | 0 | 0 | 0 | 16 |
| home | 1 | 46 | 0 | 6 | 39 | 0 / 0 | 1 | 0 | 0 | 0 | 42 |
| order-detail | 2 | 34 | 4 | 2 | 28 | 4 / 4 | 0 | 0 | 0 | 0 | 34 |
| product-detail | 4 | 110 | 42 | 17 | 103 | 3 / 4 | 0 | 1 | 24 | 0 | 93 |
| profile | 2 | 58 | 6 | 0 | 50 | 6 / 6 | 2 | 0 | 0 | 0 | 50 |

（各列按每条记录的首个归类计数：「跳转提示 + 状态变化」计在「跳转提示」，「打开浮层 + 状态变化」计在「打开浮层」。四个一级页的 TabBar 现在都是「跳转提示 + 状态变化」，如 `cart/default#13`「分类」→ 选中态切换 + toast「将跳转到 category」。）

代表性的状态变化（原文见 `click-through.txt`）：购物车点「减少…数量」→ 数量 2→1、合计 ¥37.70→¥28.80、去结算(3)→(2)、TabBar 角标 3→2；勾选/全选 → `aria-checked` 与合计同步变化；分类页二级分类、三级标签、排序 → 选中态与列表变化；首页「加入购物车」→ TabBar 角标 3→4；商详「加入购物车」→ 购物车角标 2→3；商详「收藏」→ `aria-pressed` 切换（整体评审 I-3）；提单页绿卡勾选与余额开关 → `aria-checked` 切换；订单详情通知条关闭 → 通知条消失。所有跨页去向都是「将跳转到 <页>」的跳转提示（D4），有页面的写页面 id；8 个占位浮层都能打开并关闭（D-6）。

**历次发现并修好的问题**：
- 第一轮（修复前，`click-through-run1-before-fixes.txt`，50 条失败）→ `001e4c4`：
  1. 未绑定的控件仍有手形光标，看起来可点——购物车「去凑单」、提单页「站点自提」、订单详情「超时补偿 / 更多 / 分享 / 催单 / 修改订单信息 / 鱼塘 / 广告 / 还有1种商品」：OptionalPressable 不可交互时去掉 `cursor-pointer`；
  2. 订单详情两个状态各 6 个「加购物车」只弹「已加入购物车」、页面上没有任何变化：改为 `navigate cart`（§8 第 11 条）；
  3. 购物车空态「全选」点了没反应：改为不可交互（`aria-disabled`）；
  4. 提单页商品条第 8 件永远被「共 N 件」挡住：商品条可横向滑动（§8 第 12 条）；
  5. 分类页三级标签、排序项的选中态只靠颜色：加 `aria-pressed`。
  其余是脚本判定问题：已选中的 Tab/分类再点一次不变（15 条），商详「看优惠」状态下点浮层背后的元素（4 条）。
- 整体评审（`process/final-review.md`）指出首次终验漏过的：四个一级页 TabBar 只切选中态（I-1）、商详「收藏」只换图标（I-3）→ `ab966bf`；脚本加「Tab 只换选中态判失败」。
- 新判定在 `5c67b69` 上第一次跑出 20 条（`click-through-5c67b69-before-empty-state.txt`），全是「筛选结果为空」状态下切分类 → `388aee8` 加空态标记与「空态内切换」归类。

## 10. 未完成项与代价

**没有阻塞项。** T15（C1 完成标准后半段）已完成：模型 `deepseek-flash`（经 `/models` 查询、进程环境传入，密钥未打印、未入档），3 条非关键词描述都在第 1 轮生成成功，`check:pages` 覆盖 10 页通过（`t15-llm/`）。

不阻塞、留待后续的事项（代价写在每条后面）：

1. 整修 B 评审（`EVI/t16-final/process/task-T15bB-review.md`）的 Minor 1–5 与疑虑 4 已在整体评审修复波做完（离线兜底两条断言、文档站声明挪动前后逐字节相同 `review-fixes/t15bB-minor2-docs-notices-hash.log`、目录页与 README 提声明文件、脚本挪到 `tools/`、README 错误表补空数组）；**疑虑 2、3 仍留待后续**：警告级 `W_VAR_UNREAD`（写了没人读的页面变量，例如 AI 生成页里积分 +20 不改显示余额）与 `W_NAVIGATE_UNKNOWN`（跳到不存在的页名）没有做。代价：AI 生成的页面仍可能出现「写了变量却没有显示」这类不那么明显的假交互，`E_TOAST_ONLY` 抓不到。
2. 点击脚本里「被模态浮层遮住」一支对任何结果都不判失败（脚本注释写明了前提：这些元素在没有浮层的状态里都点过）；复用脚本时如果某个元素只在带模态浮层的状态里出现，它得不到检验。
3. 首页导出 2212 KB，离 2253 KB 预算只剩 41 KB；再加图片就会超（T8、T9 已记录，路线图第 14 条已点名）。
4. 阶段 0–3 的历史待确认项（§7）等设计负责人处理；阶段 0 的真实普查仍待 Figma 令牌（本计划只用令牌做了 T10 的节点取数）。
5. 由主会话处理、不在本计划里的：STATUS 应用提案、合并 main 与推送、删除两个剩余的并行分支、文档站视觉跟进。
6. 早期任务评审记下的 Minor（各任务评审文件「minor (deferred)」）：T1 证据 README 引言、反证测试读实时阶段 1 文件；T2 视口守卫对「首参是含括号表达式」的写法比原规则松；这些不影响门禁结论。

### T16 对断言的增删改

| 文件 | 变化 | 原因 |
|---|---|---|
| `packages/blocks/test/browser/ddds-restore.test.tsx` | 新增 1 条「选中行淡阴影…（:382…）」 | 整修 A 遗留，先 RED |
| `packages/ui/test/components.test.tsx` | 新增 1 条「onPress 缺席时去掉 cursor-pointer…」 | 逐页点击发现，先 RED |
| `packages/blocks/test/browser/interactions.test.tsx` | 新增 1 条「三级标签与排序项的选中态报给读屏…」 | 同上 |
| `packages/page/test/browser/cart-page.test.tsx` | 新增 1 条「『购物车空态』下…『全选』不可交互…」 | 同上 |
| `packages/blocks/test/browser/order-blocks.test.tsx` | 新增 1 条「商品条可横向滑动…每件商品都能在某个滚动位置被点到…」 | 同上 |
| `packages/page/test/browser/order-detail-page.test.tsx` | 改写 1 条：删去原用例「『加购物车』是真实状态变化…」的 8 条断言（绑定是 increment+toast、increment 的变量是 cartCount、页面声明 cartCount、初值 0、点击前角标不显示、点一次角标 1、弹「已加入购物车」、点两次角标 2），新增 4 条（绑定恰好是 `navigate cart`、页面不再声明 cartCount、点击后提示「将跳转到 cart」、不再弹「已加入购物车」）；顺带删去不再使用的 `pageConfigSchema`、`renderPageConfig` 导入 | 绑定随逐页点击结果改为跳转提示（§8 第 11 条）；原断言描述的行为已不存在，不是放宽 |

| 整体评审修复波：`packages/blocks/test/browser/template-events.test.tsx` | 改写 2 条：`toHaveBeenCalledWith({ key: 'category' })` 改为 `{ key: 'category', page: 'category' }`（载荷多了 `page`，两条用例名同步）；新增 2 条（每个 Tab 的 page 映射、点当前 Tab 不发事件） | I-1 |
| 整体评审修复波：`packages/blocks/test/block-context-types.test.ts` | 改写 1 处类型断言：tabChange 的载荷类型由 `{ key: string }` 改为 `{ key: string; page: string }`，调用处补 `page` | I-1 |
| 整体评审修复波：`packages/page/test/browser/tab-change.test.tsx` | 两条既有用例各加 1 条断言（提示「将跳转到 category」）；新增 1 条（四个一级页的绑定与「我的」页跳首页） | I-1 |
| 整体评审修复波：`packages/page/test/actions.test.ts`、`validate.test.ts` | 各新增 2 条（navigate 取事件载荷 / 取不到报错；校验通过 / E_EVENT_FIELD） | I-1 |
| 整体评审修复波：`tools/governance/test/seeds-phase5.test.ts` | 新增 1 条：detail 不再把「加购物车」→ increment 写成现行绑定、写明 navigate cart。第一版断言写成「detail 不含 cartCount」，改写后的 detail 要交代「原来 increment cartCount」这段历史，自己的断言因此失败；收窄为不含「『加购物车』→ increment」，并在旧种子上复核仍失败（`review-fixes/red-i2-governance-detail.log` 末段）。这是收窄本轮新写、尚未提交的断言，记在这里 | I-2 |
| 整体评审修复波：`packages/biz/test/components.test.tsx`、`packages/page/test/browser/product-detail-coupons.test.tsx` | 各新增 1 条（收藏 aria-pressed） | I-3 |
| 整体评审修复波：`packages/blocks/test/browser/event-payloads.test.tsx` | `COVERED_BLOCKS` 加 4 个楼层，新增 8 个点击→载荷用例（守卫按楼层与事件自动再生成 20 条） | Minor-5 |
| 整体评审修复波：`packages/blocks/test/browser/interactions.test.tsx` | 新增 1 条：空态容器带 `data-part="empty-state"`、有商品时没有 | 点击脚本「空态内切换」的依据 |
| 整体评审修复波：`packages/page/test/ai-toast-only.test.ts`、`apps/export/test/render-index-html.test.ts`、`apps/export/test/notices-source.test.ts`（新文件）、`tools/token-lint/test/secret-hygiene.test.ts` | 新增 2、1、3、1 条 | Minor-10、Minor-9、整修 B Minor-3、Minor-14 |

没有放宽任何断言，没有改任何超时。

### 记录与日志一致性

`node docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/check-record.mjs` 逐项比对本记录 §2 与 `t16-final/gates/*.log`（退出码 22 行、g3 各包与合计、七页体积、各阶段治理摘要、覆盖率原文、提交号），输出存 `t16-final/check-record.txt`：比对 51 个表格行，**全部一致，exit 0**。反证 `t16-final/check-record-counterproof.log`：分别改坏某包用例数、一页体积、一个阶段的追认条数、覆盖率、一条门禁的 exit、g3 合计、提交号，7 处都以 1 退出并指出差异（第一版只查覆盖率原文「出现过」，改坏两处之一时漏报，已改为每一处都比对）。
