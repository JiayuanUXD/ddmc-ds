# 组件暗黑模式 D4：组件逐个核对与暗色截图基准

> 2026-10-13 补注（组件暗黑模式整体评审 Minor 6）：文中标「未经 API 核对」的节点号，已提交的证据里没有它们的 API 读数，没有登记进已核对节点清单 `tools/structure/test/fixtures/figma-verified-nodes.json`；引用它们的说法以标注原文与截图为准。

- 计划：`docs/superpowers/plans/2026-10-09-dark-mode.md`（Spec、Global Constraints、D4、Review Focus）；主会话补充说明 `.superpowers/sdd/dark-mode/D4-notes.md`（必做 1–5）；
  D3 评审 `.superpowers/sdd/dark-mode/review-D3.md`（Minor 1–5）。
- 分支 `feat/dark-mode`，工作树 `.claude/worktrees/dark-mode`，起点 `24b8587b`。没有在主检出 `/Users/liujiayuan/App/ddmc-ds` 里运行任何命令。没有派子代理。
- 提交：
  - `7797777e` test：先处理 D3 评审遗留（Minor 1–4，Minor 5 记录不改）；
  - `5ee8d99f` feat(ui,biz,blocks,tokens)：逐张看暗色截图后修组件、补设计变量、重点组件的夜间计算样式断言、治理重新 seed、登记 Figma 节点；
  - `cabd17e0` test：暗色截图基准 286 张与截图完整性守卫；
  - 本报告与证据所在的 docs 提交。
- 状态：**完成，待评审**。全部门禁通过（`green-tests.txt`）；浅色 286 张截图基准在阈值 0 的严格比对下与 D3 前后相同（`strict-screenshots.txt`）；
  覆盖率 1810/1819、例外 41 不变；导出每页多 2,962–3,433 字节，首页余量 22,562 字节。
- 逐个组件的暗色截图核对表在同目录 `dark-review.md`。

## 1. D3 评审遗留（`7797777e`，先做）

| # | 遗留 | 处理 | 证明 |
|---|---|---|---|
| 1 | 「压暗层在文字之下」的断言是空的（压暗层本身不接收指针，`elementFromPoint` 永远跳过它）；半屏面板的层叠只比了 z-index 数字 | 新增「实际绘制顺序」的断言：临时让这一层接收指针，`document.elementsFromPoint` 取这一点上从上到下的全部元素，再还原。半屏面板（ui、blocks、page 三处）：关闭按钮、面板正文、面板上方的遮罩都在整屏蒙层之下；会员卡：状态文字在压暗层之上、底图在压暗层之下。原来的 `elementFromPoint` 与 z-index 比较保留（不删断言） | 变异反证（`mutations/`）：M1 把会员卡压暗层抬到 `z-night-dim`——新断言失败（原断言照样通过，正是评审指出的漏洞）；M3 把整屏蒙层包进一个 `z-0` 的定位层（z-index 数字仍是 400）——ui、blocks、page 的新断言都失败，原来的数字比较照样通过；M2 去掉 `z-night-dim` 时数字比较与新断言都失败 |
| 2 | 半屏面板遮罩的夜间稿证据没回写到设计变量与治理 | `color.overlay.mask`、`color.bg.mask` 的夜间说明写出夜间稿：分类页底部弹框的遮罩 2102:33452 是 60%（图层不透明度 0.6），购物车 3644:29752、订单 5821:12000 也是 60%，我的优惠券 4852:33245 是 70%，深色模式开关 2018:4502 是 50%（各处不统一）；同一帧的面板底 2102:33453 是 `#2D2D2D`，订单页 919:100025、疯抢页 3808:52476 的弹窗底是 `#1F1F1F`。取值不改（仍是推不出的黑色 50%），`tokens.darkDerived` 摘要同步 | `packages/tokens/test/dark-review.test.ts`、`tools/governance/test/seeds-phase6.test.ts` 先 RED（`red/01-d3-minor2-3.txt`） |
| 3 | `tokens.darkPalette` 摘要把 D3 的两个遮罩黑算成「D1 按对照表」 | 原始色按登记的任务分组（说明开头「暗黑模式新登记」= D1、「暗黑模式 D2」= D2、「暗黑模式 D4」= D4，其余是 D3 按规则登记的遮罩黑）：「对照表与规则 18 个（D1 按对照表 16 个，D3 按规则 2 个：color.neutral.1000-a16、color.neutral.1000-a60）」 | 同上 RED |
| 4 | 主题选择器同步测试只查一个方向 | 反方向也查：`tokens.css` 里设置 `--color-bg-page` 的规则头去掉 `:root` 后，与开关的规则头集合相等 | M4：在 `tokens.css` 末尾临时加一块 `.theme-dark { --color-bg-page: … }`，测试失败 |
| 5 | 二级页渐变页头压暗后盒底有一道硬边 | **记录不改**：提单页夜间稿里压暗层 6105:5784（黑 54%）与渐变层 6105:5782（`#00B740` → 透明）是同一个 375×188 的盒子（API 读 6105:5780（未经 API 核对） 子树），盒底同样从「压暗后的页面底」跳回页面底——硬边在设计稿里就有，现在的实现与它一致 | — |

## 2. 暗色截图基准（`cabd17e0`）

