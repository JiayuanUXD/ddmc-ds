# 组件暗黑模式 D3：运行时——主题入口、16% 黑蒙层、背景图 60% 黑、系统组件变体、图标

> 2026-10-13 补注（组件暗黑模式整体评审 Minor 6）：文中标「未经 API 核对」的节点号，已提交的证据里没有它们的 API 读数，没有登记进已核对节点清单 `tools/structure/test/fixtures/figma-verified-nodes.json`；引用它们的说法以标注原文与截图为准。

- 计划：`docs/superpowers/plans/2026-10-09-dark-mode.md`（Spec、Global Constraints、D3、Review Focus）；主会话补充说明 `.superpowers/sdd/dark-mode/D3-notes.md`（裁定 1–7）。
- 分支 `feat/dark-mode`，工作树 `.claude/worktrees/dark-mode`，起点 `6717163d`。
- 提交：`f419075b`（实现与测试），本报告与证据所在的 docs 提交。
- 状态：**完成，待评审**。D3 的门禁全部通过；浅色 286 张截图基准一张没变（默认比较器与阈值 0 的严格比较器都比过）；覆盖率 1810/1819、例外 41 不变；
  导出每页多 1,802–2,077 字节，首页余量 25,916 字节（25 KB）。没有派子代理。

## 1. 设计依据的核对

用 Figma API 读 `J8ggVhfJYKHceGctw21hOo`（令牌只经环境变量从工作树 `.env.local` 读，只发往 api.figma.com，没有打印、记录、提交）。
页面节点树用的是 D2 当天从 API 读下来的 16 个页面（D2 的 15 个加 D1 的「我的-收藏（rn）」，本会话 scratchpad 里的缓存），报告与设计变量说明里写到的 18 个节点又逐个重新读了一遍取值（`figma/nodes.md`），
新出现的 17 个登记进 `tools/structure/test/fixtures/figma-verified-nodes.json`（basis=figma-api，「说明」加了一句 D3）。

读出来的结论（证据：`figma/global-mask.md`、`figma/image-masks.md`、`figma/nodes.md`）：

1. **全局遮罩**：夜间帧最后一个图层「全局遮罩」，`#000000` 16%，绑定 Figma 变量 `VariableID:925:41287`；白天帧（8166:44827）同一个图层同一个变量是 0%。
   色板对比 7768:8368「全局遮罩」白天 0% → 夜间 16%。分类页打开底部弹框的夜间帧 2102:33254 自下而上是：页面 → 弹框遮罩 2102:33452 → 底部弹框 2102:33453 →
   全局遮罩 2102:33468——**全局遮罩盖在半屏面板与它的遮罩之上**（裁定 2 要求核对的层叠顺序）。16 个页面里读到 33 个夜间帧的全局遮罩（16%），只有「火锅」帧 2102:58015 的底部导航画在全局遮罩之上，其余都是屏帧的最后一个图层。
2. **背景图蒙层**：色板对比 7768:8352「页面背景图蒙层」白天 0% → 夜间 60%，变量 `VariableID:481:35974` 绑定在首页「背景图」上的蒙版（夜间 1119:36097、slogan 两帧 60%，白天 8166:44225 是 0%）。
   **商品图片蒙层** 7768:8360 白天、夜间都是 0%，变量 `VariableID:479:35718` 绑定在商卡商品图、横幅标签位、分类页商品图，以及**首页 banner**（1119:32134，357×195）上——内容图片不压暗。
3. 不绑定变量的背景叠黑比例不统一：提单页渐变页头 6105:5784 54%、购物车页头光晕 3767:43134 54%、商详绿卡栏 1017:13768 70%、分类页头部 514:43092 80%；
   最新的「首页-新版」夜间帧 1119:29244 的头图上只叠了 16%（未绑定变量的「首页蒙层」组），与「首页-旧版」、slogan 两帧的 60% 不一致。
