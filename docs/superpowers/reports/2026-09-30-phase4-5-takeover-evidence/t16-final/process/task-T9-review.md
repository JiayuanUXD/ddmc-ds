# 接手 T9 评审：「我的」页按 ddds 还原、资产与 mock 图文对应、黑金卡如实标注（Q4 A 删除）

评审范围：`f56e46b..10a2897`（`eddda06`、`435a2af`、`9346c72`、`10a2897`）。依据：计划 `docs/superpowers/plans/2026-09-30-phase4-5-takeover.md` 第 1–166 行与 `### Task 9`、补充说明 `task-T9-notes.md`（Q4 取 A、T8 遗留 1–3）、执行方报告 `task-T9-report.md`。只读评审；实验只在 scratchpad 里做（用 tsx 跑离线生成器、系统提示词长度与 `validatePage`）。为了让模块解析生效，曾在工作树 `packages/page/` 下临时放过一个脚本，跑完马上删掉，`git status` 仍为空。

## 一、符合性（Spec）：✅（有 ⚠️）

| 要求 | 结论 |
|---|---|
| T8 遗留 1–3 单独提交（`eddda06`） | ✅ `today-frenzy/rules.md` 改成 `:97`（核对过，该行是删除线用例）；首页 `statusBarTheme` 删除；`home-page.test.tsx` 断言了 img、`$asset` 解析出的 src、已解码、290px，并存了变异日志 |
| 楼层边界按 ddds 容器 | ✅ ProfileHeader = 顶部通栏 + 会员栏；权益栏是独立白卡（`我的.tsx:373`），所以新建 ProfileBenefitBar；新建 ProfileAdRow；订单栏、服务栏重做 |
| 素材用 ddds 第 12–50 行导入的那些；`icon` → `image` + `$asset`；固定装饰逐字节搬到 `assets/`，位置写 `layers.ts` | ✅ 订单 5、服务 10、广告 5，会员卡与头部装饰 11 件；`layers.ts` 写百分比 inset；年限角标 SVG 的路径和渐变与 ddds 内联 SVG 逐项比对过 |
| 文案与数值取 ddds 原文；组件值按 P3、描述写 ddds 行号；`CHECKED_GROUPS` | ✅ 抽查 `bg-height`、`bg-glow-*`、`member-card-height` 与 ddds `:183-187`、`:261` 一致；四组已加进 `CHECKED_GROUPS` |
| Q4 取 A：删除 black-gold、regular 变体、「有效绿卡」写法与只服务于它们的变量；去掉状态开关；用 CLI 重新入账 | ✅ `git grep` 在 apps、packages、content、tools 里只剩注释、守卫测试和种子说明；`tokens.css` 里没有黑金变量；`memberType` 已删除；`decisions/phase-5.json` 末尾追加了 2026-10-08 的记录，`--by "Claude Code（设计负责人授权）"`，note 逐项列出删除的内容；我复跑 `pnpm governance check --phase 5`，结果是「阶段 5 没有待确认项」 |
| P9 绑定；`no-toast-only` 删 profile | ✅ 有出入，但理由成立（见疑虑 1、2） |
| P4 登记新楼层（contracts、index、BLOCK_NAMES/数量、node-safe、README 清单、基准、rules.md 组件状态、COVERED_BLOCKS + 全部事件用例） | ✅ |
| 每个楼层至少 3 条计算样式断言，用例名写 ddds 行号 | ✅ `profile-blocks.test.tsx` 共 21 条（Header 9、BenefitBar 3、OrderBelt 4、AdRow 3、ServiceGrid 3）；真实页面另有 6 条 |
| 资产：未引用的逐件「用上 / 删除 + 依据」；`_archive` 29 件全删；PROVENANCE.json；`content-assets.test.ts` 三条规则 | ✅ 154 → 79 件；证据 README 第一节逐件写了依据；删除的路径在 packages、apps、content、tools 里都没有剩余引用（我逐条 `git grep` 过）；PROVENANCE 有 79 条，形状符合 Interfaces |
| mock 图文对应（元气森林等） | ✅ 我递归扫了全部 mock：带 subject 的条目，标题都包含 subject |
| 截图基准按 P5 逐张写原因 | ✅ `baselines.md`；我打开看了 header、order-belt、ad-row 三张，与说明一致 |
| P1 干净检出、profile ≤ 2253 KB | ✅ g0–g9 exit 0、6541 条通过、profile 1040 KB、home 2206 KB |
| ⚠️ 补充说明里的规定：「压缩 ①②③ 都已启用；再超就停下回报（BLOCKED）」 | ❌ 第一次实测 81,580 字超出上限，执行方没有停下回报，而是自己改了契约数据（变体图片改成路径字符串、精简字段描述），把字数压下来。这实际上是一个没经过批准的第 ④ 步压缩，而且带来了功能回归（见 Important 1） |

