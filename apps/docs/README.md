# @ddmc-ds/docs

叮咚设计系统文档站。版式照 HeroUI 文档站，颜色和字体用叮咚设计变量（`docs.*` 应用级变量，见
`packages/tokens/src/app/docs.json`）。Vite + React 19 + React Router 8 + Tailwind 4，指南用 MDX 编译。

文字层级（`docs.text.*`）的汉字比英文小一级（设计负责人 2026-09-30 决定，跟进计划 F3）：中文字号是原字号 × 14/16 取整（正文 16 → 14、一级标题
28 → 25……，登记在 `docs.font.cjk-size.*`），英文、数字、代码不变，行高不变。实现是只覆盖汉字的字体别名，`@font-face` 由设计变量在构建期生成
（`@ddmc-ds/tokens/docs-cjk-fonts.css`，`src/docs.css` 引入，说明见 `packages/tokens/README.md`）。只作用于 `docs.text.*`：组件预览、导出页面，以及
文档站里直接用设计系统文字样式（`type-*` 工具类）的地方（设计变量页的变量行、覆盖率看板、图标库等）不受影响。

## 栏目

顶部第二行的栏目标签由 `src/layout/sections.ts` 的数据决定：

- **快速入门** `/start/:slug`（设计说明 2026-11-10，参照 HeroUI 的 Overview 与 UI for Agents 两组）：最左边的标签，给刚接手的设计师和业务方，读完能搭好环境、让 AI 按设计系统做出可以讨论的高保真原型。
  文章在仓库根的 `docs/quick-start/`（纯 `.md`），左侧目录分「概览」「面向智能体的 UI」两组，组里还夹着一条外链「Figma」（新标签页打开设计稿 UI Kits 文件）；
  文章的先后顺序、分组与外链都登记在 `src/data/start-order.ts`（`START_GROUPS`），做法与指南相同：`scripts/start-source.ts` 校验文件与登记一一对应、`virtual:ddmc-start` 给外壳常驻的目录只带 slug 与标题、
  正文按需加载（`data/start.ts`、`pages/start/StartPage.tsx`，与指南页共用 `pages/guides/ArticlePage.tsx`）。`/start` 跳到第一篇。
  **首页 `/` 默认显示「简介」**（设计负责人 2026-11-10）：`/` 与 `/start` 一样替换跳到第一篇 `/start/introduction`（`App.tsx` 的 `SectionIndex`，外壳不重挂）。原来 `/` 是一页写着各栏目小标签的首页，已删。
