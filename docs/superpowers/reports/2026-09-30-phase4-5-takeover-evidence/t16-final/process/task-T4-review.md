# 接手 T4 评审：守卫补强与行为测试基建

- 评审对象：`b815b30..72e9f10`（主提交 `eb98340`，证据提交 `72e9f10`），分支 `fix/phase45-takeover`
- 需求依据：计划 `docs/superpowers/plans/2026-09-30-phase4-5-takeover.md` 第 1–166 行与 `### Task 4`（第 602–755 行）；主会话补充说明 `task-T4-notes.md` 第二节 1–9 条与附第 10 条（与计划冲突时以补充说明为准）
- 评审日期：2026-10-08

## 0. 方法

- diff（`review-T4.diff`，168 个文件）分三遍读：① 代码与测试（`packages/*/src`、`packages/*/test`、`apps/docs`）；② 治理 JSON 与种子、17 份 rules.md、CONVENTIONS、交接 §5.7、STATUS；③ 证据（`t04-guards/` 下 tdd、counterproof、cli、baselines、gates、audit）。
- 全程只读：没有改动工作树、索引、HEAD 或分支；临时文件只放在会话 scratchpad，用完删除。没有重跑任何测试——读代码时冒出的疑点都能由已有日志或静态核对回答（下表）。
- 只在能说出具体风险时才看 diff 以外的代码，每个风险一次核对：

| # | 风险 | 查了什么 | 结论 |
|---|---|---|---|
| 1 | 三处接口改动留下旧调用点 | `git grep` `cartBadge`、`onAdd\|onCart\|onFavorite\|onAssistant`（整词）、数字形式的 `badge`，范围含 content、mocks、示例、apps/docs、apps/export、`packages/page/src/ai` | 只剩注释与历史 spec（`docs/superpowers/specs/2026-09-29-phase5-pages-ai-design.md:45`，阶段 5 设计稿，不是现行文档）；AI 生成的楼层样例取自契约（`packages/page/src/ai/generator.ts:309`–`:317` 的 `sampleProps`），自动跟随 |
| 2 | 文档站改断言后「联合类型」覆盖丢失 | `apps/docs/src/pages/components/props-format.ts:35` | 参数表与 Markdown 共用 `prop.type.join(' \| ')`，`component-markdown.test.ts` 的夹具仍覆盖 type 数组拼法 |
| 3 | `toastOnlyBindings` 漏扫页面状态 | `packages/page/src/schema.ts:118`–`:121` | `states[].patch` 只覆盖 props，`on` 只出现在骨架、插槽、浮层；扫描完整。用同一规则复算各页条数：cart 8、category 5、checkout 7、home 0、order-detail 6、product-detail 3、profile 3，与测试头注释一致 |
| 4 | §5.5 守卫收窄掉的 20 个按钮里有真卡片 | 逐条比对 `tdd/diag-card-literal-blocks.txt`（149）与 `tdd/1-red-blocks.log` 卡片守卫失败项（129） | 差额 20 个：HomeBanner 整图横幅 1、CategoryView 二级分类（role=tab）6、CartItemGroup 勾选（role=radio）3 与商品图（只有图片）3、CartSettleBar 全选（role=radio）2、ProfileHeader 设置（只有图标）3、OrderItemCorridor 商品图 2；没有真正的卡片，反向差额为 0 |
| 5 | 撤掉 Faq 的 `w-full` 后无人拦截 | `packages/blocks/test/browser/blocks.test.tsx:267` | 既有短文案用例（回答为「短」）量卡片宽度，会拦住 |
| 6 | 「组件状态」(d) 引用的行号不准 | 逐条打印 17 份 rules.md 引用的行（`event-payloads.test.tsx:57`…`:147`、`:200`、`:210`，`blocks.test.tsx:914`/`:920`/`:928`，`browser/blocks.test.tsx:494`，`template-events.test.tsx:23`/`:31`/`:42`，`tab-change.test.tsx:12`/`:25`，biz `components.test.tsx:14`…`:193`，各契约与实现行），另抽查 T3 留下的 `:103`、`:110`、`:160`、`:439`、`:460`、`:95`、`:247` | 全部准确；T3 的引用没有漂移 |
| 7 | 截图基准的变化与说明不符 | 用 `git show` 取 `profile-header-default`、`coupon-card-regular-use` 的新旧两版逐张看 | 手机号与「限指定商品可用」由居中改为靠左，尺寸 390×121、390×111 不变，与 `baselines.md` 一致；`0-before-update-*.log` 失败的恰好是这 10 张 |
| 8 | ddds 出处不实（Review Focus 第 2 条） | 只读 `~/App/ddds`：`src/dev/pages/我的.tsx:219`–`:222`、`src/components/优惠券卡片/优惠券卡片.tsx:84`–`:89`、`src/components/今日疯抢/今日疯抢.tsx:53`、`:65` | 都与描述一致（账号行是左起 flex 行；使用范围是块级 `div role="button"`；去翻牌容器 alignItems center、宽 51） |
| 9 | 交接 §5.7 新句子的技术说法 | `tools/governance/src/digest.ts` | `computeItemDigest` 确实把 `values` 拼进摘要输入 |
| 10 | g03 日志里的告警与报错 | 与 T1 终验、T2、T3 的 g03 日志比条数 | 同样各 1 条 `[Icon] 未找到图标 name="Cart"`、1 条 `[Unhandled error] TypeError`、4 行页面错误汇总，不是本任务引入（见 §3 观察） |
| 11 | `z-sticky` 抬按钮会让层级外溢 | `packages/biz/src/product-card/ProductCard.tsx:745`、`packages/blocks/src/templates/primary/index.tsx:11`–`:17`、`:60`、`packages/tokens/src/semantic/z.json` | ProductCard 根节点有 `isolate`，CartItemGroup 没有 → M-3 |
| 12 | 改动的组件是否都是 draft（G7） | 本任务改过的每个组件目录的契约 `status` | 只有 ui 的 CartButton、QuantityControl、LocationBar 是 `stable` → M-2 |
| 13 | 报告说没进 `COVERED_BLOCKS` 的 6 个楼层「已有点击用例」 | 两个楼层的契约事件，`packages/blocks/test/browser/` 全部文件 | ReviewArea、IngredientNutrition 没有任何真实点击用例 → I-1 |