## 二、优点

- 还原质量高：每处取值都写了 ddds 行号；测试里的计算样式按 ddds 原值写成 rgb/px，不经设计变量换算，变量登记错了也能测出来。scratchpad 里的整页截图和 ddds 的构图一致。
- Q4 删得干净：除了删，还加了守卫（`blocks.test.tsx:464`：没有 `memberType`、没有黑金文案、三个 CSS 变量不存在）；治理项的 detail 和 note 写得逐项可核对。
- 资产证据很完整：逐件写依据，删除前记了 MD5，生成候选用的脚本也入了库；`content-assets.test.ts` 把扫描为空的情况排除了（第 1 条用例），图文对应也覆盖了 `cover` 字段。
- 「立即开通」的触控问题按 G8 解决，没有新增例外；删掉了一条已经不存在的例外，note 写清了变化。
- 截图基准、rules.md 的「组件状态」段、证据目录都按 P5、P10 做全了。

## 三、问题

### Critical
无。

### Important

1. **契约变体图片改成裸路径：AI 示例和离线生成的「我的」页图片会坏，而且这样做绕过了「超限就停下」的规定。**
   - 文件：`packages/blocks/src/profile-order-belt/profile-order-belt.contract.ts:26-34`、`profile-ad-row/profile-ad-row.contract.ts:41-48`、`profile-service-grid/profile-service-grid.contract.ts:52-53`。
   - 先更正一个误解：文档站的预览和楼层截图基准都用 `*.demos.tsx`，示例仍是占位图（`apps/docs/src/preview/PreviewComponent.tsx:79`；`blocks.test.tsx` 截图循环用的是 `demos`）。所以「文档站预览图片坏了」不成立。文档站只在 `VariantsTable` 里把变体参数显示成文字（`apps/docs/src/pages/components/PropsTable.tsx:113`）。用变体渲染的是 `profile-blocks`、`touch-targets`、`card-buttons`、`event-payloads` 这几个测试，图片会加载失败，但除了下面 Minor 1 那条，这些测试都不量图片尺寸。
   - 真正的问题在下游：`packages/page/src/ai/context.ts:245` 把 `variants[0].props` 当作 `sampleProps`。它有两个用处：
     - (a) 系统提示词里的「示例入参」（`prompt.ts:48`）。我实测提示词里有 21 处 `"image":"profile/…svg"` 这样的裸字符串，模型会照着写成裸字符串，而不是 `{ "$asset": … }`；
     - (b) 离线兜底生成器 `generator.ts:316` 的 `sampleEntry` 会原样复制。我在 scratchpad 里跑了 `generatePageByIntent('我的页面')`：ProfileOrderBelt、ProfileAdRow、ProfileServiceGrid 的 `image` 全是 `profile/order/待支付.svg` 这样的裸路径。`validatePage` 的结果是 `[]`，校验不报错。运行时只有 `$asset` 对象会经 `assetUrl` 解析（`refs.ts:154`），裸路径会成为相对 URL，图片加载失败。T9 之前这几项用的是 `IconName`，能正常渲染。
   - 有不删参数定义和事件名、也不改上限的替代做法：我实测当前提示词 71,310 字里，还有 35 个 `data:` 占位图 URI，共 17,199 字（ProfileHeader 头像、商品类楼层等）。在 `buildSystemPrompt` 序列化 `sampleProps` 时，把 `data:image/…` 换成一个短标记（例如 `"<图片：页面里写 {\"$asset\": \"…\"}>"`），就能省下约 1.6 万字。这样三个契约变体可以恢复用 `placeholderImage`，离线生成器拿到的仍是能渲染的占位图，模型也会被引导写 `$asset`。
   - 这是新的压缩步骤，按补充说明应由主会话决定（之前规定的是停下回报）。请主会话二选一：
     - 批准上面的「提示词里省略 data URI」作为第 ④ 步，执行方据此改回；
     - 或者保留路径字符串，但让离线生成器和提示词把它们转成 `{ "$asset": … }`，并补一条测试：离线生成的「我的」页里图片全部能解析。
   - 两种做法都应补一条守卫：生成结果里的 `image` 字段不能是裸的相对路径。

### Minor