- **设计变量** `/tokens/:category`：各类别的变量路径、中文名与取值，外加「普查与覆盖」；`/tokens` 跳到第一个类别。原来还有「组件值」页（`/tokens/component`），2026-10-09 设计负责人同意舍弃（与各组件页的「设计变量」一节重复），旧地址跳到组件总览 `/components`。组件值只在组件页上：「设计变量」一节列组件实现真正用到的（`pnpm manifest` 的使用清单），没用到、又要保留的（普查里有取值只靠它覆盖）写在所属组件 `rules.md` 的「已登记、尚未使用的设计变量」一节；组件确实用到、但用法在组件目录之外、清单扫不到的（如 Menu 经 `packages/ui/src/token-values.ts` 用 `menu.arrow-right`）写在「间接使用的设计变量」一节。两节都是表格，第一列是反引号包着的变量路径、第二列是反引号包着的取值（与设计变量栏目显示的取值写法相同），`test/component-token-visibility.test.ts` 守着「每一条组件值都在使用清单或这两节之一」，并核对取值、不许与使用清单重复；全站搜索不收组件值。设计变量页原来标题旁边有一个页内搜索框，设计负责人 2026-10-14 要求去掉（「去掉组件页面内的搜索」），查找统一走全站搜索（见下面「外壳」）。
- **组件** `/components`：总览（每张卡片是组件第一个示例的缩略图）；`/components/:name` 是 95 个组件、楼层、骨架的详情页——用法、示例
  （预览 iframe 与代码）、使用规则、API 参考、设计变量，右上角「复制为 Markdown」可以贴给 AI。
  总览缩略图（设计负责人 2026-10-09：组件在卡片里水平、垂直居中，参照 HeroUI 的组件总览；同日第二次调整：组件要清晰、外围不要白色背景）是单独生成、
  提交在 `src/thumbnails/` 的图：`pnpm docs:thumbnails`（`scripts/generate-thumbnails.ts`）起一个文档站开发服务器，用 Playwright 按设备框视口（`layout.screen`）、
  设计变量 `docs.overview-thumbnail-density`（3）的设备像素比、透明背景渲染每个契约的第一个示例（渲染方式与各包的截图基准一致），裁到组件内容
  （不透明的像素，淡阴影也算），存成无损 WebP；`manifest.json` 是每张图的 CSS 尺寸与是不是整屏，`sources.json` 是生成记录。卡片里组件外围就是缩略框的舞台色，
  组件自己的底色（按钮的绿、卡片的白）在图里；放得下按真实尺寸，放不下（整屏的浮层、骨架，宽的楼层）等比缩小，内容不会被裁掉，也不顶到缩略框内沿。
  浮层（Dialog、Sheet、Toast、Menu）只显示组件本身（弹窗卡片、半屏面板、提示气泡、菜单卡片），ImageViewer（本身是整屏组件）与骨架整屏显示——设计负责人 2026-10-14：
  「弹窗组件画布内的设备和透明遮罩去掉，仅保留弹窗本身即可」，同日「其他浮层组件也一起改」。组件页的示例预览与缩略图的取景页给这四个契约的示例套上
  `@ddmc-ds/ui/overlay-in-place` 的 `OverlayInPlace`（清单 `src/preview/in-place-overlays.ts`），示例源码不变，画布里没有整屏容器与遮罩，
  预览 iframe 的高度跟着组件走，四周照普通组件留预览内边距（半屏面板左右不留，宽度仍是设备宽）。组件页的示例预览仍按设备宽度真实排版。
  **改了示例或组件外观（各包的截图基准图跟着更新）之后要重跑 `pnpm docs:thumbnails`**：`test/thumbnails.test.ts` 核对每张缩略图记下的第一个示例、
  示例源码与截图基准图的哈希，以及每张 webp 自己的哈希（`sources.json`），对不上就失败；就地展示的四个浮层画的是就地展示的样子、截图基准图却是真实的整屏浮层，
  所以这四条另记就地展示相关文件（清单、上下文与 Provider 模块、`overlay-in-place.css`、`DeviceProvider.tsx`、组件自己的源文件）的哈希（`inPlaceHashes`），改了它们也要重跑。示例源码的哈希只覆盖那一个示例函数自己的代码，示例引入的组件实现、
  依赖、设计变量不在里面——组件外观变了靠截图基准图的哈希间接发现，只在 3 倍像素或透明区域才看得出的变化发现不了，改了这类东西要自己重跑。
  只在 macOS 上生成（截图基准图是 macOS 上的 Chromium 截的），生成环境（平台、Playwright 与 Chromium 版本）记在 `sources.json` 里。
  组件暗黑模式 D5 起每个契约还有一张暗色缩略图（`src/thumbnails/dark/`，同一套生成：同一个示例在 `data-theme="dark"` 下渲染，对应暗色截图基准图），
  总览页按外壳当前的深浅色只加载其中一套，切换主题时才加载另一套。原来深色主题下没有自己底色、又是深色的组件（图标、黑字）在深色缩略框上看不清，
  换成暗色缩略图后它们是浅色的。
  留白、空隙、整屏圆角的取值是代为决定的，见验收记录 §12。
  所有组件的预览舞台、设备框与总览缩略区都用组件的页面底色（`docs.color.preview-stage` 引用 `color.bg.page`，浅色 #F5F5F5、深色 #0C0C0C）：
  设计负责人 2026-10-14 先决定浮层「画布改用页面底色」（去掉遮罩之后白色的弹窗卡片、半屏面板落在白色舞台上看不出边界），同日推广到全部组件与总览卡片，
  像组件放在真实页面上；底色铺满整个舞台，预览 iframe 里面仍是透明的，组件不加阴影、不加描边。
  示例预览与页面预览的设备框没有描边（同一天的要求），只有圆角（页面预览 2026-10-13 起装在手机外壳的屏幕里，圆角看不出来，见下面「页面」）；画布与舞台同色（`docs.color.preview-canvas` 浅深都引用舞台 `docs.color.preview-stage`），看不出设备框的边界——设计负责人 2026-10-13 要求去掉深色画布的黑色底（原来取页面底 #0C0C0C）。