4. 状态栏：夜间帧 2315:25787 的时间、信号、电池都是 `#F9F9F9`（与主要文字夜间值相同）。横条：夜间帧 2102:33438、1119:30010 都是 `#F9F9F9`；对照表是 `#000000 → #FFFFFF`。
5. 半屏面板夜间：弹框遮罩是黑色、图层不透明度 0.6（D1 的 `color.overlay.mask` 夜间暂取 50%），面板底 `#2D2D2D`（Sheet 用的卡片底夜间是 `#1F1F1F`）——新证据，见 §9、§10。
6. 图标：商详评价区点赞图标 3210:6761 夜间描边 `#F9F9F9`（单色图标走 currentColor 即可）；点赞后的切图 3210:6822 是橙色渐变、中间一道镂空。
   底部导航的图标（2102:33436）夜间线条与填充是 `#F9F9F9`、选中的绿色渐变块不变。
7. 分类页有一句标注（2308:60006（未经 API 核对））「当头部配置氛围图时，顶部区域屏蔽暗黑模式」——说的是运营配置的氛围图；现有组件没有这个参数，没有实现，记在 §9。

## 2. 主题入口（裁定 1）

- `DeviceProvider` 加可选 `theme?: 'light' | 'dark'`，写到「手机框」容器（页面根节点）的 `data-theme`；不传就不写这个属性——跟随系统，或由宿主外层的 `data-theme` 决定。
  浮层（半屏面板、弹窗、轻提示）挂在这个容器里，跟着一起变。组件只认 CSS 变量，没有 React 上下文。
- `PageView` 加同名 `theme`，原样交给 `DeviceProvider`。页面配置（`page.json`）不加主题字段，`packages/page/README.md` 新增「主题」一节写明（文档站预览与导出的接线在 D5）。
- 测试：`packages/ui/test/browser/dark-runtime.test.tsx`（`theme="dark"` 写属性且里面的页面底是 `#0C0C0C`；`light` 写属性；不传不写）、
  `packages/page/test/browser/page-theme.test.tsx`（真实页面 cart、home、product-detail 走一遍）。

## 3. 整屏 16% 黑蒙层（裁定 2）

**做法**：页面骨架请求、设备容器统一画一层。

- `@ddmc-ds/ui` 新增 `NightDim`（`packages/ui/src/device/dims.tsx`）。一级页、二级页骨架在根节点最后放一个，半屏面板骨架在 `<Sheet>` 旁边放一个。
- 在 `DeviceProvider` 里（页面渲染器 `PageView`、半屏面板示例）：`NightDim` 向设备容器请求（计数，与滚动锁同一种写法，`night-dim-host.ts`），自己不渲染节点；
  `DeviceProvider` 只要有请求就在容器里画**一层**——设备容器的直接子节点、`absolute inset-0` 铺满整个手机框（状态栏到横条）、层级 `z.night-dim`（400）。
  页面骨架与打开的半屏面板同时请求也只有一层，骨架全部卸载后跟着去掉。
- 不在 `DeviceProvider` 里（骨架示例单独渲染，文档站与截图测试都这样用）：`NightDim` 就地画一层，铺满骨架根节点（根节点是 `relative`）。
- 这一层：`pointer-events: none`（下面的按钮照样点得到）、`aria-hidden="true"`、没有内容与 tabindex；颜色 `bg-overlay-night-dim`（`color.overlay.night-dim`：浅色全透明、夜间黑色 16%）。

**为什么由设备容器统一画、层级比轻提示还高**：夜间稿里全局遮罩是屏帧最上面的图层，盖住半屏面板与弹框遮罩（§1 第 1 条）。如果每个骨架各画一层，打开半屏面板时页面区域会被压两次 16%。
统一画一层、放在最上面，每个像素只压暗一次，面板、遮罩、轻提示都在它下面，与设计稿一致；黑色叠层的效果是相乘，顺序本身不改变颜色。

**浅色下不渲染**（裁定 2「优先不渲染，用 CSS 让它只在暗色下 display:block」）：显示开关是一个 CSS 变量 `--ddmc-dark-only-display`（`packages/ui/src/device/dark-only.css`），
三条规则与 `tokens.css` 的组件与语义深色块、跟随系统块、显式浅色块用同一组选择器；`.ddmc-dark-only { display: var(--ddmc-dark-only-display, none) }`。
自定义属性按 DOM 继承，所以与颜色变量的层叠方式完全相同：显式 `dark` 显示、跟随系统、显式 `light` 压住系统深色、嵌套的 `data-theme` 管自己的子树（就近的说了算）。不读 JS。
为什么不是设计变量：`display` 的 `none`/`block` 不是设计取值，放进设计变量会进 Figma 回写、文档站「设计变量」栏目也没有对应的类别；
两边选择器一致由测试钉住（见 §7），以后构建脚本改了主题选择器，这条测试会失败。颜色本身浅色也是全透明，开关之外多一道保险。

