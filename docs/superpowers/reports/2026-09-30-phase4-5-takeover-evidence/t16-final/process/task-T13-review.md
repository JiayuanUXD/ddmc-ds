# T13 评审：订单详情页按帧补齐（25708:175995）

- 评审范围：`a4b3e1b..a5bb398`（`ba8d630` 主体、`f84b24b` 组件状态补提交号、`a5bb398` 门禁证据）
- 依据：计划第 1–166 行与 `### Task 13`；`task-T13-notes.md`（补充裁定 1–5，冲突以它为准）；T10 `inventory.md`、`trees/25708-175995.txt`、`images/`
- 方法：只读，没有改仓库文件。逐段读 diff；对照帧树抽查取值；sha1 核对切图；用脚本把 RED 日志里的代码帧逐行对照 HEAD 测试文件；grep 残留引用；读干净检出 `f84b24b` 上的 P1 门禁日志。没有重跑整套测试。实验目录 scratchpad 下的 `t13rev/` 已删除。

## 一、规格符合性：✅（带 ⚠️）

| 要求 | 结论 | 依据 |
|---|---|---|
| 楼层顺序等于帧 | ✅ | `page.json` 的 slots 顺序；`order-detail-page.test.tsx:55-58` 断言 8 个楼层；与 `25708:175996` 自上而下一致（状态行 → 通知条 → 订单操作 → 小哥面板 → 预约/地址 → 鱼塘 → 广告位 → 商品信息） |
| 页面里没有 OrderTimeline / PriceEstimate / Faq | ✅ | `order-detail-page.test.tsx:60-63` |
| Q7 取 C：只保留默认（配送中）与 pendingPayment 两种状态，删掉「已送达」等 | ✅ | `page.json` 的 `states` 只有 `pendingPayment`；测试 `:101-121`；`rules.orderPagesStatesSource` 的 detail 逐条列出被删的状态 |
| 待支付时小哥面板隐藏；「催单」只在配送中出现 | ✅ | `riderVisible`；测试 `:107-121` |
| 绑定按计划与 P9 | ✅ ⚠️ | 返回 → profile；详细信息 → orderTracking；在线联系、拨打电话 → riderContact；再来一单 → cart；加购物车 → `increment cartCount` + toast；itemPress → product-detail；通知条关闭 → set。没有去向的都不绑定（测试 `:139-154`）。⚠️「去支付」没有按计划写 `setState` 到配送中，改成了 `navigate 收银台`，见第五节第 1 条 |
| Q8 取 A：OrderTimeline 整体删除 | ✅ | 见第二节 |
| Q9 取 B：防疫结构保留为可选参数，mock 不传 | ✅ | `OrderRiderPanel` 的 `safetyNote` / `checkTags`；OrderActionBar 的 `statusNote` 在 mock 里不传；`rules.epidemicContent` 的 detail 照实写了「帧里本来就隐藏」 |
| 五个新楼层按 P4 登记 | ✅ | 每个楼层都有契约、实现、示例、rules.md（第 5 行是 `## 组件状态：draft`）。`contracts.ts` / `index.ts` 已注册；`BLOCK_NAMES` 与 node-safe 名单都已更新，契约数 42 → 46；README 楼层清单已更新；5 张截图基准；`COVERED_BLOCKS` 加了 4 个（OrderInfoRows 没有事件，按规则不列入），`t13Cases` 共 7 条；`CHECKED_GROUPS` 加了 5 组 |
| NavBar `showService`、NoticeBar `white-button` 有测试 | ✅ | ui 浏览器测试 `components.test.tsx` 末尾 2 条（有回调 / 无回调两种形态、计算样式），SSR `notice-bar.test.tsx` 2 条，回调类型 1 条，基准 2 张 |
| 新楼层计算样式断言 ≥ 3 条，取自 inventory | ✅ | `order-detail-blocks.test.tsx` 共 14 条，用例名写了节点 id |
| `no-toast-only` 名单清空，删掉常量和分支 | ✅ | `no-toast-only.test.ts` 已删 `NOT_YET_FIXED` 和名单分支 |
| 金额按整数分重算 | ✅ | 590+390+290+0+590+800 = 2660，加上折叠的第 7 件 1990，商品金额 4650；4650+500+500−2000 = 3650。测试 `:92-99` |
| 治理只经 CLI，`check --phase 5` 干净 | ✅ | `decisions/phase-5.json` 只在末尾追加 3 条，同一 id 重复入账与既有的 CLI 模式一致；没有改动旧条目；`decidedBy` 是「Claude Code（设计负责人授权）」；`AUTHORIZED_IDS` 加了 2 个、改写了 1 条依据；`g10-governance-check-p5.log` 显示「阶段 5 没有待确认项」，exit=0；`pending/phase-1.json` 的 794 → 808 正好是新增的 14 个组件值 |
| 导出 ≤ 2253 KB | ✅ | `g08`：order-detail 896 KB |
| 零写死数值 | ✅ | `g04`：520 个文件 0 条。另外人工看过新代码：`left-16` / `top-0` 走的是 `--spacing-*` 设计变量；负边距用 `calc(var × -1)` |
| P1 门禁（干净检出 `f84b24b`） | ✅ | g0–g9 都是 exit 0；g3 共 211 个文件、6948 条用例，全过；g11 99.5%；g12 为空 |

