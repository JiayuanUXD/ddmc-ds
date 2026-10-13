# 组件暗黑模式 D5：页面、文档站与导出

> 2026-10-13 补注（组件暗黑模式整体评审 Minor 6）：文中标「未经 API 核对」的节点号，已提交的证据里没有它们的 API 读数，没有登记进已核对节点清单 `tools/structure/test/fixtures/figma-verified-nodes.json`；引用它们的说法以标注原文与截图为准。

- 计划：`docs/superpowers/plans/2026-10-09-dark-mode.md`（Spec、Global Constraints、D5、Review Focus）；主会话补充说明 `.superpowers/sdd/dark-mode/D5-notes.md`（现状与交接点、裁定 1–6）。
- 分支 `feat/dark-mode`，工作树 `.claude/worktrees/dark-mode`，起点 `87c69d51`。没有在主检出 `/Users/liujiayuan/App/ddmc-ds` 里运行任何命令。没有派子代理。没有用 Figma（D5 不需要新的设计稿取值）。
- 提交：
  - `d2d2eab8` test(page)：7 个真实页面的暗色渲染、采样与 7 张整页暗色截图基准（裁定 1）；
  - `1c7a33e8` feat(docs,tokens)：文档站预览跟随站点深浅色、设备画布跟随主题、设计变量取值按主题、暗色缩略图与生成记录（裁定 2）；
  - `2fa48c9b` feat(export,docs)：导出查看器的主题三态、只内联用到的 CSS 变量、只在暗黑模式下加的 isolation（裁定 3、D3 评审 Minor 6）；
  - `1cbb4648` test(docs)：清单监听用例偶发失败的根因与修法（裁定 5）；
  - `b97b12c8` test(export)：一处 `expect.poll` 的类型错误（断言不变）；
  - `dba47bc9` test(docs)：总览「按主题只请求一套缩略图」的用例改按请求发起时间筛（第一次全量跑时发现，见 §8）；
  - 本报告与证据所在的 docs 提交。
- 状态：**完成，待评审**。门禁见 §8；浅色外观不变（§7）；覆盖率 1810/1819、例外 41 不变；首屏预算通过；导出 7 页都在 2253 KB 以内，首页余量 22,443 字节。

一行数：页面暗色截图基准 **7 张**；导出每页字节见 §4；总览页缩略图浅色一套 **2,323,932 字节**、暗色一套 **2,238,742 字节**（各 95 张，按主题只加载一套）。

## 1. 7 个页面在暗黑模式下（裁定 1，`d2d2eab8`）

- `renderRealPage(pageId, state?, { theme })`（`packages/page/test/browser/real-page.tsx`）：第三个参数原样交给 `PageView` 的 `theme`，写到页面根节点（设备容器）的 `data-theme`；`renderPageConfig` 同样加了这个参数。
- `packages/page/test/browser/page-dark.test.tsx`，每页 3 条（共 21 条，另 1 条钉住真实页面恰好是这 7 个）：
  1. 设备容器 `data-theme="dark"`；页面骨架根节点底色 `rgb(12, 12, 12)`（`color.bg.page` → `color.neutral.950` `#0C0C0C`）；整屏蒙层在设备容器里恰好一层、`display: block`、`rgba(0, 0, 0, 0.16)`、`pointer-events: none`、矩形与设备框完全相同；
  2. 采样没有浅色残留（判据见下）；
  3. 整页暗色截图基准（第一屏），基准名 `page-<id>-dark`，在 `packages/page/test/browser/__screenshots__/page-dark.test.tsx/`。页面级原来没有浅色截图基准，D5 也不加浅色的。
- 联系表：`screenshots/pages-dark-baselines.jpg`（首页、分类、购物车、我的、商详、订单详情、提单页）。逐张看过：都是页面底 #0C0C0C 上的卡片底 #1F1F1F，文字浅色；
  订单详情的广告位占位图、「我的」页「免配送费」子卡底图仍是亮块——它们是 D4 列进 `tokens.darkDerived` 的保持原样的切图（等设计负责人给夜间版）。

### 采样判据（`packages/page/test/browser/dark-sampling.ts` 顶部写全）

1. 对设备容器截图（16% 蒙层也在里面），连续两张一模一样才用；在设备框里取 5 列 × 8 行 = 40 个格点（每格中心）。第一屏取一次，把页面骨架的滚动容器滚到底再取一次（最后一屏），每页 80 个点。
2. 每个格点取以它为中心 21 × 21 像素的小块，出现次数最多的颜色当这一点的底色（文字笔画占少数）。
3. 底色的相对亮度（WCAG 2）≤ 0.4 的点算暗、通过。0.4 的由来：夜间最亮的底色 #5C5C5C 叠完蒙层约 0.07；浅色的白卡片、#F5F5F5 叠完是 0.67、0.61，#CCCCCC 叠完是 0.41。
4. 亮于阈值的点要说得出来源：在小块里离中心最近、正好是这个底色的像素上，用 `elementsFromPoint`（临时让所有元素接收指针）从上往下找——蒙层与背景图压暗层跳过；
   先碰到 `<img>`/`<svg>`/`<canvas>`/`<video>`、带 `url()` 背景图或 `mask-image`（单色图层）的元素就算**图片**（内容图片夜间不压暗，色板对比「商品图片蒙层」夜间 0%）；
   先碰到不透明的 CSS 底色（不透明的 `background-color`，或每个色标都不透明的渐变）就停下，HSV 饱和度 ≥ 0.3 算**品牌色、状态色**（品牌绿、价格红、橙、金色按钮渐变实测 0.43 以上；
   浅色模式的各种浅底 #F2FBF5、#FFF5F5、#FFF8F2、#F2FAFF、#FFF9E5、#FFF1BF 都不超过 0.26），否则是**浅色残留**，用例失败；半透明的叠层（商品图上的浅灰叠色、主图顶上的渐变暗角）不挡住下面，接着找。

各页的采样结果（暗 / 图片 / 品牌色 / 残留，各 40 个点；购物车内容不够一屏、没有滚动容器）：

| 页面 | 第一屏 | 最后一屏 | 亮于阈值、按品牌色放过的点 |
|---|---|---|---|
| home | 31 / 9 / 0 / 0 | 24 / 16 / 0 / 0 | — |
| category | 36 / 4 / 0 / 0 | 36 / 4 / 0 / 0 | — |
| cart | 39 / 1 / 0 / 0 | — | — |
| profile | 37 / 2 / 1 / 0 | 38 / 2 / 0 / 0 | 会员栏「立即开通」金色按钮 #CDB375（饱和度 0.43，规则「按钮填充色不变」） |
| product-detail | 35 / 5 / 0 / 0 | 28 / 12 / 0 / 0 | — |
| order-detail | 34 / 6 / 0 / 0 | 39 / 1 / 0 / 0 | — |
| checkout | 40 / 0 / 0 / 0 | 40 / 0 / 0 / 0 | — |