- **页面** `/pages`：总览（页面默认状态缩小后的实时预览）；`/pages/:id` 是页面预览，可以切换状态。
  两处的页面预览外面都是手机外壳（设计负责人 2026-10-13：「设备框画布是否可以只在 app 页面上显示，也许可以增加用户的真实感」）——`@ddmc-ds/ui/device-shell`
  的 `DeviceShell`，iPhone 16 Pro 外观、去掉顶部的灵动岛（设计负责人 2026-10-14），与导出查看器同一个；组件页的示例预览不加。两处的外壳都直接放在页面底色上：
  原来外面还有一块预览舞台（浅色白色、1px 边框、圆角），设计负责人 2026-10-14 要求去掉（「已经有设备框了，白色背景有些多余」），深色下靠机身边缘的深灰（`device-shell.edge-color`）看出轮廓；
  组件总览的缩略框不变（组件缩略图仍落在舞台上）。页面详情里外壳居中，屏幕里的 iframe 仍是参考机型整宽整高，
  外壳比视口高时整页竖向滚动、不缩放，手机宽度下放外壳的那一层（`.docs-page-frame`）横向滚动、不撑宽整页——紧凑模式下这一层左右各伸出正文的边距、再用同样的内边距补回，
  与视口同宽，外壳的切口落在屏幕边缘、起点仍与正文左沿对齐；总览卡片里外壳与页面一起按卡片宽度缩放（缩放比 = 缩略区宽 / 外壳宽，运行时量），
  缩略区没有留白，外壳与下面的标题左对齐、与卡片同宽，外壳底到标题是卡片的间距 `--space-9`（评审修复，2026-10-14；原来四周留 `--space-16`），外壳整个在缩略区里、各卡片一样高。深浅两个主题机身都是黑色（`device-shell.*` 设计变量没有深色取值）。
  外壳画在这份文档里、页面在预览 iframe 里，两处的预览地址都带 `shell=1`：预览页按它把页面放进 `InDeviceShell`（外壳上下文；2026-10-28 起状态栏不再画灵动岛，外壳内外视觉一致，原来靠它隐藏的状态栏胶囊已经不存在了）。
- **指南** `/guides/:slug`：`docs/guides/` 下的 `.md` / `.mdx`，顺序由 `src/data/guides-order.ts` 决定，每篇单独按需加载；
  `/guides` 跳到第一篇。
- **覆盖率** `/coverage`：设计变量覆盖率看板，单页栏目，没有左侧目录。

## llms.txt

文档站在开发服务器和 `pnpm docs:build` 的产物里都提供给 AI 读的 Markdown（设计说明 2026-11-10 §5），仓库里不提交生成物：

- `/llms.txt`：简介加目录，每项一行（名称、一句话、指向单项 Markdown 的相对链接）；`/llms-full.txt`：目录里的全部内容拼成的一份全文；`/llms/<类别>/<名称>.md`：单项，类别是 `start`、`guides`、`components`、`tokens`、`pages`。
- 内容来自文档站自己用的那一份（`scripts/llms-source.ts`）：组件、楼层、骨架与组件页「复制为 Markdown」用同一个函数拼，逐字一致（`test/browser/llms.test.tsx` 在浏览器里把组件页的加载函数跑一遍再比对）；使用规则里的「## 组件状态」一节是过程记录，这两处都不收（`stripStatusSection`），状态由「状态：…」一行说明，组件页上的使用规则仍完整显示；设计变量与设计变量页、搜索索引同一份格式化；
  快速入门与指南是原文，里面的站内链接换成相对的 `.md` 路径、换不了的只留文字，不留死链；页面是 `page.json` 原文加骨架、状态、用到的楼层。覆盖率看板、治理决定、环境变量一概不收。
- 开发服务器（`scripts/llms-plugin.ts`）第一次请求时生成并缓存，仓库里任何文件有改动就丢掉缓存，刷新即可看到新的；生产构建在 `generateBundle` 里作为静态资源输出，路径相同。
- 总体积在 1.7 MB 左右、全文约 0.85 MB（2026-11-10 实测，生成约 0.6 秒）；全文大到不合适时先和设计负责人商量怎么裁，不自己砍。