## 二、OrderTimeline 删除核对（Q8 A）

在 HEAD 上，排除 `docs/superpowers/reports|plans` 这些历史证据后 grep `OrderTimeline|order-timeline|orderTimeline`。剩下的命中只有三类：
- 说明删除的注释和断言：`README.md:30`、`export.test.ts:304`、`blocks.test.tsx:45`、`event-payloads.test.tsx:9/41/122`、`node-safe-contracts.test.ts:28/61`、`order-detail-page.test.tsx:60-62`；
- 治理记录：`seeds-phase5.ts`、`decisions/phase-5.json`、`authorized-decisions.test.ts`、`seeds-phase5.test.ts`；
- 一份历史设计文档：`docs/superpowers/specs/2026-09-29-phase5-pages-ai-design.md:91`（阶段 5 原方案，可以留着）。

以下各项都已删除，没有悬空引用：
- 楼层目录：`packages/blocks/src/order-timeline/` 已经不存在；
- 契约、实现、示例、rules.md；
- 注册（contracts / index）；
- 2 张截图基准、载荷用例、`COVERED_BLOCKS` / `BLOCK_NAMES` / node-safe 名单里的对应项；
- 导出测试、README；
- 页面里的楼层与 mock `timeline`。

另外两处不需要处理：
- 组件值：原来就没有 `order-timeline` 组。
- 文档站与清单：`apps/docs` 里没有写死的楼层名单，`dist-manifest` 由 `pnpm manifest` 生成，g6 输出 46 个楼层/骨架。

## 三、对照帧树抽查取值（28 项，全部一致或差值 ≤ 1px）