判据本身调过三次，都是第一版误报、改判据而不是改阈值（过程记在 `dark-sampling.ts` 注释里）：11 像素的小块落在 12 号的「领」字上取到的是字色（改 21）；
截图偶尔还是滚动前的画面（改成连续两张相同才用）；格点落在两列商卡之间的空隙上时，小块里最多的是两边图片的白底，查元素却查到空隙里的页面底（改成在「正好是这个底色」的像素上查元素）。

**反证**（`red/02-sampling-mutation.txt`）：暗色页面里临时把一块楼层写成 `data-theme="light"`（购物车商品组、订单商品、「我的」页头部），采样分别抓到 10、8、7 个浅色残留点（白卡片 `#D6D6D6`、浅色头部）。
RED（`red/01-page-dark.txt`）：`renderRealPage` 还不认 `theme` 时 21 条失败、1 条通过（页面清单那条）；RED 时生成的浅色截图已删掉。

## 2. 文档站（裁定 2，`1c7a33e8`；`2fa48c9b` 里改了 isolation 的范围）

### 2.1 预览 iframe 跟随站点深浅色

- 外壳在 `<html>` 上多记一个 `data-theme-mode`（选择本身：`light`/`dark`/`system`；`data-theme` 仍是解析后的浅色或深色）。`index.html` 的首绘前脚本与 `ThemeToggle` 都写（`src/theme/theme.ts` 的 `applyTheme` 多一个参数）。
- 预览根节点（`preview.html` 的 `<html>`）按外壳的选择写 `data-theme`：外壳选浅色、深色就照写（浅色压得住系统深色）；选跟随系统就**不写**，预览自己跟随系统（`tokens.css` 的跟随系统块与显示开关），
  与外壳按系统解析的结果相同；外壳只写了 `data-theme`、没写选择时照 `data-theme`；单独打开 `preview.html` 或跨源读不到外壳时不写。规则在 `src/preview/preview-theme.ts` 的 `previewThemeFor`。
- 首次绘制前由 `preview.html` 里的一段脚本写一次（`test/theme.test.ts` 把这段脚本在每种外壳状态下执行一遍，结果与 `previewThemeFor` 逐个相同；跨源、没有外壳时不写、不报错）；
  之后 `syncPreviewTheme`（`main-preview.tsx` 里调用）用 `MutationObserver` 盯外壳 `<html>` 的这两个属性，外壳切换时已经加载的预览跟着变，**不重新加载 iframe**。
- 为什么一定要在第一帧之前写：预览文档与外壳的 `color-scheme` 不一致时，浏览器会在 iframe 里先画一块不透明的底（实测：外壳 dark、iframe normal → 白色；外壳 normal、iframe dark → #121212；
  外壳 dark、iframe `light dark` 而系统浅色 → 白色）。所以深色时预览也是 `color-scheme: dark`（`theme.css` 原有的 `:root[data-theme='dark']` 规则对预览同样成立），
  跟随系统时预览是 `color-scheme: light dark`（新规则 `:root[data-docs-preview]:not([data-theme])`）。用例里用真实像素核对：深色时 iframe 左上角附近是设备画布 #1F1F1F，不是白色。
- 外壳的正文样式（`:root[data-theme] body` 的文档站字体、docs 文字色与页面底）原来靠「预览不写 data-theme」排除预览，现在改成按预览根节点上的 `data-docs-preview` 排除
  （`:root[data-theme]:not([data-docs-preview]) body`）。预览的 `<body>` 透明，文字色是组件自己的主要文字色。
- D4 疑虑 5（主题根节点重新取正文文字色的 `[data-theme] { color }` 会命中外壳的 `<html>`）：核对过外壳不受影响——外壳 `<body>` 另有 `docs.color.fg` 的规则，用例断言外壳 `<body>` 的文字色就是 `docs.color.fg`；
  预览里这条规则正是想要的（预览 `<body>` 的文字色深色时是 #F9F9F9）。没有改这条规则。

### 2.2 设备画布跟随主题

- 去掉「深色舞台 + 浅色设备画布」：新设计变量 `docs.color.preview-canvas`「文档站·颜色·预览画布」（app 层，暂定）：浅色引用 `color.bg.card`（#FFFFFF，与原来设备框借用的 `docs.color.stage` 同值，浅色外观不变），
  深色在 `docs.dark.json` 里同样引用 `color.bg.card`，取它的夜间值 #1F1F1F。设备框（`.docs-preview-device`，组件页示例与用法、页面预览页）与页面总览缩略图的 iframe 底都用它。
- 舞台 `docs.color.preview-stage` 不变（浅色白、深色 #1A1A1A）。深色下画布 #1F1F1F 与舞台 #1A1A1A 只差一点，与浅色下画布与舞台同为白色、看不出设备框边界的观感一致。
  画布取卡片底而不是页面底 #0C0C0C 是**代为决定**（浅色画布本来就是卡片底的白），写在两个设计变量的说明里。
- `docs.color.stage` 只留给设计变量页阴影、圆角演示块（始终浅色，阴影要落在浅色底上），说明随之改写；D1 留下的「D5 再改」一句结清。
- 治理：`pnpm governance seed --phase 1` 重跑后没有变化（`tokens.provisional` 不收 app 层，仍是 872）；`check --phase 0..6` 没有漂移（`governance-check.txt`）。

### 2.3 设计变量页与组件页的取值

- D1 疑虑（色块显示夜间颜色、取值文字还是浅色）：设计变量页每一行的取值写**外壳当前主题**的取值，夜间取值与浅色不同的，括号里写另一个主题的取值，例如深色外壳里
  「#1F1F1F（浅色 #FFFFFF）」、浅色外壳里「#FFFFFF（深色 #1F1F1F）」；彩色等夜间不变的只写一个。外壳切换时跟着变（`src/theme/useDocsTheme.ts` 盯 `<html data-theme>`）。
  全站设计变量搜索的结果行同样写法，搜索两个取值都能搜到。
- 顺手发现并修了同类问题：组件页「设计变量」一节的取值原来只在挂载时读一次计算样式，切换主题后色块变了、文字不变；改成主题变了重新读。
- 截图：`screenshots/docs-tokens-color-light-dark.jpg`。

### 2.4 总览缩略图的暗色一套

- `pnpm docs:thumbnails` 同一套生成：每个契约的第一个示例在 `data-theme="dark"` 下再截一张（外层 div 写 `data-theme="dark"`，与 D4 暗色截图基准的渲染方式相同，只是不铺页面底——缩略图要透明背景），
  同样 3 倍像素、透明背景、裁到组件内容、无损 WebP，放在 `src/thumbnails/dark/`，清单 `dark/manifest.json`。