## 4. 背景图 60% 黑（裁定 3）

颜色 `color.overlay.image-dim`（浅色全透明、夜间黑色 60%，规则「背景图叠加60%的黑色」，色板对比 7768:8352）。两种叠法：

- 背景是 `<img>`：图后面放 `ImageDim`（`absolute inset-0`、不接收指针、`aria-hidden`、浅色下不渲染），文档顺序在底图之后、内容之前。
- 背景是 CSS 渐变：`withImageDim(background)` 在背景最上面多叠一层纯色（`linear-gradient(var(--color-overlay-image-dim), var(--color-overlay-image-dim))`），
  不加元素、不改层叠与布局；浅色这一层全透明，像素不变。

| 位置 | 背景 | 做法 | 夜间稿 |
|---|---|---|---|
| 一级页骨架 `heroImage`（首页头图） | 图片 + 黑色渐变遮罩 | 遮罩后面放 `ImageDim` | 首页-旧版、slogan 两帧「背景图」上的蒙版 60%（绑定背景图蒙层变量）；首页-新版只叠 16%（§10） |
| 二级页骨架 `headerBackdrop`（提单页渐变页头） | 渐变（品牌绿 → 页面底） | `withImageDim` | 提单页 6105:5784 54% |
| 分类页头部 `CategoryHeader` | 渐变（淡绿 → 淡粉） | `withImageDim` | 分类页 514:43092 80% |
| 「我的」页头部顶栏光晕 | 两层径向渐变 | `withImageDim` | 没有「我的」页夜间稿；购物车页头同类光晕 3767:43134 54% |
| 「我的」页会员卡底图 | 图片（深绿卡面） | 底图后面放 `ImageDim`（圆角同卡片） | 没有；商详绿卡栏 1017:13768 70% |
| 「我的」页「免配送费」子卡底图 | 图片（浅色） | 底图后面放 `ImageDim` | 没有 |

**不叠**：商品图、商品主图（`ProductGallery`）、首页 banner（`HomeBanner`）、广告位（`AdSlot`）、灵魂菜谱封面等内容图片——色板对比「商品图片蒙层」夜间 0%，
首页 banner 上的蒙层 1119:32134 绑定的正是商品图片蒙层变量；商详心智腰封（`MindBelt`）的绿色底在夜间稿 2835:7906（未经 API 核对） 里不变；子卡 1、2 的底（卡片底 + 浅绿光晕）不是背景图。
补充说明里举的「广告位底图」按这条设计稿证据没有压暗（§10）；广告位默认图是整块白底卡片，夜间是一块白卡，交 D4（`assets-inventory.md` B 类）。

夜间稿里叠黑比例不统一（54%–80%），统一按对照表规则取 60%，写在 `color.overlay.image-dim` 的夜间说明里，治理项 `tokens.darkDerived` 摘要点出。

## 5. 状态栏、横条、图标（裁定 4、5）

**StatusBar**：不需要改代码。`theme="dark"`（浅色页面用的深色字）取 `color.text.primary`，暗黑模式下自动是 `#F9F9F9`，与夜间稿 2315:25787 相同——
一级页骨架的 `statusBarTheme` 默认、二级页标准页头这些「页面没有主动指定」的状态栏因此跟随主题。`theme="light"`（也是不传时的默认）取 `color.text.inverse`，两种模式都是白色，
首页头部、沉浸式页头、渐变页头这些叠在头图与品牌色上的状态栏保持原样（裁定 4「强制浅色状态栏的保持原样」）。灵动岛两种模式都是纯黑。`status-bar/rules.md` 加「暗黑模式」一节。