- 结构与浅色相同：同一视口（`layout.screen` 390×844）、同一取景（外层 `lineHeight: 0` 的 `<div>`，截 vitest-browser-react 的 container），只是这层 `<div>` 写
  `data-theme="dark"`（与页面根节点、设备容器写主题的做法相同）并铺上页面底（`bg-page`，夜间 `#0C0C0C`）。等字体、图片、Toast 挂载、Dialog 点遮罩钉住指针模态的步骤也与浅色相同。
- 每个浅色截图循环旁边加一个暗色循环（ui 的 components、overlays、swiper、infinite-scroll，biz 的 components，blocks 的楼层与骨架），基准名在浅色名后加 `-dark`，
  与浅色基准放在同一个目录：ui 179、biz 34、blocks 73，共 **286 张**。骨架示例单独渲染时整屏 16% 蒙层就地画在骨架根节点里，所以骨架的暗色基准带着蒙层；组件与楼层没有蒙层。
- 截图完整性守卫（三个包的 `screenshot-completeness.test.ts`）：每个契约的每个示例都要有暗色基准（先 RED：286 张都缺，`red/02-dark-baselines-missing.txt`）；
  另加一条「暗色名不会与另一个示例的浅色名撞车」（`home-indicator`、`status-bar` 本来就有名叫 `dark` 的示例，它们的浅色基准文件名以 `-dark-chromium-darwin.png` 结尾，暗色是 `-dark-dark-…`）。
- 生成了三轮：第一轮看问题；修完整套重新生成（第二轮）；第二轮又改了 checkbox、标签、品控溯源标题字，再整套生成（第三轮，提交的就是这一轮）。
  第三轮生成之后又整套跑了两遍（门禁），暗色基准都稳定通过；`toast-basic` 两次生成之间有一块 ≤3 级的抖动（浅色同一处也有，默认比较器不受影响）。
- 每轮的截图都看过：浅色与暗色并排的联系表逐张看（第一轮 12 张联系表），之后只看有变化的（`screenshots/` 里留了修前修后的对比）。

## 3. 逐张看图之后的修复（`5ee8d99f`）

问题、根因与处理的汇总表见 `dark-review.md` 开头；这里写做法。

### 3.1 主题根节点重新取正文文字色（ui `styles.css`）

`:root body { color: var(--color-text-primary) }` 按 `:root` 上的主题解析。主题写在里层元素上（`PageView`/`DeviceProvider` 的 `theme`、暗色截图的外层）时 body 不跟着变，
不带颜色类、靠继承取色的内容会停在浅色模式的深色字：Icon 示例（不传颜色类）、Pressable 只有图标的示例、购物车页头的定位图标与箭头、分类页头部的搜索图标。
修法：`@layer base { [data-theme] { color: var(--color-text-primary) } }`——写了主题的元素重新取一次正文文字色，就近的 `data-theme` 说了算（嵌套 light 回到 `#1A1A1A`）；
放在 base 层，元素自己的颜色类照样优先。浅色截图都不写 `data-theme`，像素不变。文档站外壳的 `html[data-theme]` 也会命中，但它的 body 另有更具体的文字色规则，外壳不受影响（D5 接预览时留意）。

### 3.2 单色切图的夜间着色（ui `layered-image.tsx` 的 `TintedImg`、`LayerImg` 的 `tint`）

颜色画在图片里的单色切图，CSS 变量改不了。做法（主会话要求「CSS mask 或同等不增大导出体积的办法」）：
- 浅色原样画 `<img>`（加 `ddmc-light-only` 类），只多一个 `display: none` 的兄弟节点——像素与布局都不变（严格比对证明，§7）；
- 暗黑模式隐藏 `<img>`，显示同尺寸的 `<span data-part="tinted-img">`：背景色取设计变量（`tint`），切图当遮罩（`mask-image`，alpha 遮罩，形状与抗锯齿跟切图一致，
  拉伸方式与 `<img>` 铺满盒子相同）。切图地址只导入一次、两个节点共用，不新增图片字节；
- 显示与否由 `dark-only.css` 的开关决定：新加 `--ddmc-light-only-display`（暗黑模式 none、浅色 block），与 `--ddmc-dark-only-display` 同一组主题选择器（测试钉住双向一致）。
  打开时的取值固定是 `block`，所以只用在本来就是块级的切图上（`block` 类或 flex 容器里被块级化的子项）。

用到的地方与颜色：底部导航的线条切图 → `color.icon.primary`（夜间 `#F9F9F9`，夜间稿 2102:33436；渐变块不着色）；今日疯抢标题字 → `color.text.primary`（首页夜间稿
1119:29568 的今日疯抢模块没改，按对照表 `#1A1A1A → #F9F9F9`）；「我的」页设置、通知 → `color.icon.primary`，账号图标 → `color.icon.tertiary`；骑手联系图标 → `color.icon.primary`；
提单页右箭头 → `color.icon.tertiary`（`#808080 → #999999`）；收货地址页签连接块 → `color.bg.card`（夜间稿 6105:5797 `#1F1F1F`）；灵魂菜谱难度图标 → `color.icon.primary`；
商详规格占位图标 → 新组件值 `product-summary.spec-avatar-icon-color`（`#E6E6E6 → #2D2D2D`）。浅色取值都与切图本身的颜色相同。
没换、夜间保持原样的 6 张（榜单图标两张、商卡展开箭头、会员年限徽章、广告位占位图、真诚卡）列在 `tokens.darkDerived`，理由见 `dark-review.md`。