| 节点 | 帧里 | 实现 |
|---|---|---|
| 状态行 `25708:175997` | 372×24，左内边距 6，间距 15 | `paddingLeft space.6`，`gap space.15`，测试量出高 24 |
| `25708:175998` | 20/24/500 #1A1A1A | `type-header-20 text-primary` |
| `25708:176000` / `175999` | 14/16/400 #1A1A1A，间距 3 | `type-standard-14`，`gap space.3` |
| 通知条 `25708:176002` | r=12，内边距 6/9/6/9，间距 9，高 36 | `whiteButtonRowStyle` |
| 关闭图标 `…;1041:23656` | 描边 #999999 | `notice-bar.close-icon-muted` |
| 通知文字 `…;4566:38493` | 14/16/400 #333333 | `notice-bar.white-button-text` |
| 关闭与文字间距 `…;4566:38506` | 3 | `gap space.3` |
| 按钮「去开启」 | 24 高，r=100，渐变 #24D64E→#2DBA59，左右内边距 9，文字 12/14/400 白 | `gradientPillStyle` + `rounded-full` + `type-standard-12` |
| 小哥面板 `25708:176004` | r=12 裁切，间距 −6 | `radius.card`、`overflow-hidden`，有防疫头部时 `marginTop −space.6` |
| 内容 `…;10204:53722` | r=6，白底，内边距 9/15，间距 12 | 一致 |
| 头像 `…;53724` | 40，与名字间距 9 | `avatar-size`、`gap space.9` |
| 名字 `…;53725` | 14/16/400 | 一致 |
| 联系方式 `…;53726` | 两列间距 18，每列 44×41，列内间距 3 | `gap space.18`、`size.44`、`gap space.3` |
| 联系文字 `…;53730/53735` | 11/14/400 #1A1A1A | `type-standard-11 text-primary` |
| 角标 `…;53731` | 在列里 x=27、y=0（相对图标偏 17，外描边 1） | 相对图标 `left-16 top-0`，位置一致；尺寸与色值有差，见第五节第 5 条 |
| 防疫头部 `…;53704` | 底 #F2FFF4，内边距 9/12/15/12，间距 6 | 一致 |
| 竖线 `…;53720` | 0.5×10 #B3E0B6 | 一致 |
| 说明文字 `…;53721` | 13/18.2 #7DAD85 | 13/18（差 0.2，按 G5 可以归并） |
| 检测标签 `…;53736/53737` | 行间距 9；标签 r=3，内边距 1.5/3，间距 1，文字 12/16.8 #2FB157 | `type-paragraph-12` 是 12/16（差 0.8，≤ 1） |
| 预约/地址 `25708:176005` | 白底 r=12，间距 0 | 一致 |
| 两行 `176006/176007` | 内边距 15，间距 9，高 46 / 62 | 一致（测试量出 [46, 62]） |
| 标题 `…;3981:58506` | 14/16/400 #808080 | `text-tertiary` |
| 内容 `…;3981:58511` | #333333，右对齐 | `order-info-rows.value-text`、`text-right` |
| 分隔线 `176006` | 下边 0.5 #EEEEEE，内侧 | inset box-shadow |
| 鱼塘 `25708:176008` | 372×45，r=12，内边距 9/15，间距 15，两端对齐，裁切 | 一致 |
| 左组 `176009` / 图标 `176010` | 间距 6；图标 27 | `gap space.6`、`icon-size` 27 |
| 右组 `176017` / `176018` | 间距 3；「20g」#FF3133 | `gap space.3`、`text-price` |
| 广告位 `25708:176020` | 372×75，r=12 | `ad-slot.height` 75、`radius.card` |

切图：6 个楼层资产的 sha1 与 T10 `images/` 里对应文件逐一相同（头像、在线联系、电话、安心配送、鱼塘、广告位占位），确认是逐字节搬运。

`notice-bar` 五条旧描述改成了 ddds 行号。我对照 `~/App/ddds/src/components/NoticeBar/NoticeBar.tsx` 的第 6、36、61、75、78、96 行核过，内容都对得上。

## 四、截图基准

新增 8 张、删除 2 张，没有改动已有基准。8 张新基准拼图逐张看过，和 `baselines.md` 的描述一致，和帧树也一致：
- 状态行：浅灰底；
- 通知条：关闭在左，渐变「去开启」；
- 小哥面板：头像、角标 2、两个入口；
- 两行信息：地址两行，右对齐；
- 鱼塘：红色「20g」；
- 广告位：只有浅灰字标；
- NavBar：右侧耳机图标。

## 五、实现方提出的疑虑：逐条结论

1. **「去支付」改成 `navigate 收银台`，不是 `setState` 到配送中：可以接受。**
   - 引擎的限制我核实过：`actions.ts:106-110` 的 `setState` 只认 `config.states` 里有名字的状态，没有「回到默认态」的写法。如果补一个和默认态完全一样的命名状态，会被 `pages-states.test.ts` 判成空状态（patch 合并后 props 不变）。
   - `navigate` 加中文页名是 P9 明确允许的写法，导出页会如实提示「将跳转到 收银台」。偏离已写进 Q7 的 detail，并有测试 `:184-188`。
   - 以后如果要回到计划的写法，需要引擎支持 `setState` 到默认态，不属于本任务。