## 1. Spec Compliance

结论：**❌**——除 I-1 外全部符合。

### 计划 Task 4

| 要求 | 结果 | 依据 |
|---|---|---|
| Step 1.1 无处理器守卫逐变体，标题含变体名，判定不变 | ✅ | `packages/blocks/test/blocks.test.tsx:851`、循环 `:869`、防空转 `:863`；判定代码只是缩进进循环。反证 ②：让「更多」无条件拿回调，pending-sort、in-transit 失败、pending-pay 通过——正是旧守卫的盲区 |
| Step 1.2 触控探针逐变体；`INTERACTIVE_SELECTOR` 含 `[role="checkbox"]`；OrderActionBar 原因改写 | ✅ | `touch-targets.test.tsx:247`、`:253`、`:30`；原因与裁定第 1 条逐字一致（前半句照计划原文，结尾改为「按设计负责人授权暂保留，由接手 T11 按 Figma 重做后重新评估」） |
| Step 1.3 biz 契约推导守卫 | ✅ | `packages/biz/test/no-callback-guard.test.tsx`：照计划代码；没有变体时取 states（`:17`）；另有防空转用例。反证 ③（MindBelt）失败 |
| Step 1.4 `event-payloads.test.tsx` | ✅（见 I-1） | `PayloadCase` 形状与计划一致；`COVERED_BLOCKS` 导出（`:28`–`:45`），`CASES` 不导出；计划的 14 个楼层 + BottomActionBar，43 条用例；完整性（`:179`，含「用例事件在契约里、有无载荷一致」）、点击（`:200`）、键盘（`:210`）；断言恰好一次、载荷过契约 schema |
| Step 1.5 `template-events.test.tsx` | ✅ | `:23` 点击恰好一次 `{ key: 'category' }`，`:31` 键盘，`:42` 不绑定不抛错 |
| Step 1.6 `real-page.tsx` 与 `tab-change.test.tsx` | ✅ | 放在 `packages/page/test/browser/`；`renderRealPage(pageId, state?)`（`:51`）的 glob 写法、注册表、`page.viewport(DEVICE…)` 照 Interfaces；PageView 报出任何 issue 即抛错。购物车页、首页各一条（`:12`、`:25`）。依赖方向 blocks ← page 未破坏（`packages/blocks` 不引用 `@ddmc-ds/page`，page 本来就依赖 blocks） |
| Step 1.7 `no-toast-only.test.ts` | ✅ | `NOT_YET_FIXED`（`:17`）与计划一致；名单内必须仍有违规（`:58`），名单外必须为空；骨架、插槽、浮层骨架、浮层插槽都扫；规则夹具（`:68`）；计数复算一致 |
| Step 1.8 M7 | ✅ | `ComponentTokens.tsx` 只加 `export`；`tokens-categories.test.tsx:141`（home-hero-info 显示「待迁移」）、`:152`（组件级「待迁移（阶段 6）」/「待迁移」）；注释写明三个提交带 `plannedComponent` 的变量都是 0 个（脚本日志 `tdd/m7-planned-component-count.log`） |
| Step 2 RED | ✅ | `tdd/1-red-*.log`：触控 4 条（含计划预期的 OrderActionBar 两变体）、卡片守卫 42+27 个变体、docs 导入失败、种子镜像 2 条、角标形状 4 条；AddToCartBar 改名是事后在副本里补的 RED（疑虑 4） |
| Step 3 修 | ✅ | `order-action-bar/index.tsx:71` 改 `hit-area-min`；其余按 G8 修；只有一处登记例外 |
| Step 4 P1 + P6 | ✅ | 干净检出 `eb98340`：g0–g9 exit 0，187 个测试文件 / 6160 个用例、失败 0，g10 阶段 4、5 无待确认项、无漂移提示，覆盖率 99.5%（1810/1819），g12 为空；提交标题与计划一致，中文、无署名行 |