- 生成记录 `sources.json`（缩略图评审的 Minor，一并处理）：
  - 每张 webp（浅色、暗色）的 sha256 记在 `webpHash`，`test/thumbnails.test.ts` 逐张核对——图被单独改过、换过（没经过生成脚本）就失败；
  - 暗色那张记它对应的暗色截图基准图（`<浅色名>-dark-chromium-darwin.png`）与哈希，组件暗色外观改了没重新生成就失败；
  - 生成环境 `environment`：平台 `darwin`、处理器 `arm64`、系统版本、Playwright `1.63.0`（实际安装的版本）、Chromium 版本；
  - `assertThumbnailPlatform`：不在 macOS 上拒绝生成（截图基准图是 macOS 上的 Chromium 截的，别的平台字体与抗锯齿不同）；
  - 示例依赖不进哈希的局限写进 `scripts/thumbnails.ts` 顶部与文档站 README：示例源码的哈希只覆盖那一个示例函数，组件实现、依赖、设计变量不在里面，
    组件外观变了靠截图基准图的哈希间接发现，只在 3 倍像素或透明区域才看得出的变化发现不了。
- 重新生成后浅色 95 张 webp **逐字节不变**（git 只显示 `sources.json` 改了）。浅色一套 2,323,932 字节，暗色一套 2,238,742 字节。
  联系表：`screenshots/thumbnails-light-sheet.jpg`（白底）、`screenshots/thumbnails-dark-sheet.jpg`（#1A1A1A 底，即深色舞台色）。原来深色下看不清的图标、黑字，暗色缩略图里是浅色。
- 总览页按外壳当前的主题只把一套地址放进 `<img>`（`thumbnailOf(name, theme)`，页面读一次主题交给每张卡片），另一套不请求；切换主题时才请求另一套。
  用例：浅色时 95 张卡片都是浅色地址、Resource Timing 里没有任何暗色缩略图的请求；切到深色后 95 张都换成 `thumbnails/dark/`、没有浅色的请求；一打开就是深色时第一次渲染就是暗色地址。
  深色下 95 张卡片逐张核对：组件内容居中（±2px）、没有被裁掉、自然像素至少是显示尺寸的 2 倍。
- 首屏预算（`apps/docs/test/build-lazy.test.ts`）通过：缩略图地址与清单在总览页的按需 chunk 里，不进首屏。
- 截图：`screenshots/docs-overview-light-dark.jpg`。

### 2.5 截图（左浅右深）

`screenshots/docs-component-button-light-dark.jpg`、`docs-component-coupon-card-light-dark.jpg`（组件页的用法预览：深色外壳里组件按暗色渲染，画布 #1F1F1F）、
`docs-page-preview-cart-light-dark.jpg`（页面预览：页面底 #0C0C0C、整屏蒙层）、`docs-overview-light-dark.jpg`、`docs-tokens-color-light-dark.jpg`。

## 3. 导出（裁定 3，`2fa48c9b`）

### 3.1 查看器的主题切换

- 工具条加「主题」下拉（与「状态」同一种写法）：跟随系统 / 浅色 / 深色，默认跟随系统。浅色、深色写 `<html data-theme>`，跟随系统时不写；不记住选择（单个 HTML 文件，打开就是跟随系统）。
- 查看器自己的底（`bg-page`）与工具条（`bg-card`）用的是语义颜色，跟着变深；`color-scheme` 跟着（深色 dark、浅色 light、跟随系统 `light dark`），工具条里的下拉框也变深。
- 用例（`apps/export/test/export.test.ts`，在真实导出的 `product-detail.html` 上，Playwright 的 `colorScheme` 模拟系统）：系统浅色/深色下默认跟随系统、不写 `data-theme`，页面底 #F5F5F5/#0C0C0C、蒙层不显示/显示、
  工具条 #FFFFFF/#1F1F1F；系统深色下选「浅色」压得住、选「深色」、选回「跟随系统」去掉属性。
- 截图：`screenshots/export-viewer-light-dark-chosen.jpg`（系统浅色、系统深色、系统浅色下选「深色」）。

### 3.2 只内联用到的 CSS 变量（D2 评审建议）

- `apps/export/scripts/css-variables.ts`：构建出单文件 HTML 之后，用到的变量 = 产物里实际出现的（CSS 里自定义属性声明以外的地方、JS 里出现的 `--名字`），加上它们的声明里引用的变量（一层层找下去）；
  其余的自定义属性声明（每一块里的每一处，深色块、跟随系统块、显式浅色块一起）删掉，规则本身留着。扫描自己写，认得引号、括号、注释里的分号与花括号（`url("data:…;…")`）。
  `buildPage` 在离线检查、写盘、算体积之前做这一步，CLI 打印每页删掉的个数与字节。
- 收益有限：每页 28–29 个声明、1,249–1,564 字节。原因是每页的 JS 都带着整份 `vars` 映射（795 个 `var(--x)` 字符串，约 25.6 KB，含文档站 `docs.*` 83 个），
  按「产物里出现的」收集，几乎每个变量都算用到；`--docs-*` 的 105 条声明（5,498 字节）因此仍在每一页里。再省要让 `vars` 能按属性摇树，或把 app 层的 `docs.*` 从组件用的 `vars` 里拆出去，超出 D5 范围。
- 安全性核对：单元测试 `apps/export/test/css-variables.test.ts`（嵌套 at 规则、`@property`、引号与括号里的分号、注释、同名多处声明、JS 里的名字）；
  真实产物上 7 页都核对「确实删了、删完没有新增悬空引用、JS 里出现过的变量都还声明着、删掉的名字不再有声明」；导出页手机框截图与 D5 之前逐像素比较（§7）。

### 3.3 只在暗黑模式下加 isolation（D3 评审 Minor 6）

- 交接说的是「文档站/导出接线时给设备容器加 `isolation: isolate`」。第一版两个主题都加（`1c7a33e8` 的文档站预览），导出页逐像素比对时发现：**浅色**提单页「立即支付」按钮一带的抗锯齿变了（5,942 个通道值）；
  单独把这条规则去掉就逐像素相同，单独对 D5 之前的产物只做删变量也逐像素相同——是 isolation 本身改变了渲染。
- 改成只在蒙层显示时加（`2fa48c9b`）：导出 `viewer.css` 用 `:root[data-theme='dark'] [data-ddmc-device]` 与跟随系统的 `@media` 块；文档站预览用 `:root[data-docs-preview][data-theme='dark']` 与跟随系统块。
  浅色下没有蒙层，用不着；整屏蒙层的层级（400）只在暗黑模式下才会压到设备框外，这时设备框自成层叠上下文。用例：导出 4 种组合（系统浅/深 × 跟随系统/显式）、文档站预览深色 `isolate`、浅色 `auto`。