### 3.3 商品图的混合模式（biz `DingdongFeatures`）

磁贴商品图用 `mix-blend-mode: darken` 把白底融进浅色卡片；夜间卡片底变深（D2 按规则推出），darken 把整张商品图压没。新开关 `--ddmc-dark-blend`（暗黑模式 `normal`，
显式浅色块写 `initial` 让变量失效）：`mix-blend-mode: var(--ddmc-dark-blend, darken)`——夜间商品图不混合（与色板对比「商品图片蒙层」夜间 0%、商品图不压暗一致），浅色仍是 darken。

### 3.4 设计变量

| 设计变量 | 浅色 | 夜间 | 依据 | 原因 |
|---|---|---|---|---|
| `tab-bar.bg`（新） | `#F5F5F5`（与原来的 `bg-page` 同值） | `{color.bg.card}` `#1F1F1F` | design：2102:33437 | 夜间稿底部导航是卡片底，原来跟着页面底是 `#0C0C0C` |
| `keyboard.key-bg`（新） | `#FFFFFF`（与原来的 `bg-card` 同值） | `#FFFFFF`（暂保留） | unresolved：895:38585 只有浅色系统键盘 | 字母键底原来跟着卡片底变深，黑字 1.27:1；整套键盘夜间保持浅色 |
| `keyboard.key-text`（说明） | — | 不变 | unresolved | 说明改写对比度：字母键白底上 21:1 |
| `coupon-card.member-accent` | 不变 | `{color.rank-gold.125}` `#FFF4CB` | design：4755:14956、色板对比 7768:8542 | D2 待拆；面额区上 12.43–12.59:1 |
| `coupon-card.member-use-text`（新） | `{color.rank-gold.800}` `#955931` | `{color.rank-gold.825}` `#77553A` | design：4755:14981、7768:8550 | 从 member-accent 拆出「去使用」按钮文字；金色按钮上 4.41–5.72:1 |
| `product-summary.spec-avatar-icon-color`（新） | `{color.neutral.100}` `#E6E6E6` | `{color.neutral.800}` `#2D2D2D` | spec：`#E6E6E6 → #2D2D2D` | 规格占位图标切图的颜色 |
| `tag.bg-neutral-subtle`（新） | `{color.neutral.50}` `#F5F5F5`（与原来的页面底同值） | `{color.neutral.800}` `#2D2D2D` | rule：「标签-填充色替换为6号色#2D2D2D」7256:27809、夜间筛选标签 7256:27740 | 灰色标签底原来跟着页面底，几乎看不出 |
| `select-button.unselected-stroke` | 不变 | `#515151` → `{color.neutral.400}` `#999999` | spec → rule：「checkbox-描边色替换为3号色#999999」7256:27926、7256:28098，夜间实例 7256:27830 | D2 按中性灰一行取了 `#515151`，checkbox 的规则更具体 |
| `select-button.disabled-fill`、`disabled-stroke` | 不变 | `#0C0C0C`、`#2D2D2D` → `#2D2D2D`、`#5C5C5C` | rule：「checkbox-填充色替换为6号色、描边色替换为4号色」7256:28007，夜间实例 7256:27949 | D2 按「色差小于 2 归行」取值，checkbox 的规则更具体 |
| `select-button.gold-unselected-fill` | 不变 | `#FFF1BF` → `{color.yellow.800-a40}` | unresolved：色板对比 yellow-opacity02 一行（色差 2.41） | 原来保留浅色，夜间是浅金色圆点 |
| `profile-header.subcard-bg` | 不变 | 浅绿光晕 → `#1F723C` 0% → 80% | unresolved：对照表绿色描边一行（`#CDFFCF` 与 `#B3E9C6` 色差 5.93，最接近） | 原来保留浅色，夜间是浅绿色带 |
| `quality-traceability.card-bg-gradient-1` | 不变 | 白 40% → 全透明 | unresolved | 提亮层叠在 `#16301F` 上是灰绿色浅块 |
| `quality-traceability.title-gradient-base`、`-overlay` | 不变 | 深绿渐变/黑 60% → 品牌绿/全透明 | rule → unresolved | 卡片底改深后近黑深绿标题字只有 1.02–1.10:1，去掉黑色叠加层也只有 2.65–3.53:1，取品牌绿 5.31:1 |
| `profile-header.account-icon-size`（新，尺寸） | 13px | — | Figma AJikPirZmrpaP59L6Gqhnn 15974:24340 | 账号图标切图靠自身尺寸撑开，夜间单色图层要同样大的盒子 |
| `color.overlay.mask`、`color.bg.mask`（说明） | — | 不变 | unresolved | 写回夜间稿证据（§1 #2） |

新原始色 3 个（只给夜间取值用，标暂定，`tokens.darkPalette` 列出）：`color.rank-gold.125` `#FFF4CB`（优惠券夜间稿，最近的原始色 member-gold.50 色差 3.23）、
`color.green.800-a0`、`color.green.800-a80`（`#1F723C` 的 0%、80%）。暗黑模式原始色 37 → 40 个。