## 设计变量页展示约定（设计负责人 2026-10-16 确认）

- 展示层可隐藏部分原始值与样式，底层变量保留。文字页隐藏原始字号、行高、字间距示例与三条紧凑或宽松行高样式，间距页隐藏原始值；相关测试核对当前可见内容。
- 文档站自身页面使用 `docs-*` 颜色类或 `--docs-color-*` 变量。说明文字和注释提到遮罩时写变量名 `color.bg.mask`，避免写成颜色工具类；透明度页的遮罩预览用 `docs.color.mask-preview` 黑色，叠加 `opacity.mask`。

## 写指南

- 指南放在仓库根的 `docs/guides/`，`.md` 或 `.mdx` 都行，新增时在 `src/data/guides-order.ts` 登记顺序；第一个一级标题是指南标题。
- 二、三级标题的 id 在构建期按标题文字生成（`src/layout/heading-slug.ts`，运行时给其余页面补 id 用同一个函数）：英文转小写，中文原样，标点与符号去掉（只留 `-`、`_`），空白连成一个 `-`；
  同一页重名的依次加 `-2`、`-3`；作者手写的 id 优先，不会被自动生成的撞掉。所以改标题文字会改它的 id，指向旧 id 的链接要同步改。
- 指南里的站内链接：路径能匹配文档站某条路由的走路由（不整页刷新，`/guides/` 下的 `.md`、`.mdx` 后缀会去掉），不是路由的站内地址（如 `/preview.html`、`/third-party-notices.txt`）走原生链接；带协议的是外链，原样输出。
- 围栏代码自动语法高亮：标 `tsx`、`ts`、`json`、`bash`（`sh`、`shell`）的会上色，别的语言或没标语言显示纯文本，不报错。
- 支持 GFM：管道表格、任务列表、裸网址、删除线。删除线只认 `~~双波浪线~~`，`3~5 天` 这样的单个波浪线原样显示。
- `.md` 按普通 Markdown 编译，**不支持原始 HTML**：`<kbd>K</kbd>` 这样的标签会被丢掉、只剩里面的文字（不报错）。要用 HTML 或组件就写成
  `.mdx`，用 JSX。`.md` 里的 `<文件1>`、`{color.text.primary}` 这类不是标签的尖括号与花括号原样显示。

## 写快速入门文章

- 文章放在仓库根的 `docs/quick-start/`，**只用 `.md`**（原文要原样进 llms.txt，所以不用 JSX），新增时在 `src/data/start-order.ts` 登记所在的组和顺序；第一个一级标题是目录里显示的名称。
- 编译、标题 id、站内链接、代码高亮、GFM 与 `.md` 不支持原始 HTML 的规矩都和指南一样，见上一节。站内链接写路由形式（`/start/quick-start`、`/guides/tokens`），llms.txt 会自动换成相对的 `.md` 路径。
- 文章里写的每条 `pnpm` 命令都要是根 `package.json` 里真实存在的脚本，站内链接都要指向真实路由（`test/start.test.ts` 守着）。
- 不写会过期的数字（变量个数、组件个数）；仓库里没有的能力（如 MCP 服务）照实写「目前没有」，不假装有。

## 外壳

- ⌘K / Ctrl+K 或点顶部搜索框打开全站搜索（组件、楼层与骨架、设计变量、页面、指南、快速入门），索引在构建期生成、第一次打开时才加载。设计变量按路径、中文名、取值都能找到：取值收浅色的，夜间取值不同的也收（输入 `#515151` 既能找到原始色 `color.neutral.675`，也能找到夜间取值是它的 `color.border.divider`、`color.border.subtle`），与设计变量页上写着的取值一致（`scripts/search-index-plugin.ts`）。取值不带 `#`（`515151`）、路径中间带点的一段（`border.divider`）也能找到（`src/search/search-core.ts` 在切分命中那一档给词补写法，不加进索引）；
  按取值命中时，副标题后面写出命中的是哪个取值（「取值」「浅色取值」「夜间取值」），路径、中文名已经说明了为什么命中的不写。