- 暗色 checkout 同一处因此与「不加 isolation」的渲染差 4,910 个通道值（暗色是新增的，没有基准）。

## 4. 导出体积（`export-bytes.md`）

| 页面 | D5 之前 | D5 之后 | 变化 | 余量 |
|---|---|---|---|---|
| home.html | 2,284,360 | 2,284,424 | +64 | **22,443 字节** |
| category.html | 1,592,885 | 1,592,635 | −250 | 714,232 字节 |
| profile.html | 1,090,520 | 1,090,270 | −250 | 1,216,597 字节 |
| cart.html | 899,469 | 899,461 | −8 | 1,407,406 字节 |
| product-detail.html | 1,153,202 | 1,152,952 | −250 | 1,153,915 字节 |
| order-detail.html | 938,239 | 937,989 | −250 | 1,368,878 字节 |
| checkout.html | 646,104 | 645,854 | −250 | 1,661,013 字节 |

D5 不删变量时每页多约 1.3 KB（查看器的主题下拉与脚本、`viewer.css` 的 color-scheme 与 isolation 规则、`vars`/`values` 里的 `docs.color.preview-canvas`、`tokens.css` 的一行），删掉没用到的变量声明后基本抵掉。
`2fa48c9b` 的提交信息写的「D5 每页新增约 1,188 字节」是 isolation 改成只在暗黑模式下加之前量的，最终是 1,313–1,314 字节；不能 amend，在这里更正。

## 5. AI 生成（裁定 4）

提示词不涉及主题，没改。离线兜底：`generatePage(需求, { env: {} })`（没有大模型配置）生成两页——「夏日水果大促活动页，带金刚区入口和疯抢」（二级页骨架：横幅、今日疯抢、金刚区、商品瀑布流）、
「分类导购页」（一级页骨架：分类头部、分类视图），校验 0 个错误；用 `renderPageConfig(…, { theme })` 深浅各渲染一次，暗色下页面底 #0C0C0C、按 §1 的判据采样没有浅色残留。
配置与截图在 `ai-offline/`（`offline-fruit.json`、`offline-category.json`、`*-light-dark.png`）。兜底页的横幅、商品图是浅灰占位图，夜间照原样（内容图片不压暗）。临时测试文件跑完删掉、没有提交。

## 6. 清单监听用例的偶发失败（裁定 5，`1cbb4648`）

**原因**：macOS 上 Vite（8.3.0）自带的 chokidar 3.6 在装了 fsevents 时用 **FSEvents**。插件 `load` 里 `addWatchFile` 登记后，chokidar 的簿记（`getWatched()`）立刻有了这个文件，
系统层的事件流却是 fsevents 在自己的线程上稍后才启动的；在那之前写的改动不产生事件，之后又没有别的改动，模块一直不失效，轮询 5 秒等不到新内容。
上一轮的修法（先等文件进了 `getWatched()` 再写）等的是簿记，不是事件流，所以机器忙时仍会偶发。

**证据**（复现脚本 `manifest-watch/stress.mts`，与用例同样的步骤，在同一个进程里并行跑 N 份）：

| 条件 | 结果 |
|---|---|
| 登记后马上只写一次，N = 1、5 | 0 次失败 |
| 同上，N = 10、12、20 | 全部失败（10/10、12/12、20/20） |
| 同上，`server.watch.useFsEvents: false`（退回 fs.watch/kqueue，登记即生效），N = 20 | 0 次失败 |
| 同上，登记后等 1 秒再写，N = 20 | 0 次失败 |
| 机器忙（28 个占满 CPU 的进程，14 核），N = 2，连跑 15 次 | 30 份里 16 份失败 |
| 同样负载，useFsEvents: false，连跑 5 次 | 0 次失败 |
| 同样负载，看到新内容之前每轮再写一次，连跑 10 次 | 0 次失败 |
| 每 20ms 重写一次，量「开始写」到收到第一个原始事件 | 109–149ms（N = 5–40），机器忙时 113–128ms |

用真实的用例文件在同样负载下比（`red/06-manifest-watch-load.txt`）：原来的用例连跑 15 次失败 6 次，改过的连跑 15 次 0 次失败。

**修法**（只改用例，插件不变）：仍先等文件进了监听列表（证明插件登记了监听，被测的行为）；然后写新内容，轮询时每轮没看到新内容就把同样的新内容再写一次——
等于「事件流生效之后又改了一次」，与真实场景一致（开发服务器开着、过一阵才重新生成清单）。超时仍是 5000ms、间隔 100ms（大于 chokidar 对同一文件 change 事件的 50ms 节流），没有加长。
**反证**（`red/07-manifest-watch-mutation.txt`）：去掉插件里的 `addWatchFile`，用例在「进了监听列表」一步失败；再把那一步也去掉、只看反复写能不能等到新内容，仍然失败（一直是「旧名字」）——反复写不会让没登记监听的插件蒙混过去。

「全量并行跑 5 次都通过」见 §8。

## 7. 浅色不变

- 286 张浅色截图基准：D5 没有改 `packages/ui`、`packages/biz`、`packages/blocks` 的任何文件；设计变量产物只多了 `--docs-color-preview-canvas` 两行（`:root` 一行 #FFFFFF、文档站深色块一行）与 `vars`/`values` 里对应的一项，
  组件不引用它们。全量测试里浅色基准在默认比较器下全部通过，`git` 里没有改动的浅色 png。没有再做阈值 0 的严格比对（组件的渲染输入没有变）。
- 导出页：7 页的手机框在系统浅色下截图，与 D5 之前的产物**逐像素相同**（`export-bytes.md`，逐个通道值比较）；系统深色下除 checkout（isolation，§3.3）外也逐像素相同——删变量没有改变任何一页的渲染。
- 文档站浅色：设备画布 `preview-canvas` 浅色与原来的 `stage` 同为 #FFFFFF；浅色预览根节点写 `data-theme="light"`，显式浅色块的取值与 `:root` 相同；`color-scheme` 仍是 normal；
  浅色总览缩略图逐字节不变。
- 覆盖率重算（`coverage.txt`）：99.5%（1810/1819），例外 41，只差生成时间（没有提交）。

## 8. 测试与门禁

### 新增