组件值的计数（`packages/tokens/test/dark-components.test.ts`）：颜色类组件值 198 → 203（D4 新增 5 个），写进 `<组件>.dark.json` 179 → 184；
依据 对照表 12（+规格占位图标，−勾选按钮未选中描边）、夜间设计稿 70 → 73、按规则推出 58（−品控标题字 2，+勾选描边，+灰色标签底）、推不出 39 → 41；
处理方式 改引用语义 19、新增夜间取值 53 → 58、夜间不变 87 → 85、待确认 39 → 41；夜间取值变了的 90 → 100；`darkSpecOverride` 14 → 20 条；
成对「字/底」夜间低于 3:1 的 3 组 → 1 组（只剩白天就低的 TOP 字）。

`packages/tokens/README.md` 的计数随之改，加「组件逐个核对时补的设计变量（组件暗黑模式 D4）」一节。`apps/docs/src/thumbnails/sources.json` 里两个示例（叮咚特色、首页头部）的源码哈希随示例衬底改动更新
（`pnpm docs:thumbnails` 重新生成：95 张 webp 逐字节不变）。

### 3.5 治理（只经 CLI）

- `tools/governance/src/seeds-phase6.ts`：原始色按任务分组（§1 #3）；`tokens.darkPalette` 摘要点名按夜间稿取、白天取值又在对照表里的 4 个组件值
  （金色券的字、会员券面额文字与按钮文字、底部导航底）；`tokens.darkDerived` 加「保持原样的切图」6 行（扫描固定清单，文件不存在时报错）、
  摘要加 D4 的处理（三处浅色块与品控标题字先取最接近一行、勾选按钮按 checkbox 规则、字母键底、遮罩的夜间稿证据）与业务页夜间稿上的设计走查标注（§5）。
- `pnpm governance seed --phase 1`：`tokens.provisional` 名单 863 → 872（新组件值 6 个、原始色 3 个）；`pnpm governance seed --phase 6`：两项的 summary、detail、digest 变了。
  `tokens.darkDerived` 的 detail 新增 9 行（组件值 3 行：字母键底推不出、灰色标签底与勾选按钮未选中描边按规则；保持原样的切图 6 行），去掉 1 行（会员券面额文字改按夜间稿，移到 `tokens.darkPalette`），
  另有 10 行改了取值或说明。
- `pnpm governance check --phase 0..6`：0–3 是原有的待确认项，4、5 没有，6 是 2 条，都没有漂移提示（`governance-check.txt`）；`repo-drift.test.ts` 通过。

### 3.6 Figma 节点

用 Figma REST API 读（令牌只经环境变量从工作树 `.env.local` 读，只发往 api.figma.com，没有打印、记录、提交）。新登记 62 个节点：「暗黑模式」文件 61 个（第一个提交 6 个、第二个提交 55 个）、
组件库 AJikPirZmrpaP59L6Gqhnn 1 个（`figma/nodes.md`）。第二个提交的提交信息里写「登记 61 个 Figma 节点」，指的是 D4 在「暗黑模式」文件里的合计，那个提交本身加的是 56 个（55 + 1）。

## 4. 重点组件对照夜间稿（计算样式断言，用例名写节点）

| 组件 | 夜间稿 | 断言 | 结果 |
|---|---|---|---|
| 商卡 ProductCard | 「我的-收藏」夜间帧 7256:27749（白天 7256:27710） | 卡底 `#1F1F1F`、标题 `#F9F9F9`、利益点 `#999999`、价格 `#FF3133`、加购绿 `#00B740`、商品图不压暗（6 条） | 一致。计划写的「7256:27710 夜间实例」API 读出来是白天帧里的白底商卡，成对的夜间商卡是 7256:27749 |
| 标签 Tag | 7256:27743、7256:27740、规则 7256:27809 | 绿底 `#16301F`/绿字、红底 `#352020`/红字、灰底 `#2D2D2D`/字 `#F9F9F9`、浅色灰底不变（7 条） | 灰底第一轮不一致，已修 |
| checkbox | 7256:27830、7256:28062、7256:27949；规则 7256:27926、7256:28098、7256:28007 | 未选中描边 `#999999`、填充 `#1F1F1F`，不可选 `#2D2D2D`/`#5C5C5C`，选中绿，浅色三种状态不变（8 条） | D2 取错，已修 |
| 按钮 Button | 规则「按钮填充色不变」；505:29216 | 主按钮渐变与白天相同、字白，次按钮描边与字绿色不变（6 条） | 一致 |
| 分割线 | 规则 7256:27929 | 购物车商品行、收货备注、价格明细小计、订单信息行的分割线都是 `#2D2D2D`（4 条） | 一致（业务页走查标注写 `#515151`，见 §5） |
| 购物车商品行与结算栏 | 505:28790：505:29009、505:29010、505:29190、505:29191、505:29194、510:29814、505:29216 | 卡片 `#1F1F1F`、标题 `#F9F9F9`、规格 `#999999`、价格 `#FF3133`、选中绿；结算栏底 `#1F1F1F`、「全选」`#F9F9F9`、未选中描边 `#999999`、去结算渐变不变（9 条） | 一致 |
| 提单页模块 | 6105:5779：6105:5790、6105:5791、6105:5792、6105:5797、6105:5870、6105:5789 | 地址卡片、页签条、选中页签、连接块、价格明细卡片、通知条的底，文字与红字（13 条） | 连接块第一轮不一致，已修 |
| 我的页会员卡 | 没有夜间稿：色板对比 7768:8352、优惠券金色按钮 4755:14980/14981 | 底图压暗 60%、金色按钮渐变不变、按钮字 `#77553A`、状态字 `#FFE3A0`（5 条） | 按规则 |
| 底部导航 TabBar | 2102:33436：2102:33437、2102:33440、2102:33441、2102:33444、2102:33445、2102:33450、2102:33451 | 底 `#1F1F1F`、上边线 `#2D2D2D`、未选中切图换 `#F9F9F9` 单色图层、选中渐变块不变、文字 `#999999`/`#00B740`、浅色不变 | 第一轮不一致，已修 |
| 标题栏 NavBar | 我的优惠券夜间帧 4755:14943 | 底 `#1F1F1F`、标题 `#F9F9F9`、返回箭头 `#F9F9F9`（3 条） | 一致 |
| 半屏面板 Sheet | 2102:33254：2102:33453、2102:33463、2102:33452 | 标题 `#F9F9F9`、次要文字 `#999999`、面板底 `#1F1F1F`、遮罩黑 50%（4 条） | 面板底（夜间稿 `#2D2D2D`）与遮罩（60%）按推不出保留，待确认 |