- 深浅色图标分段切换（太阳 / 月亮 / 显示器，可访问名称是「浅色 / 深色 / 跟随系统」，只有 aria-label、没有悬停提示）。选择存在浏览器本地存储里，
  外壳写 `<html data-theme>`（解析后的浅色或深色）与 `<html data-theme-mode>`（选择本身）。组件暗黑模式 D5 起组件与页面预览（iframe）也跟着：
  预览的根节点在外壳选浅色、深色时写同样的 `data-theme`，选跟随系统时不写、自己跟随系统（`src/preview/preview-theme.ts`；首次绘制前由 `preview.html`
  里的脚本写一次，预览与外壳的 color-scheme 一致，iframe 里不会先闪一块白底），外壳切换时已经加载的预览跟着变，不重新加载。预览盯外壳用的观察者
  登记在外壳的 `<html>` 上，预览 pagehide（iframe 被移除、页面离开）时断开，否则 iframe 移除后整个预览环境回收不掉（组件暗黑模式整体评审 I1）。
  设计变量页写外壳当前主题的取值，夜间取值不同的括号里写另一个；组件页「设计变量」一节只写当前主题的取值（从 CSS 读出），切换后重新读。
- 外壳与页面上的图标（搜索、菜单、关闭、复制与已复制、外链、本页目录标题、深浅色切换、下拉框的箭头）对齐 HeroUI：heroui.com 的外壳用 lucide，
  HeroUI 自己的组件用 Gravity UI 图标，文档站在同一处用同一个图标——`lucide-react`（ISC，固定 0.533.0，原因见 `src/icons/DocsIcon.tsx`）与
  `@gravity-ui/icons`（MIT），只加在本包里，按名字引入、只打包用到的，经 `DocsIcon` 渲染（对读屏隐藏，尺寸取 `--size-*` 变量）。
  叮咚自己的 `Icon` 只留在 Icon 组件页的「全部图标」图库和设计变量·版式页的机型示意里。
- 下拉框：文档站的下拉框（页面详情的「状态」、动效页的「时长」「缓动」）都用 `src/controls/DocsSelect.tsx`（设计负责人 2026-10-14「下拉框的样式修复一下」）：
  仍是原生 `<select>`（系统的选项弹层、键盘操作与读屏照旧），只改外观——`appearance: none`、Gravity UI 的 chevron-down 箭头，高度、圆角、左内边距、字号与顶部搜索框一致
  （32、12、10、`docs.text.nav`），1px 边框、卡片底；悬停时箭头变成正文色，键盘焦点是浏览器默认的焦点环，禁用时变弱。样式在 `src/styles/controls.css`。
  新加下拉框用它，不要再给原生 `<select>` 写一串类名。导出查看器的工具条（`apps/export`）的两个下拉框没有换，还是浏览器自带外观。
  动效页挨着下拉框的「播放」用同一份样式表里的 `.docs-accent-button`：与下拉框同高（32），高度、内边距、全圆角、文字取链接小标签，颜色是强调色。
- 锚点：点右侧本页目录的条目用路由把 `#标题` 写进地址栏（replace，不新增历史记录，不整页跳转）；二、三级标题末尾有 `#` 锚点链接（`DocsHeading`，悬停标题或键盘聚焦链接时显示，
  可访问名称是「链接到本节：标题」）；打开带 `#标题` 的地址后，目标定位完还会继续钉住一阵——上方按需加载的内容让它挪位置就重新定位，用户滚动、按键、点击、窗口失去焦点，或版面连续 3 秒没让目标挪动，就松开（`src/layout/useHashScroll.ts`）。
  标题 id 不依赖本页目录是否显示，1280 以下同样有 id。
- 代码语法高亮：Shiki，细粒度引入（`shiki/core` + JavaScript 正则引擎，只带 tsx、json、shellscript 三种语法；`ts` 借 tsx，`bash`/`sh`/`shell` 借 shellscript），
  在按需 chunk 里（`src/code/`，经 `React.lazy` 引入，gzip 约 78 KB，不进首屏）。配色是 Shiki 的 CSS 变量主题：每个记号类别对应一个 `docs.color.code-*` 设计变量（浅色、深色各 8 个），颜色写在样式表里，
  不写在 JS 里。`CodeBlock`（示例代码、引入代码）、指南和组件页使用规则里的围栏代码是同一套；复制按钮复制的是原文；认不出的语言、还没加载完、加载失败时都显示纯文本。