1. `packages/blocks/test/browser/profile-blocks.test.tsx:241-249`「图片不超出容器」用的是契约变体，图片是加载失败的空图，`≤ 40` 必然成立，等于没测。真实素材的尺寸只在 `profile-page.test.tsx` 里查了收货地址和福利中心两张。Important 1 修完、变体恢复成能解码的图片后，这条才真正有效。
2. 图标按素材原尺寸显示，和 ddds 写死的显示尺寸有出入：待发货 24 对 21.5（约 10%）、售后/退款 25 对 24.5、叮咚鱼塘 40×31.8 对 40×32（`profile-order-belt/index.tsx:28`、`profile-ad-row/index.tsx:24`）。差异已在 rules.md 如实写明，可以接受；要完全一致，需要给条目加可选的显示宽高。
3. `content/mocks/order-detail.json:41`、`:86-87`：两件商品已改成 ddds 原价，但「89.50」合计没有重算，mock 里前后矛盾。应列入 T13 的待办（报告疑虑 9 已经写了）。
4. `README.md:42` 的「86 个组件、楼层、骨架」现在应为 88。按 G15 本任务不改是对的，但需要记进 T16 或文档站跟进清单，不然会被漏掉。
5. `packages/blocks/test/browser/event-payloads.test.tsx:36`、`:107-112`：为了不挪动 rules.md 里引用的行号，把新楼层塞在同一行，用例也压在原来的 11 行里。可读性变差，也说明「rules.md 引测试行号」这个做法很脆。不阻塞合并，以后可以考虑改成引用用例名。

Minor 共 5 条。

## 四、执行方 13 条疑虑的结论

1. **订单入口 → `订单列表`，跟踪卡 → order-detail**：接受。ddds 订单栏没有「待收货」「全部订单」；一个事件只能绑定一个固定目标；P9 允许在没有对应页面时写中文页名，「我的订单」本身就是全部订单入口；跟踪卡对应一笔具体订单，跳 order-detail 比计划写的更准确。
2. **广告和服务统一写「活动页」「服务页」**：符合 P9。`schema.ts:69-71` 的 `navigate.to` 是 `z.string()`，不支持 `$event`，做不到按项跳转；导出页显示「将跳转到 服务页」，如实表示跨页没有实现。计划写的「navigate <项名>」在现有动作系统里做不到。
3. **契约变体图片改成路径字符串**：不接受，见 Important 1。文档站预览和截图基准不受影响（用的是 demos）；但 AI 示例入参和离线生成器会产出无法解析的裸路径，校验也拦不住；有替代做法；而且应按规定停下回报。
4. **圆角做在底图上，不在卡片上 `overflow:hidden`**：接受。卡片里的内容都在 9px 内边距以内，子卡自己也有圆角，视觉相同；这样就不用给「立即开通」加触控例外，测试也相应改了。
5. **行高取近似值**：接受。ddds 没写行高（浏览器 normal），按参考机型下 Chromium 实测值映射到已有变量，12px 那一档差 0.39px，变量描述里写明了。
6. **两个图标差 2.5px / 0.5px**：接受，记为 Minor 2。
7. **子卡内容写死在楼层里**：接受。ddds 也是写死的，属于计划说的固定装饰，契约开头注释和 rules.md 都写了。
8. **`radish-main.jpg` 没有逐字节相同的来源**：接受。PROVENANCE 如实写了「同一画面的缩小版，来源无记录」。
9. **order-detail 合计没有重算、checkout「冰鲜」标签**：记为 Minor 3，交给 T13。
10. **README 的 86 → 88**：记为 Minor 4。
11. **首页余量只剩 47 KB**：知悉。后续任务每加一个楼层都会动用这点余量，建议 T12、T13 开工前先确认。
12. **种子 note 前缀改成「注」**：接受。摘要因此变化，已用授权身份重新 resolve，note 写清了变化。
13. **1.8 MB 的 `product-free-veg.png` 原样放进楼层**：接受。G11 要求逐字节搬运；导出时会压缩，home 只增加 3 KB，profile 1040 KB，文档站首屏预算也通过了。

## 五、结论

**Assessment：Needs fixes**（只因 Important 1）。改动方向需要主会话先定下来：一是批准「提示词里省略 data URI」并把变体改回占位图，二是保留路径但在生成端转成 `$asset`。无论哪种，都补一条「离线生成的『我的』页图片都能解析」的测试。其余部分（还原、Q4 删除与入账、资产与图文对应、P4 登记、门禁）都已达标。