**HomeIndicator**：不传 `mode` 时跟随页面主题。新组件值 `home-indicator.bar-color`：浅色引用 `bar-color-light`（黑），夜间引用 `bar-color-dark`（白），由 `tokens.css` 的主题块切换。
依据按对照表 `#000000 → #FFFFFF`（spec）；夜间稿横条是 `#F9F9F9`，用 `darkDesignOverride`（`2102:33438 #F9F9F9`）记成反向证据，治理项 `tokens.darkPalette` 单独点名。
显式传 `light`/`dark` 是页面主动指定，两种模式都不变。底部导航（`TabBar`）里的横条由 `mode="light"` 改成不传；二级页骨架本来就不传；键盘（浅色系统键盘，暗黑模式也保持浅色）保持 `mode="light"`。
契约的 `mode` 说明、`light` 变体与示例的「（默认）」字样、`rules.md` 随之改。

**Icon**：`<Icon>` 把 SVG 里的十六进制 fill/stroke 换成 `currentColor`，颜色来自 `icon-*`/`text-*` 背后的语义颜色，暗黑模式下跟着变（`icon-primary` 夜间 `#F9F9F9`，与夜间稿 3210:6761 相同）。
`packages/ui/test/icon-dark.test.tsx` 逐个渲染 207 个图标 × 4 个尺寸，去掉 `<mask>` 里定义遮罩形状的颜色、只有填充却围不出面积的线段（`like`、`Dislike` 里那段 white），
换完仍写死、又看得见的颜色只有 **`like-filled`、`Dislike-filled` 大拇指中间那道 white 描边**（4 个尺寸）。Figma 里没有它们的夜间版（点赞后的切图 3210:6822 是橙色渐变 + 镂空），
组件里也没有用到，保留原样；`tools/governance/src/seeds-phase6.ts` 扫同一个目录，把它们列进 `tokens.darkDerived`（detail 两行 `[写死颜色的图标]`，摘要点名）。`icon/rules.md` 加「暗黑模式」一节。

组件里直接 `<img>` 的切图（底部导航图标、「我的」页设置与通知图标、骑手联系图标、提单页箭头等）颜色画在图片里，属于 D4 的组件核对，D3 不改，清单见 `assets-inventory.md`。
其中底部导航有夜间稿，但复制夜间版切图约 52 KB，超过导出首页余量；建议 D4 用 CSS mask + `color.icon.primary`，不增加字节（§9）。

## 6. 设计变量与治理