- 左侧目录随栏目变化；右侧本页目录从正文的二、三级标题生成，宽度 ≥ 1280 才显示。窄于 1024 时左侧目录收进抽屉；窄于 640（手机）
  时进入紧凑模式：顶部栏与正文收紧、搜索框只留图标。断点都是 `docs.breakpoint-*` 变量。
- 每个页面有自己的浏览器标题（「页面 · 栏目 · 叮咚设计系统」）；按需加载的部分下载失败时，正文显示「加载失败，请刷新页面重试。」，
  外壳照常。

## 暗黑模式

组件暗黑模式（使用方法见指南 `docs/guides/dark-mode.md`，验收记录 `docs/superpowers/reports/2026-10-13-dark-mode-acceptance.md`）在文档站里的落点：

- **外壳与预览分开取色**：外壳自己的 `docs.*` 设计变量只认外壳写在根节点上的 `data-theme`，不跟随系统（`tokens.css` 的跟随系统块里没有 `--docs-*`），
  因为外壳有自己的三态切换。组件与页面预览在 iframe 里，根节点按外壳的选择写 `data-theme`（跟随系统时不写），见上面「外壳」一节与 `src/preview/preview-theme.ts`。
  外壳正文样式按预览根节点上的 `data-docs-preview` 排除预览（`src/styles/theme.css`），预览的正文颜色取组件的主要文字色。
- **设备框与舞台**：设备框的画布 `docs.color.preview-canvas` 与舞台 `docs.color.preview-stage` 同色（浅深都引用舞台；设计负责人 2026-10-13
  要求去掉深色画布的黑色底）；舞台是组件的页面底 `color.bg.page`（浅色 #F5F5F5、深色 #0C0C0C；设计负责人 2026-10-14 决定所有组件的画布用页面底色，原来浅色白色、深色 #1A1A1A）；预览文档里组件示例的外层不画页面底，组件直接落在舞台上，页面预览是整页、骨架自己画页面底（那是页面本身）。
  页面预览（页面详情、总览卡片）的设备框装在手机外壳里，外壳机身两个主题都是黑色；外壳外面没有舞台，直接是页面底色（设计负责人 2026-10-14）。
  深色下舞台比下面接着的代码面板（#1A1A1A）暗一档；`docs.color.stage` 只给设计变量页的阴影、圆角演示块，两种主题都是白色。测试 `test/browser/component-stage.test.tsx`。
  设备容器只在暗黑模式下自成层叠上下文（`@ddmc-ds/ui` 的 `dark-only.css`），整屏蒙层不会盖到设备框外面。
- **取值按主题**：设计变量页写当前主题的取值，夜间不同的括号里写另一个（全站搜索两个取值都收）（`src/data/tokens.ts` 的 `tokenValueText`）；组件页「设计变量」一节只写当前主题的取值；所有行共用一个观察外壳主题的 MutationObserver（`src/theme/useDocsTheme.ts`）。
- **缩略图**：总览缩略图深浅各一套（`src/thumbnails/`、`src/thumbnails/dark/`），`pnpm docs:thumbnails` 一起生成，按外壳当前主题只加载一套（见上面「栏目」一节）。
- **测试**：`test/browser/preview-theme.test.tsx` 核对预览跟着外壳切换、首绘前写好主题（iframe 不闪白底）；系统深色下的「跟随系统」单独一个 Vitest project
  `system-dark`（Playwright 浏览器上下文就是系统深色，用例在 `test/system-dark/`），不在 "browser" project 的页面上临时切系统配色。

## 命令

- `pnpm docs:dev`（根目录）/ `pnpm dev`（本目录）：启动开发服务器。开发服务器运行期间新建的页面目录、新增的指南文件要重启才出现。
- `pnpm docs:build`（根目录）/ `pnpm build`（本目录）：产出 `dist/`，两个构建入口——`index.html`（外壳）与 `preview.html`
  （组件/页面预览 iframe，见 `vite.config.ts` 顶部注释）。同时生成 `dist/third-party-notices.txt`：产物里带着的第三方包（React、react-dom、
  react-router、marked、zod、antd-mobile、两个图标包、Tailwind 的预设样式等）的名称、版本、许可证与随包的许可证文件原文，是构建时从模块图里
  算出来的，不手写（`scripts/third-party-notices.ts` 顶部说明了算法，以及为什么不用 `pnpm licenses list --prod`）。文件以 UTF-8 BOM 开头：
  `vite preview` 之类按扩展名给 `text/plain`、不带 charset 的静态服务器，浏览器也能按 UTF-8 显示里面的中文。每一页的页脚有一个「第三方许可声明」
  链接指向它。开发服务器不生成这份文件：开发时点这个链接，开发服务器按单页应用回退返回 HTTP 200（内容是 `index.html`），新标签页里是站内的
  「没有找到这个页面。」，要看声明请用 `pnpm build` 之后的 `vite preview`。