### 补充说明第二节与附第 10 条

| 条 | 结果 | 依据 |
|---|---|---|
| 1 OrderActionBar 原因 | ✅ | 见上 |
| 2 触控例外入账 | ✅ | `seeds-phase5.ts` 镜像（`seeds-phase5.test.ts` 通过）→ `seed --phase 5`（`c12ff7e76581` → `864b100fc410`，回到待确认）→ `resolve … --status accepted --by "Claude Code（设计负责人授权）"`，note 逐条写改原因、新增、无删除及原因，并写明 12 个非订单楼层仍按 Q3、订单楼层由 T11 重评 → `check --phase 5` 干净（`cli/04`–`08`）；`decisions/phase-5.json` 只追加一条，`pending/phase-5.json` 往返后无变化 |
| 3 新暴露的触控问题先修实现 | ✅ | 「更多」改 `hit-area-min`；「清空失效商品」加 `z-sticky`（层级问题见 M-3）；只有 CheckoutAddressDelivery 扩不出不重叠的 44 才登记例外（作用域问题见 M-4）。探针判定、断言、超时都没有放宽 |
| 4 `rules.phase2Exceptions` 种子文本 | ✅ | `seeds-phase2.ts` 改写那半句；`seed --phase 2` 后 `pending/phase-2.json` 只有该 summary 变化，仍是 5 条待确认之一（`cli/02`、`03`）；`repo-drift.test.ts` 通过 |
| 5 三处契约接口 | ✅（M-5） | AddToCartBar 四个回调改名并同步契约、组件、示例、node/浏览器/类型测试、BottomActionBar 透传；ProfileOrderBelt `items[].badge` 与 PrimaryTemplate `badge` 改为 `badgeDataSchema`，四个一级页 page.json 与 `content/mocks/profile.json` 同步；导出、manifest、check:pages 通过；调用点无遗留（聚焦核对 1）。(a) 段没写提交号 |
| 6 §5.5 守卫、反证、审计 | ✅（疑虑 1、3，M-1） | `packages/{blocks,biz}/test/browser/card-buttons.test.tsx`；判据收窄有诊断数字（核对属实）；反证 ① 守卫失败 2 条；审计在报告 §4 与 `audit/*.tsv` |
| 7 组件状态 (d) 同步 | ✅ | 列出的 17 个组件全部改写，行号逐条核对准确；状态守卫通过（structure 1260） |
| 8 键盘触发 | ✅ | 每条 CASE 先断言目标真能获得焦点再按 Enter（checkbox 按空格）；template-events 有键盘用例；(d) 如实改写 |
| 9 OrderTimeline | ✅ | 在名单内，2 条用例，rules.md 写明 T13 删楼层时一并删 |
| 10 交接 §5.7 补句 | ✅ | `docs/handoff/2026-09-28-antigravity-handoff.md:259`；说法已对照 `digest.ts` |