| 设计变量 | 层级 | 浅色 | 夜间 | 依据 |
|---|---|---|---|---|
| `color.neutral.1000-a0` | 原始色 | `rgba(0,0,0,0)` | — | 浅色取值用的全透明黑（说明不写暗黑模式文件，浅色源文件可以引用） |
| `color.neutral.1000-a16` | 原始色 | `rgba(0,0,0,0.16)` | — | 暗色原始色（说明写 Figma 节点与 `tokens.darkPalette`），只给夜间取值用 |
| `color.neutral.1000-a60` | 原始色 | `rgba(0,0,0,0.6)` | — | 同上 |
| `color.overlay.night-dim` 遮罩·夜间整屏蒙层 | 语义颜色 | 全透明 | 黑色 16% | rule：对照表标题「配色方案(适用于全局叠加16%#000000）」；色板对比 7768:8368 |
| `color.overlay.image-dim` 遮罩·背景图压暗 | 语义颜色 | 全透明 | 黑色 60% | rule：规则「背景图叠加60%的黑色」；色板对比 7768:8352 |
| `z.night-dim` 层级·夜间整屏蒙层 | 语义 | 400 | — | 比 `z.toast`（300）高；夜间帧 2102:33254 全局遮罩在弹框之上 |
| `home-indicator.bar-color` 横条·跟随页面主题的横条颜色 | 组件值 | 引用 `bar-color-light`（`#000000`） | 引用 `bar-color-dark`（`#FFFFFF`） | spec：`#000000 → #FFFFFF`；反向证据夜间稿 `#F9F9F9` |

两个遮罩的依据标 `rule`：对照表里没有它们的白天取值（白天全透明），夜间值来自对照表写明的规则；色板对比的两行与之一致，按「对照表与规则优先」写成佐证。
`theme.css` 多了 `bg-/text-/border-overlay-night-dim`、`…-image-dim` 与 `z-night-dim` 工具类；`tokens.css` 多 13 行；`:root` 与「去掉全部 `*.dark.json` 再构建」逐字节相同（D1 的结构性守卫照常通过）。
`packages/tokens/README.md` 加「运行时用到的设计变量（组件暗黑模式 D3）」一节，语义颜色与组件值的计数随之改。

治理（只经 CLI）：

- `tools/governance/src/seeds-phase6.ts`：`tokens.darkPalette` 摘要里金色描边那一句改成按取值挑（原来按「spec 且有反向证据」挑，会把横条混进「按对照表取 #735520」），横条单独一句；
  `tokens.darkDerived` detail 末尾加 `[写死颜色的图标]` 两行（扫描 `packages/ui/src/icon/svg`），摘要加夜间专用图层与写死颜色的图标两句。
- `pnpm governance seed --phase 1`：`tokens.provisional` 名单 856 → 863（3 个原始色、2 个语义颜色、1 个层级、1 个组件值）；`pnpm governance seed --phase 6`：两项的 summary、detail、digest 变了。
- `pnpm governance check --phase 0..6`：阶段 0–3 是原有的待确认项，4、5 没有，6 是 2 条，都没有漂移提示（`governance-check.txt`）；`repo-drift.test.ts` 通过。

## 7. 测试

### 新增

| 文件 | 用例 | 内容 |
|---|---|---|
| `packages/tokens/test/dark-runtime.test.ts` | 9 | 两个遮罩的浅色/夜间取值、别名、标签、依据与说明里的节点；三个原始色（`a0` 说明不写暗黑模式文件）；`z.night-dim` 比所有层级高；横条颜色的取值、依据与反向证据；`tokens.css` 四块里的行；`theme.css` 的三个工具类 |
| `packages/ui/test/icon-dark.test.tsx` | 3 | 207 个图标 × 4 个尺寸换完 currentColor 后仍写死、看得见的颜色名单（只有 like-filled、Dislike-filled）；扫描规则自测；十六进制颜色全部换掉 |
| `packages/ui/test/browser/dark-runtime.test.tsx` | 29 | 开关与 tokens.css 选择器一致；独立 iframe 里系统浅/深 × 不写/light/dark × 嵌套的 11 种组合；DeviceProvider 的 theme；蒙层只画一层、铺满设备、16% 黑、层级、不接收指针、aria-hidden、浅色不渲染、撤掉请求后去掉、没有 DeviceProvider 时就地画、elementFromPoint 与真实点击穿透、盖在半屏面板与遮罩之上且关闭按钮点得到；ImageDim、withImageDim 的深浅取值；StatusBar 三种写法、HomeIndicator 跟随与显式、TabBar 横条、Icon 的 currentColor 深浅取值 |
| `packages/blocks/test/browser/dark-runtime.test.tsx` | 18 | 一级页（首页、分类）、二级页（默认、渐变页头）示例单独渲染时蒙层在根节点里、铺满、16%，浅色不渲染；放进 DeviceProvider 时由设备容器画一层；半屏面板示例的蒙层盖在面板之上、关闭按钮点得到；底部导航不被挡；头图、渐变页头、分类页头部、「我的」页光晕与两张底图的压暗；banner、广告位、商品主图不压暗；骨架里的状态栏与横条颜色 |
| `packages/page/test/browser/page-theme.test.tsx` | 4 | PageView 的 theme 三种写法；商详「查看优惠券」状态下仍只有一层蒙层、盖在面板与遮罩之上、关闭按钮点得到、关掉后蒙层还在 |
| `tools/governance/test/seeds-phase6.test.ts` | +2 | 横条一行与摘要点名（不混进金色描边那一句）；写死颜色的图标两行与摘要 |

### 对既有断言的改动（都没有放宽：名单、个数仍是精确比较）

1. `packages/tokens/test/dark-mode.test.ts`
   - 预期表 `EXPECTED` 加 `color.overlay.night-dim`、`color.overlay.image-dim` 两行（rule，`rgba(0,0,0,0.16)`、`rgba(0,0,0,0.6)`）；
   - 「color.light.json 里的 51 个语义颜色（43 个颜色）」→ 53 个（45 个颜色），`light.size` 51 → 53；
   - 依据计数 `[32, 12, 7]` → `[32, 14, 7]`；
   - 「暗色原始色只给夜间取值用」的暗黑模式原始色个数 35 → 37。
2. `packages/tokens/test/dark-components.test.ts`
   - 「颜色类组件值共 197 个、与 fixture 逐条相同」→ 198 个：新增常量 `D3_ADDED`（`home-indicator.bar-color` 的浅色解析值 `#000000`），
     名单改为 fixture 的 197 个加 `D3_ADDED` 精确相等，fixture 那 197 个仍逐条比对 D2 之前的浅色解析值（fixture 文件没改）；
   - `.dark.json` 条数 `197 - 19` → `198 - 19`；依据计数 spec 11 → 12；处理方式「新增夜间取值」52 → 53；夜间变了的组件值 89 → 90；
   - `DESIGN_OVERRIDES` 加 `home-indicator.bar-color: '2102:33438 #F9F9F9'`，名单 6 → 7 条。
3. `tools/governance/test/seeds-phase6.test.ts`
   - 新原始色名单加 `color.neutral.1000-a16`、`a60`（35 → 37），摘要「35 个」→「37 个」；
   - 按规则推出的语义颜色名单加两个遮罩，标题「19 个语义颜色（12、7）」→「21 个（14、7）」，摘要正则「语义颜色按规则推出 12 个」→「14 个」；
   - darkPalette 的组件值 `11 + 70` → `12 + 70`，小标题正则「（43 个，语义颜色 32、组件值 11）」→「（44 个，语义颜色 32、组件值 12）」。
4. `tools/structure/test/fixtures/figma-verified-nodes.json`（数据）：新增 17 个节点，「说明」加一句 D3。

### RED → GREEN

先写测试、跑出失败，再实现。原始输出在 `red/`：

| 范围 | RED |
|---|---|
| tokens（dark-runtime + dark-mode + dark-components） | 23 failed：新变量都不存在；53 个语义颜色、计数、原始色 37 个、198 个组件值等 |
| governance seeds-phase6 | 5 failed |
| ui 浏览器 dark-runtime | 整个文件加载失败（`dark-only.css` 与 `NightDim` 等导出还不存在） |
| blocks 浏览器 dark-runtime | 17 failed |
| page 浏览器 page-theme | 4 failed（没有 `data-theme`、没有蒙层） |

RED 时就通过的守卫：`icon-dark.test.tsx` 3 条（Icon 本来就换成 currentColor，名单是现状）、blocks 的「内容图片不压暗」1 条。失败截图（`__screenshots__` 下的 `-N.png` 与 `.vitest-attachments`）跑完即删。

GREEN（`green-tests.txt`）：tokens 371、ui 1723（含 179 张截图基准）、biz 373（34 张）、blocks 1185（73 张）、page 473、governance 113、token-lint 125、
figma 346（含覆盖率重算与提交的 coverage.json 一致）、structure 1374、文档站 1272（含首屏预算 build-lazy）、export 81 全部通过；`pnpm -r typecheck` 12 个包通过；
`pnpm lint:tokens` 540 个文件没有写死数值。

### 浅色不变

- 286 张截图基准（ui 179、biz 34、blocks 73）全部通过，`git status` 没有改动或新增的 png。
- 默认比较器（pixelmatch，阈值 0.1、不计抗锯齿像素）之外又做了严格比对（`strict-screenshots.txt`）：临时把全部 13 处 `toMatchScreenshot` 改成阈值 0、计入抗锯齿像素，
  D3 之前（同一工作树临时换回 `6717163d` 的源文件与产物）与之后各跑一次：都是同样 8 张与基准有既有差别、像素数逐张相同（如「我的」页头部前后都是 80 个像素），
  其余 278 张逐像素相同。测试文件随后换回，没有提交。
- 浅色下：蒙层与背景图压暗元素 `display: none`；渐变上的压暗层颜色全透明；横条不传 `mode` 时解析为 `#000000`，与原来引用的 `bar-color-light` 相同。
- `pnpm tokens:coverage` 重算：99.5%（1810/1819），只差生成时间一行（`coverage.txt`，时间戳改动没有提交），例外 41 不变。

## 8. 导出与首屏预算

`export-bytes.md`：动手前在 `6717163d` 上跑一次 `pnpm export`，改完再跑一次，逐页比字节。

| 页面 | D3 之前 | D3 之后 | 变化 | 余量 |
|---|---|---|---|---|
| home.html | 2,279,092 | 2,280,951 | **+1,859** | 25,916 字节（25 KB） |
| category.html | 1,587,537 | 1,589,556 | +2,019 | 700 KB |
| profile.html | 1,084,955 | 1,087,032 | +2,077 | 1191 KB |
| cart.html | 894,281 | 896,140 | +1,859 | 1377 KB |
| product-detail.html | 1,148,193 | 1,149,995 | +1,802 | 1129 KB |
| order-detail.html | 933,329 | 935,131 | +1,802 | 1339 KB |
| checkout.html | 641,293 | 643,095 | +1,802 | 1624 KB |

增加的是 `tokens.css` 的 13 行、三个工具类与开关规则、`DeviceProvider`/`NightDim`/`ImageDim`/`HomeIndicator` 的脚本。首屏预算（`apps/docs/test/build-lazy.test.ts`）通过。

## 9. 交给 D4 / D5 的事项

- **D4 底部导航图标**：切图颜色画在图片里（`#1A1A1A`），夜间会看不见；夜间稿 2102:33436 是 `#F9F9F9`。复制夜间版约 52 KB，超过首页余量；
  建议保留原切图当 CSS `mask-image`、背景取 `color.icon.primary`（浅色与切图同色，夜间与夜间稿同色），不增加字节，浅色基准要逐像素核对。其余切图见 `assets-inventory.md`（A 类 11 组、B 类 4 组）。
- **D4 半屏面板**：夜间稿面板底 `#2D2D2D`（Sheet 用卡片底 `#1F1F1F`）、弹框遮罩 60%（`color.overlay.mask` 夜间暂取 50%，D1 的推不出项）——两条新证据。
- **D4 截图**：骨架示例单独渲染时蒙层画在骨架根节点里，暗色截图基准会带上 16% 蒙层；组件示例没有蒙层（只有页面骨架加）。
- **D4 其它**：广告位默认图是白卡；「我的」页子卡 1、2 的浅绿光晕（D2 推不出）；首页-新版头图夜间稿只叠 16%。
- **D5**：`PageView` 的 `theme` 已就绪，文档站预览 iframe 与导出查看器写主题即可；`renderRealPage` 可以直接把 `theme` 传给 `PageView`。
  分类页标注「头部配置氛围图时顶部区域屏蔽暗黑模式」没有对应参数，D5 或设计负责人决定要不要做。导出首页余量 25 KB。

## 10. 疑虑

1. 背景图压暗统一按规则取 60%，夜间稿各处是 54%–80%（分类页头部 80% 差得最明显），已写进 `tokens.darkDerived` 等设计负责人定。
2. 首页-新版夜间帧的头图只叠了 16%，与首页-旧版、slogan 帧绑定变量的 60% 不一致，按规则与变量取了 60%。
3. 广告位按 banner 的「商品图片蒙层 0%」证据没有压暗，与补充说明举的「广告位底图」例子不同。
4. 横条跟随主题时夜间按对照表取 `#FFFFFF`，夜间稿是 `#F9F9F9`，已记反向证据。
5. 整屏蒙层层级 400 在设备容器外也生效（设备容器不建层叠上下文，与半屏面板、轻提示一样），宿主若有盖在手机框上、层级低于 400 的元素会被一起压暗，D5 接线时留意。
6. 显示开关在 `packages/ui` 的 CSS 里重复了 `tokens.css` 的三个主题选择器，靠测试保持一致；以后改构建脚本的主题选择器要两边一起改。
7. 底部导航等图片切图图标在暗黑模式下看不见，D3 因字节预算没换，交 D4。
8. 半屏面板夜间稿的遮罩 60%、面板底 `#2D2D2D` 与现有取值不同，是给设计负责人与 D4 的新证据。
9. `like-filled`、`Dislike-filled` 的白色描边夜间不变，组件没用到，保留并列进 `tokens.darkDerived`。