- `pnpm test` / `pnpm typecheck`：本目录测试与类型检查。`test/build-lazy.test.ts` 用字节预算和结构断言守着首屏的边界：
  预算数字不要改，超了先查是什么混进了首屏。组件页的「设计变量」一节读 `dist-manifest/`（git 忽略的构建产物），浏览器测试开始前
  由 `test/global-setup.ts` 每次都重新生成（跑 `pnpm manifest` 背后的同一个脚本，约 0.3 秒，写到临时目录再原子地换过去），干净检出上不用先 `pnpm manifest`，旧清单也不会被沿用。文档站读的两份清单（`components.json`、`blocks.json`）在构建时只留用到的字段（名称、中文名、层级、设计变量的路径与中文名与 CSS 变量名），
  由 `scripts/manifest-fields-plugin.ts` 裁剪（`src/data/manifest.ts` 的 glob 带 `?docs-fields` 后缀）；使用规则正文读各组件自己的 `rules.md`，不走清单。开发服务器预打包 Shiki（`scripts/optimize-deps.ts` 一份列表，测试配置共用），免得第一次打开带代码的页面时整页刷新。

## 部署 `dist/` 时的注意事项

1. **深链接要回退到 `index.html`**：外壳用 BrowserRouter，`/components/Button`、`/guides/tokens` 这样的地址在 `dist/` 里
   没有对应的文件。静态托管时要配「找不到文件就返回 `index.html`」的回退（状态码 200），否则直接打开或刷新这些地址是 404。
   只对不存在的路径回退：`preview.html`、`assets/` 下的文件都是真实文件，要原样返回。
2. **回退与重写都要原样保留查询字符串**：`preview.html` 靠查询字符串（`?kind=component&name=&demo=`、`?kind=page&id=&shell=1`）挑选
   要渲染的内容，不是路径参数。常见的「清爽 URL」或单页应用重写规则如果丢弃、不透传 query（比如某些 `serve -s` /
   `serve --single` 式的配置），预览 iframe 打开后拿不到 `kind`/`name`/`demo`，渲染不出内容。
3. 用 `vite preview`（对未知路径回退到 `index.html`，并按原样转发查询字符串）验证；换成别的静态服务器时，按上面两条核对它的
   回退与重写规则。

### 用 Docker 部署（Dokploy 等）

仓库根目录有 `Dockerfile`：在 Node 24 里 `pnpm install` 并 `pnpm docs:build`，再把 `dist/` 交给 nginx，配置在本目录的 `nginx.conf`
（深链接回退、`.md` 文件的类型、构建产物长缓存，对应上面的注意事项）。容器对外端口是 80。

- Dokploy：代码来源选 GitLab 仓库，构建方式选 Dockerfile，Dockerfile 路径填 `Dockerfile`，构建路径填 `/`，域名的容器端口填 80。
  不要选 Nixpacks：它会装死版本的 corepack（0.24.1），带不起仓库锁定的 pnpm，装依赖一步就报错。
- 本机验证：`docker build -t ddmc-ds-docs .`，再 `docker run --rm -p 8080:80 ddmc-ds-docs`，打开 `http://localhost:8080`。
- 构建在容器里装全部依赖并构建整个文档站，要访问 npm 仓库，机器需要联网，内存别太小。

## 文档站的 20px 布局变量（2026-11-03）

头部、主内容容器和页脚的左右内边距使用 `docs.container-padding-x`；正文无序、有序列表的左侧缩进使用 `docs.list-indent`。两者都引用 `dimension.20`，由现有 20px 取值迁移，保持布局不变；公共间距阶梯不再登记 20px。

第三级目录项（使用规则的三级标题，`data-level="4"`）使用 `docs.toc-level-4-indent`（36px，引用 `dimension.36`）；沿用第二级 24px 再缩进 12px 的现有布局。