| 文件 | 用例 | 内容 |
|---|---|---|
| `packages/page/test/browser/page-dark.test.tsx` | 22 | 7 页 × 3（根节点与页面底与蒙层、采样、整页暗色截图）+ 页面清单 |
| `apps/docs/test/browser/preview-theme.test.tsx` | 8 | 组件预览深色/浅色/跟随系统/切换、真实像素、body 不吃外壳样式与外壳 body 不受影响；页面预览深色/浅色（含 isolation）；页面总览缩略图框的画布 |
| `apps/docs/test/theme.test.ts` | +4 | 首绘前脚本记选择；`previewThemeFor`；`data-docs-preview`；`preview.html` 首绘前脚本逐状态执行与 `previewThemeFor` 一致 |
| `apps/docs/test/thumbnails.test.ts` | +5，另 3 条按深浅两套各跑一遍 | 暗色目录一一对应；暗色缩略图对应暗色截图基准与哈希；每张 webp 的哈希；生成环境；非 macOS 拒绝 |
| `apps/docs/test/browser/components-overview.test.tsx` | +3 | 按主题只加载一套（含 Resource Timing）；一打开就是深色；深色下 95 张逐张居中、不裁、≥ 2 倍像素 |
| `apps/docs/test/browser/token-row.test.tsx` | +3 | 取值按主题、括号写另一个、切换跟着变；没有夜间值的只写一个；组件页「设计变量」一节切换后取值跟着变 |
| `apps/docs/test/docs-tokens.test.ts` | +1 | `preview-canvas` 的深浅取值、等于 `color.bg.card` 的夜间值、深色文件引用 `{color.bg.card}` |
| `apps/export/test/css-variables.test.ts` | 7 | 扫描与取舍的小样例 |
| `apps/export/test/export.test.ts` | +10 | 7 页的删变量不变量；主题三态两条；isolation 四种组合 |

### 对既有断言的改动（没有放宽：除下面写明的，名单、取值仍是精确比较）

1. `packages/tokens/test/dark-mode.test.ts`「app 级别的深色块与去掉组件暗色后逐字节相同」：D5 让 `--docs-color-preview-canvas` **有意**跟着组件的卡片底变深，去掉组件暗色时这一行不存在。
   改成：去掉这一行以后逐字节相同，并新增断言这一行恰好是 `color.bg.card` 的夜间值。除这一行外文档站外壳仍不受组件暗色影响。（这是收窄了比对范围的一条，范围只有这一个变量。）
2. `apps/docs/test/docs-tokens.test.ts`：`COLOR_NAMES` 加 `preview-canvas`（26 → 27，仍是精确相等），用例名加「暗黑模式 D5 新增的 1 个」；`stage` 深色仍断言 #FFFFFF，只改了说明文字。
3. `apps/docs/test/browser/component-page.test.tsx`「深色外壳里……预览文档不带 data-theme」改写（计划 D5 要求的行为变化）：`data-theme` 由「不存在」改为 `'dark'`；设备框底色 `rgb(255, 255, 255)` → `rgb(31, 31, 31)`；
   预览文档 `color-scheme`「不是 dark」→「是 dark」；舞台 #1A1A1A、iframe 与预览文档不画底的断言照旧。用例名随之改。
4. `apps/docs/test/browser/surface-layers.test.tsx`：深色的 `canvas` 期望值 `rgb(255, 255, 255)` → `rgb(31, 31, 31)`，用例名与说明改「跟着主题的画布」。
5. `apps/docs/test/browser/pages-overview.test.tsx`：深色外壳里页面总览缩略图 iframe 的底 `rgb(255, 255, 255)` → `rgb(31, 31, 31)`；预览页设备框的底按主题（浅色仍是白，深色 `rgb(31, 31, 31)`，原来两个主题都断言白）。用例名随之改。
6. `apps/docs/test/thumbnails.test.ts`：产物的三条用例（无损透明、像素尺寸；四边裁到内容；整屏名单）改成按深浅两套各跑一遍，浅色那一遍的断言与原来相同；「清单与契约一一对应」多查暗色清单。
7. `apps/docs/test/manifest-fields-plugin.test.ts`：§6 的修法（写一次 → 看到新内容之前每轮再写一次），等监听列表与等新内容两步的超时、间隔都没变。
8. `apps/export/test/render-index-html.test.ts`：夹具补 `PageBuildResult` 的新字段 `cssVariables`（不影响断言）。
9. `apps/docs/test/docs-color-classes.test.ts`：只改了注释（预览不再「始终浅色」）。

D5 自己新写的断言，RED 之后改过的（都不是放宽）：
- `components-overview.test.tsx` 按主题只请求一套缩略图：第一版先 `performance.clearResourceTimings()` 再看「另一套有没有请求」，并断言「这一套请求数 > 0」。
  同一个测试文档里加载过的图走内存缓存、不再记进 Resource Timing，「这一套 > 0」时有时无，删掉了，改成断言全部 95 张卡片的 `src` 都是这一套（浏览器只请求 `<img>` 上的地址）；
  第一次全量跑（§8）时「一打开就是深色」失败：上一个用例切回浅色时发出、还没下载完的 3 张浅色缩略图请求，在清空之后才记进来。改成按请求的**发起时间**筛（只看本阶段之后发起的），
  「另一套一个都不许请求」不变（`dba47bc9`）。
- `preview-theme.test.tsx` 真实像素的取点从 iframe 的 (2, 2) 改到 (20, 20)：(2, 2) 落在设备框 12 的圆角外，取到的是舞台色；浅色两者同为白色看不出来。

### RED → GREEN（原始输出在 `red/`）

| 文件 | RED |
|---|---|
| `01-page-dark.txt` | page 21 failed、1 passed（`renderRealPage` 还不认 `theme`） |
| `02-sampling-mutation.txt` | 采样判据的变异反证（一块楼层写成浅色时抓到 10、8、7 个残留点） |
| `03-docs-node.txt` | docs-tokens 4 failed；theme、thumbnails 两个文件加载失败（新模块与导出还不存在） |
| `04-docs-browser.txt` | 文档站浏览器 15 failed（预览、总览暗色缩略图、取值按主题、组件页深色预览） |
| `05-export.txt` | export 16 failed（先放了只返回空结果的 `css-variables.ts`，免得整个文件加载失败） |
| `06-manifest-watch-load.txt`、`07-manifest-watch-mutation.txt` | §6 |

### 门禁

- 全量并行跑（`pnpm test`，即 `pnpm -r run test`，各包并行；`full-runs.txt`）：修完 `dba47bc9` 之后连跑 7 次，**6 次全部通过**（run 1、2、4、5、6、7，每次约 140 秒；
  评审 Minor 8 更正措辞：是 6/7，连续全过最多 4 次（run 4–7），裁定 5 要的「全量并行跑 5 次都通过」严格说没有做到，§11 又补跑了 3 次）：
  tokens 389、token-lint 125、governance 118、ui 2105（含 179 + 179 张截图）、figma 346（含覆盖率重算与提交的 coverage.json 一致）、biz 454（34 + 34）、blocks 1350（73 + 73）、
  structure 1380、page 495（含 7 张页面暗色截图）、export 98、文档站 1301（含首屏预算 build-lazy、缩略图新鲜度、清单监听用例）。
  run 3 在 blocks 停下：「我的」页头部的浅色截图基准有一次差 1 个像素（比较器重试后保存的实际截图与基准逐像素相同，是机器忙时的瞬时渲染；D5 没有改 blocks），`pnpm -r` 遇到第一个失败就停，文档站那次没跑。
  清单监听用例在文档站跑了的 6 次里都通过。第一次尝试（`dba47bc9` 之前）失败在 D5 自己新写的总览用例上，见上面。