## 5. 业务页夜间稿上的走查标注

D4 在各业务页的夜间稿上读到一批设计走查的文字标注（`dark-review.md` 末尾逐条列出）：分割线「全局分割线均替换为5号色（即515151）」、次要按钮描边与提示条底 `#515151`、
`#F5F5F5` 底的弹窗换 6 号色、输入框底 6 号色、购物车与提单页背景图压暗 54% 等。它们没有写进对照表页的规则，与对照表或它的规则不一致的按裁定先取对照表与规则，没改取值；
节点与内容写进 `tokens.darkDerived` 的摘要，与 D2 提出的「分割线夜间是 #2D2D2D 还是 #515151」一并请设计负责人定。对照表页自己的 checkbox、标签规则（§3.4）则按规则改了。

## 6. 测试

### 新增

| 文件 | 用例 | 内容 |
|---|---|---|
| `packages/ui/test/browser/dark-review.test.tsx` | 19 | 主题根节点的文字色（含不带颜色类的 Icon）；`TintedImg`、`LayerImg` 的 tint 与开关（深浅、嵌套、双向选择器）；TabBar、Keyboard、绿卡单选、checkbox、Tag、Button、NavBar、Sheet 的夜间计算样式 |
| `packages/biz/test/browser/dark-review.test.tsx` | 6 | 会员券两个颜色；今日疯抢字形；叮咚特色商品图混合模式与示例衬底；商卡（7256:27749） |
| `packages/blocks/test/browser/dark-review.test.tsx` | 17 | 切图着色（「我的」页、骑手、提单页、灵魂菜谱、商详规格）；页签连接块；子卡光晕与品控溯源（底与标题字）；首页头部示例衬底；购物车、提单页、会员卡、分割线的夜间计算样式 |
| `packages/tokens/test/dark-review.test.ts` | 16 | 遮罩说明的证据；D4 的组件值与原始色的取值、依据、说明里的节点、darkSpecOverride；checkbox 与标签规则 |
| `tools/governance/test/seeds-phase6.test.ts` | +5 | 原始色分组（Minor 3）、遮罩证据（Minor 2）、保持原样的切图、按夜间稿偏离对照表的组件值、走查标注 |
| 三个包的 `screenshot-completeness.test.ts` | +286、+3 | 每个示例都有暗色基准；暗色名不撞浅色名 |
| ui/biz/blocks 的截图测试文件 | +286 | 暗色截图循环 |

### 对既有断言的改动（都没有放宽：名单、个数仍是精确比较；只删不加的一条都没有）

1. `packages/ui/test/browser/dark-runtime.test.tsx`、`packages/blocks/test/browser/dark-runtime.test.tsx`、`packages/page/test/browser/page-theme.test.tsx`（§1 #1）：
   半屏面板与会员卡的用例**新增**实际绘制顺序断言，原来的 `elementFromPoint`、z-index 比较原样保留；ui 选择器一致性用例**新增**反方向断言（§1 #4）。
2. `packages/tokens/test/dark-components.test.ts`：颜色类组件值 198 → 203（新增常量 `D4_ADDED` 钉住 5 个新组件值的浅色解析值，D2 的 197 个仍与 fixture 逐条比对、fixture 没改）；
   `.dark.json` 条数 `198 - 19` → `203 - 19`；依据计数 `{12, 70, 58, 39}` → `{12, 73, 58, 41}`；`SPEC_OVERRIDES` 加 6 条（14 → 20）；
   `TEXT_ON_BG` 加「会员券按钮文字 / 金色按钮底」一对，「键盘字 / 语义颜色卡片底」一对改成「键盘字 / keyboard.key-bg」（字母键底现在就是这个变量，旧的一对已经不是组件真正的底）；
   `LOW_CONTRAST` 3 组 → 1 组（会员券主色、键盘字两组 D4 已修，用例名写明）；处理方式 `{19, 53, 87, 39}` → `{19, 58, 85, 41}`；夜间变了的 90 → 100。