### Global Constraints

- G4 零写死：✅ `pnpm lint:tokens` 494 个文件通过；src 里只新增工具类与一个 `textAlign: 'left'` 关键字。
- G6 治理 JSON 只经 CLI、决定只追加：✅。
- G9 视口取 `layout.screen`：✅ 新浏览器测试都用 `DEVICE`（`device-viewport.test.ts` 通过）。
- 不放宽探针/断言/超时：✅。
- G13：✅ 中文提交、无署名、未改写历史。
- 依赖方向 tokens ← ui ← biz ← blocks ← page ← apps：✅。
- G15 文档站改动范围：✅ `component-page.test.tsx` 的两处断言属于「楼层改动导致的断言调整」，写明了原因，覆盖未丢（聚焦核对 2）。
- G7「本计划改过的组件一律 draft」：❗ 3 个 stable ui 组件被改而未处理，实现方也没提（M-2）。
- G1：❗ 在 main 检出跑过一次 `git status`（M-8，已自报）。
- G14：按补充说明「三、工作方式」追加 STATUS 进展记录（疑虑 9）。

### 超出计划文件清单的改动

ui 四个组件加对齐 class（疑虑 2、M-2）、CONVENTIONS §2/§7 各补一段说明、种子条目加 `origin` 字段、`FIXED_WIDTH_BUTTONS`——都有理由且写明出处，可以接受。

### ⚠️ 无法核实

- 「10 张基准都逐张打开看过」：我只抽查了 2 张（结果一致），其余 8 张未看。
- AddToCartBar「先改实现、后补 RED」的原始顺序只有自述；事后补的 RED 本身有效。
- 证据提交 `72e9f10` 之前是否按 G13 跑过 g12：日志里没有；当前工作树 `git status` 为空。
- 「浏览器测试没有超时、没有重跑」只有自述。

## 2. Strengths

- 每道「遍历全部变体」的守卫都带防空转用例（没有变体就失败），并在干净检出副本里用变异做了反证，变异 diff 与日志都归档；反证 ② 正好演示了只看第一个变体会漏掉什么。
- `event-payloads` 比计划更严：恰好一次、载荷过契约 schema、用例与契约声明一致（写错事件名或漏写载荷会报）、键盘前先断言焦点；无载荷事件按 `emit(event)` 精确比较，能抓住把 DOM 事件对象误当载荷传出去的回归。
- `renderRealPage` 遇到 PageView 的任何 issue 直接抛错，真实页面测试不会在半坏的页面上通过；`no-toast-only` 的名单是双向的（修好了忘删名单也会失败），规则本身有夹具。
- 治理入账完全照裁定第 2 条：先改种子、seed 回到待确认、按授权 resolve、note 逐条写变化、check 干净；种子用 `origin` 推导标题与计数，不手写会过时的数字。
- §5.5 判据的收窄有诊断数字支撑（149 对 129），逐条核对属实；`FIXED_WIDTH_BUTTONS` 与 `baselines.md` 引用的 ddds 出处也都属实。
- 新用例统一放在已有测试文件末尾，T3 各段引用的行号一条没坏；17 份 (d) 的新行号全部准确。
- 截图只更新 10 张：更新前全量运行恰好只挂这 10 张，`-t` 限定更新，每张写了原因与依据。
- 偏离与失误主动披露（顺序偏离、提交说明里的数字、在 main 检出跑的 `git status`），并在 `72e9f10` 与证据 README 里更正。

## 3. Issues

### Critical

无。

### Important

**I-1 `COVERED_BLOCKS` 漏掉本任务改过的楼层；申请豁免的理由对其中两个楼层不成立**