- `pnpm -r typecheck` 12 个包通过（第一次有一处 `expect.poll` 的类型错误，`b97b12c8` 修了，断言不变）；`pnpm lint:tokens` 543 个文件没有写死数值。
- `pnpm governance check --phase 0..6`：0–3 是原有的待确认项，4、5 没有，6 是 2 条，没有漂移提示（`governance-check.txt`）；`seed --phase 1` 重跑没有变化。
- `pnpm tokens:coverage`：99.5%（1810/1819），例外 41（`coverage.txt`）。
- `pnpm export`：7 页都在预算内（§4）。
- 失败截图（`*-数字.png`）与 `.vitest-attachments` 每次跑完都删了；临时测试文件（离线兜底页、采样计数、监听变异）跑完删掉、没有提交。

## 9. 交给 D6 / 待设计负责人

- D6 写指南时可以引用：页面根节点的 `theme`、文档站预览跟随外壳三态、导出查看器的主题下拉、整屏蒙层与 isolation 只在暗黑模式下、缩略图深浅两套与 `pnpm docs:thumbnails`。
- 待设计负责人：文档站深色画布取卡片底 #1F1F1F（而不是页面底 #0C0C0C）是代为决定；分类页标注「头部配置氛围图时，顶部区域屏蔽暗黑模式」（D3 记的 2308:60006（未经 API 核对））没有对应参数，D5 没做。
- 导出预算：首页余量 22,443 字节；`--docs-*` 在每个导出页里约 5.5 KB 用不上，要再省就把 app 层的 `docs.*` 从组件用的 `vars` 里拆出去。

## 10. 疑虑

1. 采样只取格点（每屏 40 个），小于格距的浅色小块（小标签、小图标底）可能漏掉；判据放过所有图片，广告位占位图、「免配送费」子卡、离线兜底的占位图这类亮切图不会被当成残留。
2. 文档站深色下设备画布 #1F1F1F 与舞台 #1A1A1A 几乎分不开，看不出设备框的边界（与浅色时一致，但深色下用户可能更想看到屏幕范围）。
3. 预览读外壳 `<html>` 的属性靠同源；跨源嵌入或单独打开 `preview.html` 时只能跟随系统。
4. isolation 只在暗黑模式下加，是因为加在浅色上会改变按钮的抗锯齿；暗色下同一处因此与不加时差 4,910 个通道值，暗色没有导出页基准，没法逐像素守住。
5. 删没用到的 CSS 变量只省 1.2–1.6 KB；它依赖「运行时不拼变量名」，以后有人写 `'--' + name` 读写变量，被删的声明不会报错、只会悄悄失效（~~目前源码里没有这种写法~~——**说法不实，评审 I1 指出**：
   `resolveTokenVar` 就在按设计变量路径拼变量名，Tag 的 tone、gradient 用它；当时没出问题只是因为每页 JS 带着整份 `vars` 映射。已在 §11 修好并加了守卫）。
6. 清单监听用例的修法在测试里；真实开发服务器上「登记后马上改文件」同样会丢事件，只是实际不会这么快。
7. 全量跑时 blocks 的「我的」页头部浅色基准偶发差 1 个像素（与 D5 无关，D4 的严格比对里它本来就是 80 个像素不同的那 8 张之一），以后整套跑可能还会碰到。
8. 缩略图过期判断仍不覆盖示例引入的组件实现（只写明了局限，没有改机制）。
9. `2fa48c9b` 提交信息里「D5 每页新增约 1,188 字节」是改 isolation 范围之前量的，最终是 1,313–1,314 字节。

## 11. 评审修复（`.superpowers/sdd/dark-mode/review-D5.md`，主会话裁定）

评审结论 Spec ✅、质量 Needs fixes（Important 1、Minor 9）。主会话裁定：I1 按方案一改；疑虑判定 1（深色设备画布）只改画布不改舞台；Minor 1–9 全部做，做不了的写明原因。
提交：`7029dba8`（I1）、`06c084d1`（深色画布）、`ad770504`（Minor 4）、`f5610ce4`（Minor 1、3、5、6、9）、本节所在的 docs 提交。证据在 `red-fix1/` 与 `fix1/`。

### I1：剪枝不能依赖「运行时不拼变量名」（`7029dba8`）

- 事实（评审指出、我核对过）：`packages/ui/src/contract/token-ref.ts` 的 `resolveTokenVar(path)` 在运行时按设计变量路径拼 `var(--…)`，`Tag` 的 `tone`、`gradient` 用它取色——提单页订单商品
  （`order-item-corridor`）与价格明细（`checkout-price-detail`）的标签就是这样，路径来自组件源码与页面配置（包括 AI 生成的页面），产物 JS 里只有路径字符串。
  第一轮没出问题只是因为每页 JS 带着整份 `vars` 映射，设计变量名都以 `var(--x)` 字面出现。`css-variables.ts` 说明里「源码里没有这种写法」与报告疑虑 5 都不实，已改正（疑虑 5 原地划掉）。
- 修法（方案一）：用到的变量多一个来源——JS 里符合设计变量路径语法的字符串，按 `resolveTokenVar` 同一个换算（`cssVarFromPathSegments`，`font.family.*` → `--font-*`）得到变量名，一起当作根。
  语法用页面配置校验的同一个 `TOKEN_PATH_SYNTAX`：从 `packages/ui/src/contract/token-ref.ts` 挪到 `@ddmc-ds/tokens/path-utils` 做唯一定义，`token-ref.ts` 从那里引入（行为不变）。
  `vars` 映射里实际被引用到的路径本来就以 `var(--x)` 字符串出现，已经算在根里。认路径只看语法，说明文字、对象属性链也会被认出来，多算只会多留几个声明、不会删错（checkout 实测认出 2,349 个候选）。
  `CssVariableReport` 加 `tokenPathVariables`。说明里「每页删 40 个左右、约 1 KB」改成实测的 28–30 个、1.2–1.6 KB（Minor 2）。