2. **时间自洽的断言改成「预计送达落在预约时间段内」：可以接受。** 帧里没有下单时间，时间轴已按 Q8 删除，计划要求比较的「下单时间」在页面和 mock 里都不存在。新断言比较的仍是 mock 里两个真实显示的时间串，而且是有方向的比较：16:00 < 16:30 ≤ 16:30。帧里预约时间写的 10:30-11:00 和「预计16:30前」本来就矛盾，改成 16:00-16:30 并写进证据 README，做法正确。
3. **标题栏红包（`25708:176045`）没有做：可以接受，但登记的位置不对（Minor-1）。**
   - 计划的 Files 只点名了「右侧客服图标」，不做红包有依据。
   - 但这是帧里可见的元素，T10 inventory 也把这张切图标给了 T13。少了它，耳机图标从帧里的 x≈309 挪到了右边缘 x≈357。
   - 「切图带投影、超出 30×30」不算做不到的理由：G11 给了 `layers.ts` 百分比 inset 的办法。
   - 另外，这条被写进了已按 C 入账的 Q7 detail。Q7 管的是「状态与去向」，不是「可见元素不还原」。
4. **头部用白色标准栏（帧里是透明加模糊），并画了 Home Indicator：可以接受。** 计划 Step 3 明确写了「SecondaryTemplate standard」。现有的 `immersive` 是透明底配反白图标，不适合这张浅灰页面，没有现成的「透明 + 深色图标」写法。已登记在 Q7 detail。视觉影响：帧里顶部 86px 透出页面的 #F5F5F5，实现是白色，建议 T14 对照表里写明。Home Indicator 由骨架统一绘制，和其它页面一致。
5. **角标比帧大 1px、红色略有不同：可以接受。** 计划要求用 ui Badge。差值（16 对 15、#FF3133 对 #FF4D4D）已写进 `order-rider-panel/rules.md`。
6. **检测标签的「Check 5」少了白色勾线：可以接受。** 这一块在帧里本来就隐藏，示例和页面都不渲染；P8 也不允许凭印象补。转为 stable 的条件里已经列了这一项。只是可选参数一旦被传入，画出来的图标是不完整的（rules.md 写明了）。
7. **「加购物车」的计数在页面上看不到，toast「已加入购物车」算不算空口声明：符合裁定，测试偏弱（Minor-2）。**
   - 计划 Step 3 和补充裁定 2 都明确要求「`increment` 页面购物车变量 + toast」。`cartCount` 确实变了，按 P9 的字面要求，这不是「只弹 toast」。
   - 但计数没有任何显示，测试也只核对了配置形状（`:164-176` 读 JSON），再加上 toast 出现，没有在行为层面证明变量真的加了一。
   - 建议加一条 `runActions` 单元断言（vars.cartCount 0 → 1）。是否在页面上显示计数，由设计负责人在 T14/T16 决定。不阻塞。
8. **洋葱商品下挂着榴莲小贴士：属实（Minor-3）。** 帧里 6 张卡片都是同一个占位商品，小贴士原文本来就对不上。这里的错位是 mock 换了商品标题以后才产生的，「照帧原文」站不住。建议换成和商品对应的中性文案，或者挪到合适的商品下面。
9. **折叠的第 7 件计入商品金额但看不见：可以接受。** 帧里有「还有1种商品」，金额理应包含它，证据 README 写了算式。不过测试 `:95` 的注释说「rules.md 与 mock 说明里写明」，实际 rules.md 里没有这句，JSON mock 也写不了说明（Minor-4）。
10. **README 第 42 行「86 个组件、楼层、骨架」没改：可以接受，不归本任务。** 这一行在文档站段落里，不在计划点名可改的 README 段落内（G15）。这个数字在本任务之前就已经对不上（35+14+42=91），现在应为 95。建议主会话转给文档站分支。

## 六、优点

- 删除 OrderTimeline 做得干净完整：测试名单都在原位替换，行号不变，所以各 rules.md 按行号引用测试的地方都没有失效；node-safe 测试还加了一条「不含 OrderTimeline」的反向断言。
- 取值可以复核：代码注释、组件值描述、用例名都写了节点 id。抽查的 28 项全部和帧树一致，切图逐字节一致。
- TDD 证据完整：8 份 RED 日志、8 份 GREEN 日志。RED 之后的断言改动我逐条核对过：
  - 页面测试第 69 行：`[aria-label="客服"]` 改成 `[data-part="service"] [data-ddmc-component="Icon"]`；
  - 第 133 行：`unmount` 补了 `await`；
  - ui `components.test.tsx:1481`：只补了 `await`；
  - `blocks.test.tsx:73`：骨架事件清单加了 service；
  - `component-tokens.test.ts:29`：排序断言的第一项改成 ad-slot。
  
  这些都和报告一致，RED 日志里能看到的其它代码帧和 HEAD 一致，没有发现报告以外的放宽。