- 位置：`packages/blocks/test/browser/event-payloads.test.tsx:28`–`:45`；计划第 633 行「改动或新建楼层的任务必须把楼层加进 `COVERED_BLOCKS` 并给它的每个事件至少一条用例」；实现方报告 `task-T4-report.md:159`。
- 是什么：T4 改了 ProductGallery、ProductSummary、PromoBar、ServiceBar、ReviewArea、IngredientNutrition 六个楼层的交互元素（加对齐 class，IngredientNutrition 加内联 `textAlign`），但没有加进 `COVERED_BLOCKS`。报告以「它们已有点击用例（`blocks.test.tsx` 浏览器）」为由请主会话裁定。核对结果：ReviewArea 的 `headerPress`、`tagPress`、`reviewPress`、`like`（`review-area.contract.ts:58`–`:61`）和 IngredientNutrition 的 `specChange`、`cleanBadgePress`、`infoPress`、`ingredientPress`（`ingredient-nutrition.contract.ts:64`–`:67`）在 `packages/blocks/test/browser/` 下没有任何真实点击用例，只有 `packages/blocks/test/blocks.test.tsx:133`–`:173` 的载荷 schema 断言；两份 rules.md 的「转为 stable 的条件」也写着要补交互测试。另外四个楼层确有点击用例，但没有键盘用例。
- 为什么重要：规则写的是「必须」，实现方自己也承认照字面算改动；请求豁免的事实前提有一半不成立，主会话会在错误前提上裁定；这两个楼层的 8 个事件正是 I6 所说的「点击 → 事件载荷」缺口。另外，IngredientNutrition 的 `infoPress` 目标（`packages/blocks/src/ingredient-nutrition/index.tsx:343`–`:346`，只有图标的 `span role="button"`）没有可访问名称，`PayloadCase` 按 role + name 定位，补用例前必须先修这个缺陷（即疑虑 7）。
- 怎么修：把六个楼层（至少 ReviewArea、IngredientNutrition）加进 `COVERED_BLOCKS`，每个事件一条 CASE（点击、键盘两组会自动执行）；给 `infoPress` 目标补无障碍名称并写明依据；同步这些楼层 rules.md「组件状态」里关于测试的那一条；更正报告第 159 行。若主会话裁定 T4 自身不受这条约束（Interfaces 小标题是「后续任务要维护」），本条可降为 Minor，但报告里的事实错误仍须更正。

### Minor

**M-1 卡片守卫的「铺满」一臂取决于示例内容，没有反证证明它能失败**

- 位置：`packages/blocks/test/browser/card-buttons.test.tsx:64`–`:75`、`packages/biz/test/browser/card-buttons.test.tsx:52`–`:62`；证据 README 反证 ①。
- 是什么：(ii) 只用变体自带的内容量宽度。Faq 默认回答很长，`<button>` 不加 `w-full` 也会占满，所以反证 ① 只证明了「对齐」一臂；「铺满」一臂在任何反证里都没有被证明能失败。裁定第 6 条「撤掉 `text-left`/`w-full`，守卫必须失败」字面上满足（守卫因对齐失败），Faq 的铺满回归由既有的 `browser/blocks.test.tsx:267` 短文案用例拦住（已核对）。
- 为什么：之后的人会以为这道守卫也守住了 Faq 的铺满；长内容卡片的收缩永远量不出来。
- 怎么修：补一条宽度反证（例如去掉 CategoryHeader 搜索条的 `w-full` 或 AddToCartBar 主按钮的 `fullWidth`，守卫必须报「按内容收缩」），并在守卫头注释里写明长内容卡片的铺满由哪条短文案用例守；可选：量宽度前把卡片文字临时换成短文字，让这一臂与内容无关。

**M-2 G7：三个 stable ui 组件被改，没有降为 draft，也没有请求裁定**

- 位置：`packages/ui/src/cart-button/CartButton.tsx:112`、`packages/ui/src/quantity-control/QuantityControl.tsx:76`、`:89`、`packages/ui/src/location-bar/LocationBar.tsx:68`、`:105`；计划第 48 行 G7「新建和本计划改过的组件、楼层一律 `status: 'draft'`」。
- 是什么：这三个组件的契约是 `stable`，T4 给它们加了 `text-center`/`text-left`，状态没动，报告也没提这条约束。
- 为什么：字面上违反 G7。改动本身不改变渲染（计算值不变，ui 1639 条用例、175 张截图全过），把三个 stable 组件降级代价不成比例，但需要主会话明确认定。
- 怎么修：请主会话裁定，并在报告或证据里记一笔（建议认定为「不改变渲染与 API 的显式声明，不触发 G7」）。