3. `packages/tokens/test/dark-mode.test.ts`：暗黑模式原始色 37 → 40。
4. `tools/figma/test/dark-palette.test.ts`：说明要写与最近原始色色差的不透明暗色原始色 29 → 30（加 `color.rank-gold.125`），小于合并阈值的名单不变。
5. `tools/governance/test/seeds-phase6.test.ts`：新原始色名单 37 → 40、摘要「37 个」→「40 个」；darkPalette 组件值 `12 + 70` → `12 + 73`、小标题「（70 个）」→「（73 个）」、摘要「70 个」→「73 个」；
   darkDerived 组件值按规则推出/推不出 `58、39` → `58、41`（标题 97 → 99 个）；对照表里有、故意没照表取的组件值 13 → 16 条（detail 16 → 19 行）；
   低对比度点名：`coupon-card.member-accent` 换成 `keyboard.key-bg`，并新增「列为推不出的 1 条」「D2 时另有两组，D4 已修」两个匹配（会员券主色已不是推不出）。
6. `tools/structure/test/fixtures/figma-verified-nodes.json`（数据）：新增 62 个节点，「说明」加一句 D4。

### RED → GREEN

先写测试、跑出失败，再实现（原始输出在 `red/`）：

| 文件 | RED |
|---|---|
| `red/01-d3-minor2-3.txt` | tokens 2 failed、governance 2 failed |
| `red/02-dark-baselines-missing.txt` | 截图完整性 ui 179、biz 34、blocks 73 failed（暗色基准都不存在） |
| `red/03-ui-dark-review.txt` | ui 10 failed（先放了只渲染 `<img>` 的 `TintedImg` 空实现，避免整个文件导入失败，逐条看到失败） |
| `red/04-tokens-dark-review.txt` | tokens 7 failed |
| `red/05-biz-dark-review.txt` | biz 4 failed |
| `red/06-blocks-dark-review.txt` | blocks 9 failed |
| `red/07-quality-title.txt` | 第二轮：品控标题字 tokens 1、blocks 1 failed |
| `red/08-checkbox.txt` | 第二轮：checkbox tokens 2、ui 2 failed |
| `red/09-key-components-ui.txt` | 重点组件：灰色标签底 1 failed（其余 18 条一写就通过——它们钉住的是已经与夜间稿一致的现状） |
| `red/10-walkthrough-evidence-revert.txt` | 走查标注的治理断言是先改摘要后补的测试；补完把摘要那一句临时删掉跑了一次，失败，再恢复 |

RED 之后我改过自己新写的两处断言（都是写错了，不是放宽）：biz 叮咚特色的混合模式断言原来查楼层里全部 `<img>`，标题字样切图本来就不混合，改成只查 4 张磁贴商品图（`alt` 是磁贴文案）；
blocks 切图着色原来按 `<img>` 的地址认切图，小的 SVG 在测试里内联成 `data:` 地址、地址里没有文件名，改成按单色图层的颜色逐个计数（每个楼层的颜色与个数精确相等，比原来更严）。

GREEN（`green-tests.txt`）：tokens、ui（含 179 + 179 张截图）、biz（34 + 34）、blocks（73 + 73）、page、governance、token-lint、figma（含覆盖率重算与提交的 coverage.json 一致）、
structure、文档站（含首屏预算 build-lazy、缩略图新鲜度）、export 全部通过；`pnpm -r typecheck` 通过；`pnpm lint:tokens` 540 个文件没有写死数值。
文档站的清单监听用例（`manifest-fields-plugin.test.ts`）在机器忙时第一次整包跑失败过一次，单独连跑 3 次都通过，之后整包跑通过（D2 记过同一个偶发）。

## 7. 浅色不变

- 浅色 286 张截图基准在默认比较器下全部通过，`git` 里没有改动的浅色 png。
- 严格比对（`strict-screenshots.txt`，做法同 D3）：浅色的 13 处 `toMatchScreenshot` 临时改成阈值 0、计入抗锯齿，整文件跑：与基准不一致的是同样 8 张、像素数逐张与 D3 记录的「D3 之前」「D3 之后」相同，
  其余 278 张逐像素相同——D4 碰过的底部导航 6 张、键盘 3 张、单选按钮 7 张、标签、优惠券 4 张、今日疯抢、叮咚特色、提单页地址与价格明细、骑手、商详摘要、一级页骨架 4 张都在其中。
  8 张里 D4 改过源文件的「我的」页头部、灵魂菜谱，又把源文件临时换回 `24b8587b` 跑一次，前后的实际渲染逐像素相同。
- 只用 `-t` 过滤跑「示例截图基准」时 menu、image-viewer 会多出焦点描边（输入模态停在键盘，与 D4 无关），整文件跑没有。
- 新组件值的浅色取值都等于组件原来用的颜色（`D4_ADDED` 钉住），`TintedImg` 在浅色下只多一个 `display:none` 节点。
- `pnpm tokens:coverage` 重算：99.5%（1810/1819），只差生成时间（`coverage.txt`，时间戳改动没有提交），例外 41 不变。

## 8. 导出与首屏预算

`export-bytes.md`：每页多 2,962–3,433 字节（tokens.css 的新组件值与改了夜间值的行、dark-only.css 两个开关、主题根节点文字色、TintedImg 与各楼层的单色图层脚本；没有新增图片），
首页 2,280,951 → 2,284,305 字节，余量 25,916 → **22,562 字节**。首屏预算（`apps/docs/test/build-lazy.test.ts`）通过。