- 守卫（`apps/export/test/export.test.ts`，只在 checkout 那一组跑）：订单商品标签 tone 的路径（从源码里读出来再换算，5 个变量）都在路径换算的结果里、导出页里有声明；
  模拟「vars 映射被摇树」——把 JS 里的 `var(--x)` 字符串都换掉再剪一遍——按路径解析的变量一个都不许删，订单商品与价格明细标签 tone 用到的变量（直接按源码核对，不经过剪枝自己的换算）重剪之后都还有声明，
  并且这次确实删得更多（守卫不空转）。7 页的通用不变量多一条：JS 里以设计变量路径出现、原来声明过的变量都还声明着。单元测试：只以路径出现的变量（含 JSON 转义过的、`font.family.*`）别处没有引用也不删。
- RED（`red-fix1/01-i1-token-paths.txt`）：10 条失败。**变异**（`red-fix1/02-i1-mutation.txt`）：去掉路径换算，单元测试失败（`--color-only-path`、`--order-x-tag-border`、`--font-price` 被删），
  checkout 守卫失败——模拟摇树后 `--checkout-price-detail-tag-border`（价格明细标签的描边，CSS 里没有别的引用）等 5 个按路径解析的变量被删。
- 评审在 checkout 上量的「去掉 var() 字符串再剪会删 708 个声明、48,436 字节」我复核过同一个数（708 个）；加了路径换算后是 703 个，多留的 5 个就是上面那 5 个。

### 疑虑判定 1：深色设备画布只改画布、不改舞台（`06c084d1`）

- `docs.dark.json` 的 `docs.color.preview-canvas` 改引用组件的页面底 `color.bg.page`（#0C0C0C）；浅色仍是卡片底白色（像素不变）；舞台 `preview-stage` #1A1A1A 不动（要与下面的代码面板连成一块）。
  深色下画布与舞台对比约 1.12:1，看得出设备框范围，页面预览铺的本来就是页面底。两个设计变量的说明写明「待设计负责人认可」，列进 §11 末尾的待认可清单（交 D6 的验收记录）。
- 断言改动：文档站的深色画布期望值 `rgb(31, 31, 31)` → `rgb(12, 12, 12)` 共 7 处（`preview-theme` 3 处、`component-page` 1 处、`surface-layers` 1 处、`pages-overview` 2 处），真实像素 `[31, 31, 31]` → `[12, 12, 12]` 1 处（`preview-theme`）；
  `docs-tokens.test.ts` 那条改成断言等于 `color.bg.page` 的夜间值、深色文件引用 `{color.bg.page}`，并新增「舞台仍是 #1A1A1A」；
  `packages/tokens/test/dark-mode.test.ts` 的文档站深色块守卫：去掉组件暗色时这一行是页面底的浅色值 #F5F5F5（与浅色画布 #FFFFFF 不同，也进深色块），改成两边都不比这一行、另断言它等于 `color.bg.page` 的夜间值
  （比对范围仍只少这一个变量）。RED：`red-fix1/03-canvas-page.txt`（tokens 1、docs-tokens 1、浏览器 7 条失败）。

### Minor

| # | 评审意见 | 处理 |
|---|---|---|
| 1 | `TokensTable.tsx` 头注释说「深色外壳只覆盖 docs.*，组件变量不受影响」，与事实相反 | 改正：外壳的 `data-theme` 同样决定组件变量的取值，所以切换后要重新读（`f5610ce4`） |
| 2 | `css-variables.ts` 说「每页删 40 个左右、约 1 KB」 | 随 I1 改成实测数（`7029dba8`） |
| 3 | 采样 `BRAND_SATURATION = 0.3` 几乎没有余量 | 改 0.35（两类中间）；说明补上第二档浅底：叠上蒙层后 #FFC1C2 0.24、#B3E9C6 0.24、#FFF1BF 0.25、#FFD7B3 0.30、#B3E1FF 0.30、棕色描边 #E3CA9E 0.30（原来 0.3 会把它当品牌色放过）；品牌色与金色按钮最低 0.43。写明局限：高饱和的浅色（警示描边 #FFD86E 0.57）会被放过。7 页仍全部通过（只有「我的」页金色按钮 0.43 被当作品牌色）（`f5610ce4`） |
| 4 | isolation 规则在文档站、导出各写一份，页面暗色基准没覆盖 | 挪进 `@ddmc-ds/ui` 的 `dark-only.css`：新开关 `--ddmc-dark-isolation`，与蒙层显示开关同一组主题选择器（深色 `isolate`、跟随系统、显式浅色 `auto`，就近的 `data-theme` 说了算），`[data-ddmc-device] { isolation: var(--ddmc-dark-isolation, auto) }`；两份宿主规则删掉。ui 新增 4 条用例（开关与显示开关同一组规则；系统深浅 × 不写/深/浅；嵌套；DeviceProvider 三种写法），RED 见 `red-fix1/04-isolation-ui.txt`。所有带 DeviceProvider 的暗色基准（含 7 张页面暗色基准）现在都在这条规则下渲染。**没有重录**：暗色的 13 处截图在阈值 0、计入抗锯齿的严格比对下，加这条规则与临时去掉它结果完全相同（只有 toast：basic 既有的 5,454 像素抖动），见 `fix1/strict-dark-isolation.txt`——isolation 在测试的渲染环境里不改变任何一张暗色基准；导出提单页那 4,910 个通道值的差别只出现在查看器里（手机框外面套着带阴影的容器），测试截图覆盖不到。所以导出暗色的这一处仍没有基准守着，导出测试只守着 isolation 的取值（四种组合）（`ad770504`） |
| 5 | `useDocsTheme` 每个实例一个 MutationObserver | 模块里共用一个观察者加监听者集合，第一个订阅时建、最后一个离开时断开。新用例：同时挂 60 行 TokenRow 只建 1 个、切换时每行都变、全部卸载后断开；RED `red-fix1/05-shared-observer.txt`（建了 60 个）（`f5610ce4`） |
| 6 | 系统深色下的「跟随系统」没有自动化用例 | 没用页面级的 `emulateMedia`（会影响同一页面里并行的别的用例），而是新开一个 Vitest project `system-dark`：与 "browser" 同一套底子，Playwright 上下文 `colorScheme: 'dark'`，用例放在 `test/system-dark/`。4 条：前提（系统深色）；组件预览跟随系统时预览不写 `data-theme`、组件取夜间值、`color-scheme: light dark`、iframe 左上角附近真实像素是画布 #0C0C0C（没闪白底）；页面预览蒙层显示、`isolation: isolate`；外壳选浅色压得住系统深色（像素白、蒙层不显示、`isolation: auto`）。这是补覆盖缺口，行为早就对，写完就通过；用变异核对不空转：去掉跟随系统时预览的 `color-scheme: light dark`，用例失败（`red-fix1/06-system-dark-mutation.txt`）（`f5610ce4`） |
| 7 | 16 张暗色缩略图与浅色逐字节相同；报告的暗色字节是源文件合计 | 写进报告（本节）：Badge、Button、CartButton、HomeBanner、HomeIndicator、ImageViewer、IngredientBadge、Keyboard、LocationBar、MemberBadge、MindBelt、NoticeBar、Squircle、StatusBar、Swiper、Toast 这 16 张深浅相同（第一个示例本身不随主题变，或显式写了浅色），共 113,046 字节；构建时 Vite 按内容哈希合并成同一个文件，不会重复下载。暗色一套 2,238,742 字节是源文件合计，评审在生产构建上以深色打开总览、滚到底实测传输 2,216,490 字节（16 张与浅色共用）。仓库里多存的这一份没有去重：缩略图目录保持「每个契约深浅各一张」的一一对应，生成、校验（哈希、新鲜度）都按这个结构，去重要在清单里加「同浅色」标记与回退，收益只在仓库体积 |
| 8 | 门禁措辞；`profile-header` 1 像素 flake 的根因 | 措辞：§8 原地改成「6/7，连续全过最多 4 次」。本轮全部改完后又全量并行跑了 3 次，**3 次全部通过**（`fix1/gates.txt`）。flake 根因**没有查出来**：机器忙（28 个占满 CPU 的进程，14 核）时只跑 profile-header 12 次、整个 `blocks.test.tsx` 10 次，一次都没复现；它与基准在严格比对下本来就有 80 个像素不同，我算了这 80 个像素的 pixelmatch 色差，最大 4.5，只有默认阈值（0.1，对应 352）的 1.3%，不是「卡在阈值边上」；那次失败时保存下来的实际截图与基准逐像素相同，说明是比较时的一帧瞬时画面。下次再出现时要留住差异图：本轮的跑法脚本已经改成失败时把各包的 `.vitest-attachments` 复制出来再删。交 D6 跑门禁前留意 |
| 9 | 清单监听：真实开发服务器上「登记后马上改文件」的窗口仍在 | 做了：插件在开发服务器启动时（`configureServer`）就把两份清单加进监听（目录默认是项目根往上两级的 `dist-manifest/`，与 `src/data/manifest.ts` 的 glob 同一处，可传 `manifestDir`），事件流在第一次请求之前就开始启动；`load` 里的 `addWatchFile` 保留。新用例：还没有任何请求时两份清单已在监听列表里；默认目录与 glob 指向同一处。RED `red-fix1/07-manifest-configure-server.txt`。原来那条监听用例用默认目录（指不到临时目录），仍然只靠 `addWatchFile`，两种变异照样会失败（`f5610ce4`） |