**M-3 「清空失效商品」的 `z-sticky` 没有像 ProductCard 那样用 `isolate` 圈住**

- 位置：`packages/blocks/src/cart-item-group/index.tsx:156`–`:159`（根节点 `:18` 没有 `isolate`）；对照 `packages/biz/src/product-card/ProductCard.tsx:745`、`packages/blocks/src/templates/primary/index.tsx:60`。
- 是什么：注释说「与 ProductCard 加购按钮的做法相同」，但 ProductCard 靠根节点 `isolate` 把层级关在卡片里，CartItemGroup 没有，按钮的 z-index 10 外溢到骨架的层叠上下文（PrimaryTemplate 的 ContentArea 不建层叠上下文）。沉浸式头部（`header: 'immersive'`）的状态栏也是 `z-sticky`，而且在 DOM 里更靠前——CartItemGroup 一旦用在沉浸式头部的页面（AI 生成可以这样拼），内容滚到顶部时这个按钮会画在状态栏上面。现在购物车页是 standard 头部，不会出现。
- 怎么修：在失效商品区容器或 CartItemGroup 根节点加 `isolate`，与 ProductCard 一致，并改注释。

**M-4 触控例外按楼层生效、不分变体，rules.md 里的两句保证没有被测试钉住**

- 位置：`packages/blocks/test/browser/touch-targets.test.tsx:125`–`:132`（CheckoutAddressDelivery）、`:133`–`:141`（OrderActionBar，`match: '*'`）；`packages/blocks/src/order-action-bar/rules.md:132`、`packages/blocks/src/checkout-address-delivery/rules.md` 第 4 节。
- 是什么：CheckoutAddressDelivery 的 `allowMisses: 2` 只有 empty-address 需要，却同时放宽了 default 变体的地址行（原来 0）；OrderActionBar 的 `'*'` 也覆盖新扩的「更多」。rules.md 写的「有地址时不受影响」「探针 5 个都落在自己身上」都只是实测，测试不保证。
- 怎么修：`Exception` 加可选 `variant` 字段，或单独断言 default 变体地址行、「更多」的 misses 为 0；改例外表会改种子镜像并触发重新入账，也可以留给 T11/T12 重做时一并处理，但应先把 rules.md 的说法改成「实测」并记下这件事。

**M-5 三处「组件状态」(a) 没写提交号**

- 位置：`packages/biz/src/add-to-cart-bar/rules.md:6`、`packages/blocks/src/profile-order-belt/rules.md:6`、`packages/blocks/src/templates/primary/rules.md:6`。
- 是什么：裁定第 5 条要求「(a) 改成符合并写明本任务的提交」，三处只写「接手 T4」，没有 `eb98340`（`72e9f10` 本可以补上）。
- 怎么修：补上提交号。

**M-6 卡片判据写了四份，导出的函数没人用**

- 位置：`packages/blocks/test/browser/card-buttons.test.tsx:42`–`:79`、`packages/biz/test/browser/card-buttons.test.tsx:38`–`:65`、`docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/t04-card-audit-blocks.tsx`、`t04-card-audit-biz.tsx`。
- 是什么：同一判据有两份守卫、两份审计脚本；blocks 版导出了 `checkCardButtons`，但审计脚本各自重写而没有引用它，返回值里的 `cards`（`:65`）也没有调用方。从测试文件导出函数会诱导别处引用测试模块，而引用测试文件会把它的用例再注册一遍。
- 为什么：判据以后要改（例如主会话要字面判据），四处要同步，容易各改各的。
- 怎么修：把判据放进一个非测试的共享模块，守卫与审计脚本都引用它；删掉没人用的 `cards` 与导出。

**M-7 审计发现的两个无障碍缺陷只记在 git 忽略的报告里**