- 治理做法规范：三项都只经 CLI 入账，摘要包含「现状 / 选项 / 建议 / 决定前的做法 / 已决定」，detail 逐条可查。
- 无回调时的形态处理得当：NoticeBar 的 white-button 类型、关闭图标的 `hit-area-min-s`、NavBar 客服图标在没有回调时的形态，都考虑了触控探针和卡片按钮守卫。

## 七、问题

### Critical
无。

### Important
无。

### Minor（7 条）

1. **红包没还原，却记在了已入账的 Q7 下**：`tools/governance/src/seeds-phase5.ts`（Q7 detail 的最后一段「帧里可见、本任务没有还原」）、`packages/ui/src/nav-bar/rules.md:117`。
   - 「标题栏红包」「顶部透明 + 模糊」不属于 Q7（状态与去向）。
   - 建议 T14 在对照表里把它们列为「未还原」，并在 T16 记录里单独列出，供设计负责人看到。
   - 如果以后要补，用 `layers.ts` 的 inset 放带投影的切图，不绑定事件。
2. **「加购物车」只验证了配置，没验证状态变化**：`packages/page/test/browser/order-detail-page.test.tsx:164-176`。建议补一条 `runActions` 单元断言，证明 `cartCount` 0 → 1。
3. **小贴士和商品对不上**：`content/mocks/order-detail.json`（od3 的 `tip`）。洋葱下面挂着「夏天的榴莲放多久才可以拿出来?」，建议换成对应的中性文案。
4. **测试注释说的说明并不存在**：`packages/page/test/browser/order-detail-page.test.tsx:95` 说「rules.md 与 mock 说明里写明」折叠的第 7 件，实际没有。改注释指向证据 README，或者在 `order-item/rules.md` 补一句。
5. **T11 的 rules.md 里页面状态名过期**：
   - `packages/blocks/src/order-action-bar/rules.md:35` 和 `:80-85` 仍然写订单详情页的状态叫 `pending-pay`。本任务已改名为 `pendingPayment`，并加了 `riderVisible` 变量和状态行 patch。
   - 这些 rules.md 会进 AI 系统提示词，可能让生成结果沿用旧名。建议同步。
6. **用例名说了没断言的内容**：`packages/blocks/test/browser/order-detail-blocks.test.tsx:204`，用例名写了「后面向右箭头 16，间距 3」，但用例里没有断言箭头和间距。补上断言，或者删掉用例名里这半句。
7. **潜在的热区重叠**：如果页面同时绑定「详细信息」（`order-status-header/index.tsx:22`，`hit-area-min` 上下各扩约 14）和通知条「去开启」（`hit-area-min-y`），按帧里的间距估算，两者热区在纵向会重叠约 5px，横向位置也重合。
   - 现在订单详情页没有绑定「去开启」，所以没有实际问题。
   - 触控探针只逐个楼层跑，查不出跨楼层的重叠。可以在 rules.md 里提醒一句。

另有两点观察，不计入问题：
- AI 系统提示词从派发时的约 54,071 字涨到 68,988 字（上限 80,000），本任务用掉了约 15k 字余量。后续任务的余量只剩约 11k，主会话要留意。
- G5 写的是「ΔE < 2 就复用已有变量」，本任务为 `order-info-rows.divider`（#EEEEEE，对 `stepper.cell-border` ΔE 0.64）和 `order-rider-panel.check-text` 新登记了组件值。这沿用了 T11/T12「组件值不跨组件引用」的既有做法，描述里也写了可归并的对象和 ΔE，所以不算违规；对照表重做时可以统一说明。

## 八、结论

**Assessment: Approved**

- 规格 ✅：需求全部落地。⚠️ 有 3 处偏离计划原文（去支付、时间断言、红包与透明头部），都有核实过的理由，并已登记。
- 质量 ✅：没有 Critical 或 Important 问题。7 条 Minor 可以在 T14/T16 或后续顺手修，不阻塞进入下一任务。