## 9. 交给 D5 / 待设计负责人

- D5：文档站预览 iframe 写 `data-theme` 后，主题根节点的文字色规则（§3.1）也作用在 iframe 的根上；文档站外壳 `html[data-theme]` 被这条规则命中但 body 另有规则，预览接线时核对一次。
  D3 评审 Minor 6（设备容器 `isolation`）仍交 D5。暗色截图基准是组件级的；页面级（7 个页面）的暗色渲染与采样是 D5 的事。
- 待设计负责人（都在阶段 6 两条治理项里）：分割线 `#2D2D2D` 还是 `#515151`（对照表页的规则 vs 夜间稿与业务页走查标注）；半屏面板与弹窗底 `#1F1F1F` 还是 `#2D2D2D`、遮罩 50% 还是 60%；
  输入框底；背景图压暗 54%/60%/80%；键盘要不要出深色稿；会员卡、品控溯源、绿卡单选等推不出项先取的最接近一行；6 张保持原样的切图；横条 `#FFFFFF` vs `#F9F9F9`。

## 10. 疑虑

1. checkbox、灰色标签的夜间取值是 D2 的结果被 D4 改了：对照表所在页的配色说明（7256:27926、7256:28098、7256:28007、7256:27809）比对照表的中性灰行与「色差小于 2 归行」更具体，按「对照表与规则优先」改正，评审时请复核这一判断。
2. 业务页夜间稿上的走查标注（分割线、次按钮描边、提示条底 `#515151`，弹窗与输入框底 `#2D2D2D`，背景图 54%）与对照表页的规则不一致，按裁定没改取值，只写进治理项；如果设计负责人认的是标注，要改的设计变量不少。
3. 推不出项里有几条是「先取最接近一行」的选择：字母键底保持白、品控溯源标题字取品牌绿、「我的」页子卡光晕取 `#1F723C`、绿卡单选未选中取 `#8A650F` 40%——都标了推不出、写了理由，但都是没有设计稿依据的取值。
4. `TintedImg` 让浅色 DOM 每个切图多一个 `display:none` 节点，开关打开时固定是 `block`：只能用在块级切图上；以后有人把它用在行内图上，浅色布局会变。
5. 主题根节点的文字色规则命中所有写了 `data-theme` 的元素（含文档站外壳的 `html`），目前因为 body 另有规则没有影响，D5 改预览时要留意。
6. 计划里写的商卡夜间实例 7256:27710 实际是白天帧的商卡，D4 用成对的夜间商卡 7256:27749 核对。
7. 第二个提交的提交信息里节点数写的是 D4 在「暗黑模式」文件里的合计（61），那个提交实际加了 56 个；不能 amend，在这里更正。
8. 导出首页余量降到 22,562 字节（22 KB），D5 给查看器加深浅切换时要盯住。
9. `toast-basic` 的暗色基准在两次生成之间有一块 ≤3 级的抖动（浅色同一处也有），默认比较器下稳定；如果以后改成严格比较器会时好时坏。

## 11. 评审修复（`.superpowers/sdd/dark-mode/review-D4.md`，主会话裁定）

评审结论 Spec ❌、Needs fixes：Important 2、Minor 8。全部按裁定处理，推不出的进 `tokens.darkDerived`（经 CLI），没有新增设计变量。先写测试留 RED（`red-fix1/red.txt`：ui 4、biz 6、blocks 1、structure 1、governance 2、tokens 1 条失败），再改；示例颜色守卫的第二条（例外要写理由、例外过期报错）是登记搜索栏那处例外时一起加的，RED 时还没有。