### 对既有断言的改动（本轮）

1. 文档站深色画布期望值 7 处、真实像素 1 处（见上）与 `docs-tokens`、`packages/tokens` 守卫各 1 处——疑虑判定 1 的取值变化，不是放宽；tokens 守卫的比对范围仍只少 `--docs-color-preview-canvas` 这一行。
2. `packages/page/test/browser/dark-sampling.ts` 的 `BRAND_SATURATION` 0.3 → 0.35：放过的范围变小（更严）。
3. `apps/export/test/export.test.ts` 的 `expectPrunedVariables` 多一条断言；`render-index-html.test.ts` 夹具补 `tokenPathVariables` 字段。
4. 其余都是新增用例：export +2 单元、+1 守卫（只在 checkout 组跑，另 4 组跳过）；ui +4；docs +1（共用观察者）、+4（system-dark）、+2（清单插件）。

### 门禁（全部提交之后）

- `pnpm -r typecheck` 通过；`pnpm lint:tokens` 543 个文件没有写死数值；`governance check --phase 0..6` 没有漂移（`fix1/governance-check.txt`，与第一轮相同）。
- 全量并行（`pnpm test`）连跑 3 次都通过（`fix1/gates.txt`）：tokens 389、token-lint 125、governance 118、ui 2109、figma 346（含覆盖率重算与提交的 coverage.json 一致：1810/1819、例外 41）、
  biz 454、blocks 1350、structure 1380、page 495、export 101（另 4 条按页跳过）、文档站 1308（含 system-dark 4 条、首屏预算 build-lazy、缩略图新鲜度、清单监听）。浅色 286 张基准都通过、没有改动的 png。
- 导出（`fix1/export-budget.txt`）：每页删掉 29–30 个没用到的声明（1,297–1,615 字节；比第一轮多删的是 `--font-price`：Tailwind 自动扫描到 `apps/export/test/css-variables.test.ts` 里的
  `--font-price` 字样，就把这个主题变量输出了，产物里又没人用，被剪掉），7 页都在预算内：

| 页面 | 第一轮 | 本轮 | 余量 |
|---|---|---|---|
| home.html | 2,284,424 | 2,284,410 | **22,457 字节** |
| category.html | 1,592,635 | 1,592,618 | 714,249 字节 |
| profile.html | 1,090,270 | 1,090,253 | 1,216,614 字节 |
| cart.html | 899,461 | 899,444 | 1,407,423 字节 |
| product-detail.html | 1,152,952 | 1,152,935 | 1,153,932 字节 |
| order-detail.html | 937,989 | 937,972 | 1,368,895 字节 |
| checkout.html | 645,854 | 645,837 | 1,661,030 字节 |

- 导出页手机框截图与第一轮逐像素比较（`fix1/export-pixels-vs-round1.txt`）：系统浅色、系统深色 7 页全部相同（第一轮浅色已与 D5 之前逐像素相同）。

### 待设计负责人认可（交 D6 的验收记录）

- 文档站深色设备画布取组件页面底 #0C0C0C（D5 第一轮代为决定取卡片底 #1F1F1F，评审裁定改页面底）。
- 分类页标注「头部配置氛围图时，顶部区域屏蔽暗黑模式」（D3 记的 2308:60006（未经 API 核对））没有对应参数，没做，D6 列进未还原项。
- AI 离线兜底页的浅灰占位图深色下是大块亮块（`ai-offline/offline-fruit-light-dark.png`）：按「内容图片不压暗」符合预期，但它们是兜底生成的占位图、不是真实内容。

### 疑虑（本轮）

1. 路径换算只认得「设计变量路径」这一种运行时拼法；以后若有别的拼法（如直接 `'--' + name`），剪枝仍会悄悄删掉，守卫只覆盖 Tag 的 tone 这一例。
2. isolation 挪进 ui 后测试截图看不出它的效果，导出提单页那一处暗色差别仍没有基准守着。
3. `profile-header` 1 像素 flake 的根因没查出来，复现不了。
4. 深色画布改页面底后，`color.bg.page` 夜间值若再改，文档站画布跟着变（这是引用的本意，但它属于文档站外壳的观感）。