- 位置：`packages/blocks/src/ingredient-nutrition/index.tsx:343`–`:346`、`packages/biz/src/module-title/ModuleTitle.tsx:54`–`:60`。
- 是什么：两个绑定事件后没有可访问名称的按钮只写在 `.superpowers` 的报告里，仓库里没有任何记录。
- 怎么修：写进两个组件 rules.md 的「组件状态」或路线图的遗留表；IngredientNutrition 那个在 I-1 里一并修。

**M-8 在 main 检出跑过一次 `git status`**

- 是什么：违反补充说明「三、工作方式」的「绝不……在 main 检出里跑任何命令」与 G1。`git status` 会刷新并可能改写 main 检出的 `.git/index`（stat 缓存），刷新时还会短暂持有 `index.lock`，可能与别的会话冲突。已自报，影响可以忽略，无需补救。
- 怎么修：记录在案；以后自查一律用 `git -C "$WT"`。

### 观察（不是本任务引入，不计入上面的条数）

g03 日志里有 `[Icon] 未找到图标：name="Cart" size=24`（文档站）、`[Unhandled error] TypeError: text.replace is not a function`、4 行页面错误汇总与「找不到设计变量清单」，与 T1 终验、T2、T3 的日志条数完全相同。TypeError 在 `t01-gates/README.md:76` 说明是测试故意喂的坏数据；文档站那条 `Cart` 图标告警在任何证据里都没有解释，建议主会话另开一项查明。

## 4. 实现方提出的 10 条疑虑

1. **§5.5 守卫判据收窄——接受。** 我逐条比对了 20 个差额：都是 tab/radio 控件或只有图片、图标的按钮，没有真正的卡片；收窄符合 §5.5「卡片」的用意。行内按钮、绝对定位不查宽度属于「普通流」措辞内的细化；`FIXED_WIDTH_BUTTONS` 唯一一条的 ddds 出处已核对。但这毕竟偏离了主会话的字面判据，需要主会话明确认可。
2. **给 ui 四个组件加对齐 class——接受。** 在组件自身声明对齐是正确的层次，计算值不变、ui 截图全过。但这同时触发了 G7 的字面问题（M-2），需要裁定。
3. **宽度检查用变体自带内容，撤掉 Faq 的 `w-full` 新守卫量不出——字面满足，实质只满足一半。** 反证 ① 里守卫确实失败了（因为对齐），Faq 的铺满回归由 `browser/blocks.test.tsx:267` 拦住（已核对），所以没有真正的漏洞；但「铺满」一臂从没被证明能失败，计 M-1。
4. **AddToCartBar 先改实现、后在副本里补 RED——接受。** 顺序偏离已披露；事后补的 RED 有效：改名前的实现加现在的测试，类型检查报 TS2322/TS2339，浏览器 8 条失败。
5. **只有对齐改动的六个楼层没进 `COVERED_BLOCKS`——不接受这个理由。** 「已有点击用例」对 ReviewArea、IngredientNutrition 不成立，见 I-1。
6. **AddToCartBar 主回调叫 `onPress`——接受。** CONVENTIONS §2 表第一行「主操作/唯一的点击目标 → `onPress`」，次要目标用 `on<Target>Press`；CouponCard 的 `onButtonPress` 在 §2 里是作为次要目标的例子列出的，不构成反例。
7. **两个无障碍缺陷没修——接受不在本任务修，** 但要入库记录（M-7）；IngredientNutrition 那个是补 I-1 用例的前提，在 I-1 里一并修。
8. **`eb98340` 提交说明写 38 条、实为 43 条——接受。** G13 禁止改写历史，`72e9f10` 的提交说明与证据 README「更正」一节已写明；我核对 CASES 是 43 条，完整性 56 个 = 15 + 40 + 1。
9. **追加了 STATUS 进展记录——接受。** 补充说明「三、工作方式」明确要求，补充说明优先于计划 G14；`STATUS:` 一行没动。
10. **在 main 检出跑过一次只读 `git status`——接受这份披露，** 计为 M-8。

## 5. Assessment

**Task quality: Needs fixes**

主体工作扎实：全变体守卫、反证、载荷表、治理入账与证据都经得起核对。必须处理的只有 I-1：本任务改过的楼层里有两个共 8 个事件没有任何真实点击用例，而申请豁免的理由与事实不符；修复量小（约 13 条 CASE 加一个无障碍名称），其余都是 Minor。