| # | 问题 | 处理 |
|---|---|---|
| I1 | 底部导航「榜单」未选中图标夜间看不见（`#333333` 在 `#1F1F1F` 上约 1.4:1） | `rank.default` 加 `tint: OUTLINE`（纯单色切图，与其余未选中图标同类）；选中态线条与渐变画在同一张图里，保持原样。新断言：6-tab 示例夜间每个未选中 tab 都不显示原切图、单色图层与底部导航底的对比不低于 3:1（RED 时「榜单」失败）。`UNTINTED_ASSETS` 去掉 `rank-default.svg`，重新 seed 阶段 6；重录 `tab-bar-six-tab-dark` |
| I2 | 4 个示例、6 张暗色基准还是浅色衬底 | `today-frenzy`、`icon-grid` ×2、`product-info-list` 的 `#F5F5F5` 改成 `vars.color.bg.page`；`search-bar` ×2 的浅绿渐变代表首页头部背景，改成 `withImageDim(linear-gradient(#E8F5E9, 页面底))`——浅色这一层全透明、像素不变，夜间按「背景图叠加60%的黑色」压暗（`#E8F5E9` 设计变量里没有，登记为例外）。全仓扫一遍：另外两处 `#ffffff`（swiper、image-viewer 示例内容图 SVG 的字色）改用 `values.color.white`；新增守卫 `tools/structure/test/demo-colors.test.ts`：示例代码（去掉注释）里不许有十六进制颜色，例外要写理由、例外过期会报错。补「示例衬底跟随主题」断言 6 条，重录 6 张暗色基准 |
| M1 | 「免配送费」子卡夜间是 `#666666` 中灰块 | 白底画在切图里、没有夜间稿：进 `UNTINTED_ASSETS`（`tokens.darkDerived`） |
| M2 | 今日疯抢翻牌卡切图自带白底 | 同上，进 `UNTINTED_ASSETS` |
| M3 | 订单商品「不支持开发票」灰标签夜间 `#0C0C0C` | 自定义色调的底改用 `tag.bg-neutral-subtle`（浅色同值，夜间 `#2D2D2D`，与 Tag 灰标签同一条规则 7256:27809）；加断言，重录 `order-item-default-dark` |
| M4 | HomeIndicator 两个 light 示例、Squircle with-content 示例的衬底 | HomeIndicator 的衬底写 `data-theme="light"`（示例表示浅色页面，夜间仍是浅色页面上的黑横条）；Squircle 占位块放进 `bg-card` 容器（真实场景是卡片里的占位，浅色白卡像素不变，夜间分得开）。加断言，重录 3 张 |
| M5 | `TintedImg` 夜间丢有意义的 alt；内联 `display` 会压过开关 | 传了 alt 时夜间单色图层带 `role="img"` 与同样的 `aria-label`（alt 为空仍 `aria-hidden`），加断言；JSDoc 写明不要在 style 里写 display |
| M6 | `keyboard.key-secondary-bg` 说明写「浅色仍引用 color.bg.card」 | 改成「浅色写 color.white.1000，与原来引用的 color.bg.card 同值」；加断言 |
| M7 | 走查标注的 ✅ 没转述 | `tokens.darkDerived` 摘要写明 5862:21682、5834:21113、5834:21153、5834:23108、5834:21941 带 ✅（走查认为稿里已改），分割线一问的证据偏向 `#515151`，建议合入 main 之前请设计负责人先定「分割线夜间是 #2D2D2D 还是 #515151」；加断言 |
| M8 | `coupon-card.json` 无关的格式改动 | 按 `24b8587b` 的原文重写，只保留 D4 的改动（member-accent 的标签与说明、新增 member-use-text），渐变色标恢复单行写法；取值与 D4 第一轮相同 |

- 保持原样的切图 6 → 7 张（去掉 `rank-default.svg`，加 `subcard-delivery.png`、`flip-card.svg`）；`tokens.darkDerived` 摘要与 detail 随之改，阶段 6 重新 seed；阶段 1 名单不变（872）。
- 暗色基准重录 11 张（`screenshots/review-fix-sheet.jpg`：浅色 | 修前暗色 | 修后暗色），逐张看过：榜单图标 `#F9F9F9` 可见；4 个示例外圈变成页面底；搜索栏衬底从约 `#585D58` 渐到 `#0A0A0A`；HomeIndicator 两张是浅色页面上的黑横条；Squircle 占位块在卡片底上可见；订单商品灰标签 `#2D2D2D`。其余 275 张暗色基准与 286 张浅色基准在默认比较器下都通过。
- 浅色严格比对（`review-fix-gates.txt`）：整文件跑，与基准不一致的仍是同样 8 张、像素数逐张相同，本轮碰过的浅色基准都逐像素相同。
- 测试改动：ui +4、biz +6、blocks +1、tokens +1、structure 新文件 2 条，都是新增；改了已有断言的只有 `seeds-phase6.test.ts` 的「保持原样的切图」一条（D4 第一轮写的）：名单去掉 `rank-default.svg`、加 `flip-card.svg` 与 `subcard-delivery.png`，摘要的「6 张」改「7 张」，仍是精确相等；同一条里新加两条正则（带 ✅ 的 5 个节点、「合入 main 之前」先定分割线）。没有删或放宽任何断言。
- 缩略图：`pnpm docs:thumbnails` 重新生成，5 个示例的源码哈希变了，95 张 webp 逐字节不变。
- 门禁：tokens 389、ui 2105（含 179 + 179 张截图）、biz 454（34 + 34）、blocks 1350（73 + 73）、page 473、governance 118、token-lint 125、figma 346、structure 1376、文档站 1272、export 81 都通过；`pnpm -r typecheck` 通过；`pnpm lint:tokens` 没有写死数值；`governance check --phase 0..6` 没有漂移；覆盖率 1810/1819、例外 41 不变（第一次整包跑时 structure、docs 各有 1 条失败：一条是新测试名里的「3:1」被节点守卫当成节点、已改名；一条是文档站清单监听用例的偶发失败，单独连跑 3 次都通过，见 `review-fix-gates.txt`）。
- 导出每页比 D4 第一轮多 47–55 字节（`TintedImg` 的 alt 处理、榜单着色、订单商品色调），首页 2,284,305 → 2,284,360 字节，余量 **22,507 字节**。

疑虑（本轮）：
1. 搜索栏示例衬底夜间按「背景图叠加60%的黑色」压暗后，顶端仍是约 `#585D58` 的灰绿，比页面底亮；如果评审认为示例衬底应该直接是页面底，要放弃浅色逐像素相同（`#E8F5E9` 没有设计变量）。
2. 「免配送费」子卡底图与今日疯抢翻牌卡夜间仍是亮块，只能等设计负责人给透明底或夜间版切图。
3. 示例颜色守卫只查十六进制；`rgb()` 写法与 `values` 里的固定颜色不在守卫范围里（HomeIndicator 示例改用 `data-theme="light"`，首页头部示例的固定深色是 D4 第一轮有意为之）。
