# 文档站三处整理：去掉设计变量页的页内搜索、页面预览去掉白色舞台、下拉框换成统一样式（证据与报告）

- 分支 `fix/docs-polish`（工作树 `.claude/worktrees/docs-polish`），基于 main `014d2115`；没有合并、没有推送。
- 出处：设计负责人 2026-10-14 的三条要求（附了截图）——「去掉组件页面内的搜索」（附图是「设计变量 · 颜色」页标题右边的搜索框）、
  「去掉“页面”的白色背景，因为已经有设备框了，白色背景有些多余」、「下拉框的样式修复一下」（附图是 `/pages/cart` 的「状态」下拉框）。
- 提交：

  | 提交 | 内容 |
  | --- | --- |
  | `abc0b530` | 去掉设计变量页的页内搜索；全站搜索的设计变量条目补收夜间取值 |
  | `a350f54e` | 页面详情、页面总览的页面预览去掉白色舞台（底色、边框、圆角），`docs.color.preview-stage` 的说明改写，`pnpm tokens:build` 并提交 dist |
  | `f11178b2` | 新增 `controls/DocsSelect.tsx` 与 `styles/controls.css`，三处下拉框换上 |
  | `b51dad69` | 全量测试里结构守卫拦下 `a350f54e` 新加的写死视口 `page.viewport(390, 844)`，改为取 `layout.screen`（见「门禁」） |
  | 本提交 | 本报告与证据 |

## 1. 去掉设计变量页的页内搜索

**改了什么**

- `apps/docs/src/pages/tokens/TokensPage.tsx`：标题旁的 `TokenSearch` 与输入后替换正文的 `TokenSearchResults` 去掉，标题区只剩一级标题与导语（与别的栏目一样），
  正文直接是这个类别的内容。`TokenSearch.tsx` 删除。
- `apps/docs/src/data/tokens.ts`：`searchTokens` 只有 `TokenSearch` 在用，删除。`tokenValueText`（设计变量页的取值一行）、`hasDarkValue`、`formatTokenValue`、
  `categoryRouteFor`、`allCategorizedTokens` 还有别的使用者（`TokenRow`、全站搜索索引、`token-orphans` 测试），保留。
- 全站搜索（⌘K）按取值找设计变量的能力核对（`apps/docs/scripts/search-index-plugin.ts`）：
  - **原来就认浅色取值**：设计变量条目的可搜索文字是 `[路径, formatTokenValue(token)]`（方案 §6「设计变量：路径、中文名、取值文本，所以能按色值搜索」），
    `formatTokenValue` 与设计变量页上写的取值是同一份格式化。输入 `16px` 本来就能找到 `dimension.16`、`space.16`（用例里留着这一条作对照，它在 RED 时就是通过的）。
  - **不认夜间取值**：页内搜索按浅色、深色两个取值都能找（`searchTokens` 两个都比），全站搜索只收浅色。输入 `#515151` 原来只找到原始色 `color.neutral.675`，
    找不到夜间取值是它的 `color.border.divider`（描边·分割线）、`color.border.subtle`（描边·浅）。
  - **补上**：夜间取值与浅色不同的（399 个设计变量条目里 27 个），把夜间取值加进可搜索文字（`[路径, 浅色取值, 夜间取值]`）。只加取值：标题、副标题、链接、分组，
    以及 `search-core.ts` 的匹配与排序规则都没动。搜索索引（第一次打开搜索弹窗才加载，不进首屏）多 287 个字符。
- 「组件值在各组件页的『设计变量』一节」这句原来写在页内搜索的无结果提示里，**没有挪**：设计变量页的导语本来就写着「只服务某一个组件的组件值列在各组件页的『设计变量』一节」
  （`TOKENS_LEAD`，每个类别页都有）；全站搜索的无结果提示是给全部内容（组件、页面、指南）的，加一句只针对设计变量的话，搜组件、页面没有结果时也会出现，不合适。
- 注释与文档同步：`data/token-categories.ts`、`pages/components/IconGallery.tsx`、`data/tokens.ts` 里提到 `TokenSearch`/`searchTokens` 的注释；`apps/docs/README.md`
  （「设计变量栏目的搜索与全站搜索都不再收组件值」「设计变量页（和设计变量搜索的结果）」两处，另在「外壳」一节写明全站搜索按浅色、夜间取值都能找）；
  指南 `docs/guides/dark-mode.md` 的「设计变量页（和设计变量搜索的结果）」一句（这一处随第 2 项的提交 `a350f54e` 一起改，提交说明里写了）。
  指南 `getting-started.mdx` 只提到 ⌘K 全站搜索，没有页内搜索，不用改。方案文档（`docs/superpowers/specs/`）是历史记录，没有改。

## 2. 页面预览去掉白色舞台

**改了什么**（`apps/docs/src/styles/overview.css`）

- 页面详情 `/pages/:id` 的 `.docs-page-frame`：去掉预览舞台底色（浅色白、深色 `#1A1A1A`）、1px 边框、`--radius-12` 圆角与 `docs.example-preview-padding`（40）内边距，
  手机外壳直接放在页面底色上（浅色 `#F5F5F5`、深色黑色）。保留 `display: flex; justify-content: safe center; overflow-x: auto`：居中，窄屏时这一层自己横向滚动、不撑宽整页。
  类名沿用（测试与注释都按它找）。
- 页面总览 `/pages` 卡片的缩略区 `.docs-page-thumb`：同样去掉底色、1px 边框与圆角（`PagesOverview.tsx` 去掉 `docs-border` 类），缩小的外壳直接放在页面底色上；
  四周 `--space-16` 的留白、`overflow: hidden`（量好缩放比之前的兜底高度要裁住外壳）、缩放算法、卡片下面的标题、id、状态数都照旧。卡片仍是链接，键盘焦点照旧是浏览器默认的焦点环。
- **组件总览 `/components` 的缩略框 `.docs-overview-thumb` 没动**，组件页示例预览区 `.docs-example-preview` 也没动。
- 深色下外壳的轮廓靠机身边缘的深灰（`device-shell.edge-color`，`#4D4D4D`）在黑色页面底上看出来，见截图 `compare-page-detail-dark.png`、`compare-pages-overview-dark.png`。

**去掉的变量清单：没有。** 逐个核对了舞台相关的变量，去掉页面舞台以后都还有别的使用者：

| 变量 | 还在用的地方 | 处理 |
| --- | --- | --- |
| `docs.color.preview-stage` | 组件页示例预览区 `.docs-example-preview`（`component-page.css`）、组件总览缩略框 `.docs-overview-thumb`（`overview.css`） | 保留；说明（`docs.json`）原来写「组件与页面预览区……页面预览页里设备框外面的一圈……页面总览的缩略图框」，改写成现在的用途并写明页面这两处 2026-10-14 去掉，`pnpm tokens:build` 后 `tokens.json`、`tokens-lite.json` 跟着变（只有这一条说明与生成时间） |
| `docs.example-preview-padding` | 组件页示例预览区 | 保留，说明本来就只写「示例卡片预览区内边距」 |
| `docs.color.preview-canvas` | 设备框画布（组件示例的 `.docs-preview-device`、页面详情外壳屏幕里的设备框、页面总览缩略图外壳屏幕 `.docs-page-thumb-screen` 与 iframe 的底） | 保留 |
| `docs.color.border` | 全站的分隔线、边框 | 保留 |

- 文档同步：`apps/docs/README.md`「页面」一节与「暗黑模式 · 设备框与舞台」、指南 `dark-mode.md`、`PagePreview.tsx`/`PagesOverview.tsx` 的注释。

## 3. 下拉框换成统一样式

**改了什么**

- 新增 `apps/docs/src/controls/DocsSelect.tsx`：仍是原生 `<select>`（系统的选项弹层、键盘操作、读屏都照旧，可访问名称照旧由外面的 `<label>` 给），外面包一层 `span.docs-select`，
  右侧盖一个向下箭头（Gravity UI 的 `ChevronDown`，经 `DocsIcon` 渲染：对读屏隐藏，`pointer-events: none` 不挡点击）。不收 `className`（外观统一由它定），也不收 `multiple`、`size`（那是列表框）。
- 新增 `apps/docs/src/styles/controls.css`（`docs.css` 里接在 `shell.css` 后面）：`appearance: none`；高度、圆角、内边距、字号见下面「取舍」；1px 边框 `docs.color.border`、底色 `docs.color.surface`、
  文字 `docs.color.fg`；悬停时箭头从 `docs.color.fg-muted` 变成 `docs.color.fg`；键盘焦点是浏览器默认的焦点环；禁用时文字与箭头是 `docs.color.fg-subtle`、光标 `not-allowed`。
  手形光标并进 `shell.css` 那张「可点的控件」列表（`.docs-select-input`）。只用已有设计变量，**没有新增 `docs.*` 变量**。
- 三处换上：页面详情的「状态」（`PagePreview.tsx`）、动效页的「时长」「缓动」（`MotionScale.tsx`）。原来三处写着同一串类名
  `rounded-8 border docs-border docs-bg-surface px-9 py-4 type-standard-12 docs-fg`，`appearance: auto`。
- `apps/docs/README.md`「外壳」一节加一条「下拉框」，图标清单里加「下拉框的箭头」。

**导出查看器的两个下拉框（这次不动）现在的样子**（`apps/export/src/viewer/Viewer.tsx` 的工具条「状态」「主题」；截图 `screenshots/export-viewer-toolbar-light.png`、`-dark.png`，
脚本 `scripts/viewer-shot.mjs`，打开 `pnpm export` 产出的 `dist-html/cart.html` 量的）：

- 原生 `<select>`，类名 `rounded-8 border border-default bg-card px-9 py-4 type-standard-12 text-primary`（与文档站这三处原来的写法一样，只是颜色用组件的语义颜色、不用 `docs.*`），
  `appearance: auto`（Chromium 自带的箭头与外观）；实测高 29、圆角 8、字号 12、内边距 4/9；浅色白底、`#E6E6E6` 边框，深色（跟随系统深色）`#1F1F1F` 底、`#2D2D2D` 边框。
- 同一行的「屏宽」「楼层轮廓」是 `@ddmc-ds/ui` 的 `Button`（small）。以后要统一时注意：查看器不能直接用 `DocsSelect`——它用的是文档站自己的 `docs.*` 变量与 Gravity UI 图标（只装在 `apps/docs`），
  查看器要用 `viewer.*`/组件语义变量与叮咚自己的图标；导出首页离 2253 KB 的预算只剩约 17 KB，加东西要看体积。

## 取舍（需求没写、自己定的）

1. **下拉框的尺寸取顶部搜索框的**（方案 §14 HeroUI 实测：400×32、圆角 12、内边距 6/6/6/10、字号 14/20）：高 `--size-32`、圆角 `--radius-12`、左内边距 `--space-10`、文字 `docs.text.nav`（与搜索框同一个类，
   汉字 12、英文数字 14）。右内边距 = `--space-10`（箭头离右边，与左边对称）+ `--size-16`（箭头）+ `--space-8`（箭头与文字的间距，同搜索框里图标与文字的间距），共 34。
   页面上的按钮里 32 高的还有链接小标签、「展开代码」，36 高的是「复制为 Markdown」胶囊按钮；下拉框是输入类控件，跟搜索框走。
2. **保留 1px 边框与卡片底**（沿用原来三处的边框与底色）：搜索框只放在页面底色上，可以不要边框；下拉框还放在动效页演示区的次级底（`docs.color.surface-muted`）上，
   深色下次级底与卡片底同为 `#1A1A1A`，没有边框就看不出框。
3. **悬停反馈是箭头变成正文色**：外壳其他控件都是「悬停时文字与图标变成正文色」（最终评审 I-2），下拉框里的文字本来就是正文色，所以变的是箭头。没有加悬停底色：
   卡片底再深一档在浅色页面底上会比页面底还深，深色下没有合适的现成变量。
4. **焦点环用浏览器默认的**：外壳其他控件（搜索框、栏目标签、按钮、卡片）都没有自定义焦点样式，用的都是浏览器默认的，下拉框保持一致；测试断言键盘焦点时 `:focus-visible` 成立、`outline` 不是 `none` 且有宽度。
5. **箭头用 Gravity UI 的 chevron-down**：文档站页面上的控件图标（复制、外链、源码）都取 Gravity UI，外壳（顶部栏、目录）取 lucide；下拉框在页面里，跟 Gravity UI。没有新增图片资源，图标包已在 `apps/docs` 依赖里。
6. **组件放在新目录 `src/controls/`**：`layout/` 是常驻外壳（`test/shell-imports.test.ts` 按目录守着「常驻部分不得静态引入重量级模块」），下拉框只在两个按需加载的页面里用，不属于外壳。
   构建后它是一个 701 字节的按需 chunk（`DocsSelect-*.js`），首屏入口里多了这个 chunk 的预加载登记（入口里查得到它的文件名）。
7. **「状态」「时长」「缓动」三个标签文字与动效页的「播放」按钮没有动**（还是 `type-standard-12`）：需求只说下拉框；动效页这一行现在是 32 高的下拉框挨着 12 号字的小「播放」按钮，见疑虑 3。
8. **页面详情放外壳的那一层不留内边距**：原来 40 的内边距是舞台的，舞台去掉后外壳与上面「状态」一行的距离用正文列已有的 24（`PagePreview` 的 `gap-24`，与标题区到「状态」一行相同）；
   桌面宽度下外壳在 816 宽的正文列里居中，两侧各空出约 196；窄屏时外壳从正文列左沿开始、在这一层里横向滚动（与原来一样，只是原来左边先有 40 的舞台内边距）。
9. **页面总览缩略区保留四周 16 的留白**：卡片宽度与缩放算法不变，各卡片照旧一样高；去掉 1px 边框后外壳能用的宽度多 2，缩放比略大一点（截图里看不出）。
10. **全站搜索只补夜间取值、不改匹配规则**：见疑虑 1。

## 测试（先 RED）

**RED**（`red/`，实现之前、只有测试改动时跑的）：

- `red/unit-search-index.txt`：`test/search-index.test.ts` 1 条失败——`color.border.divider` 的可搜索文字是 `['color.border.divider', '#E6E6E6']`，没有夜间取值 `#515151`。
- `red/browser.txt`：5 个文件 68 条用例里 26 条失败，原因都是要改的东西：页内搜索框还在（正文里有 1 个 input）、全站搜索 `#515151` 只找到 `color.neutral.675`；
  页面详情舞台、页面总览缩略区的底色是 `rgb(255, 255, 255)`/`rgb(26, 26, 26)`（应为透明）；三处下拉框 `appearance` 是 `auto`、没有箭头、禁用时光标是 `default`。
  当时就通过的 42 条是没变的行为或对照（`16px` 能找到、深浅两个主题下下拉框的底色与边框颜色本来就是这两个变量、改选项切换状态、组件总览缩略框照旧、卡片的键盘焦点环等）。
  RED 之后对 `docs-select.test.tsx` 只改了两处类型写法（`it.each` 的参数、`expect.poll` 的说明参数，`tsc` 报的），断言没变。

**新增与改写的用例**

- `test/browser/tokens-search.test.tsx`（改写）：原来 7 条都是页内搜索的（跨类别结果、「字号」「像素·16」、组件值不命中与无结果提示、十六进制取值、清空恢复、无结果提示），随页内搜索删掉；
  现在是「`/tokens/color`、`typography`、`motion` 没有页内搜索框，标题区只有标题与导语」与「全站搜索按取值找：`#515151` 找到 `color.neutral.675`、`color.border.divider`、`color.border.subtle`；
  `16px` 找到 `dimension.16`、`space.16`；按夜间取值找到的条目选中后跳到 `/tokens/color#token-color.border.divider`」。按中文名、路径的查找由 `search.test.tsx` 与 `test/search-core.test.ts` 覆盖。
- `test/search-index.test.ts`（新增 1 条）：每个设计变量条目的可搜索文字逐条等于「路径、浅色取值」，夜间取值不同的再加夜间取值。
- `test/browser/docs-select.test.tsx`（新文件，19 条）：三处各核对外观（`appearance: none`；高度等于 `--size-32` 也等于顶部搜索框；圆角等于 `--radius-12` 也等于搜索框；左内边距、字体与搜索框相同；四边 1px 实线；手形光标）、
  箭头（16×16、在框里靠右 `--space-10`、垂直居中、对读屏隐藏、不挡点击、右内边距让出箭头）、悬停（箭头变正文色）与键盘焦点（`:focus-visible`、`outline` 不是 `none`）、禁用（把页面上的下拉框设成 `disabled` 核对，
  文档站目前没有禁用的下拉框）、浅色与深色主题的底色、边框色、文字色；外加「`/pages/cart` 选『购物车空态』，预览地址带 `state=empty`」。原有的 `docs.test.tsx`「切换状态会改变 iframe 地址」没改，照样通过。
- `test/browser/pages-overview.test.tsx`：新增「卡片键盘聚焦有可见焦点环、回车进预览页」「对照：组件总览缩略框照旧是舞台色、1px 边框、`--radius-12`」「参考机型宽度（390，取自 `layout.screen`）下整页没有横向滚动，
  外壳在这一层里横向滚动、滚到两头都能看全，舞台没有底色与边框」。

**原有断言因为需求变了而改的，逐条**（每处都在测试注释里写了原来断言什么、为什么改）：

1. `pages-overview.test.tsx`「页面总览：深色外壳」：原来断言缩略框是舞台色 `rgb(26, 26, 26)`、`borderTopWidth` 1px、`overflow: hidden`（理由是圆角要裁住缩放的预览）、挂载后画布与缩略框同色；
   「浅色外壳里缩略图框是白色（对照）」断言白色。合并成按主题的两条：缩略区底色透明、四边 0、圆角 0，外壳在里面，挂载后的 iframe 与外壳屏幕的画布是 `preview-canvas`（浅色白、深色 `#1A1A1A`，取值没变）。
   `overflow: hidden` 的断言去掉了：圆角没了，它只剩「量好之前裁住外壳」的作用，样式里还在。
2. `pages-overview.test.tsx`「页面预览页：套着新外壳 · %s 主题下的舞台与设备框」：原来断言舞台是预览舞台色、1px 边框、设备框画布等于舞台；改为舞台底色透明、四边 0、圆角 0，设备框画布仍是 `preview-canvas`（取值没变）、
   不再与舞台比。设备框无描边、`--radius-12`、iframe 整宽整高、居中的断言照旧。
3. `device-shell.test.tsx`「外壳……外面是舞台」：原来断言 `.docs-page-frame` 的底色是舞台色；改为舞台底色透明、外壳外面露出的是页面底色（浅色 `#F5F5F5`、深色黑色）。其余断言不变。
4. `preview-theme.test.tsx` 两处：深色页面预览里「舞台 `rgb(26, 26, 26)`」改为透明（设备框画布 `rgb(26, 26, 26)` 的断言保留，只改说明文字）；页面总览「缩略图框的舞台 `rgb(26, 26, 26)`」改为缩略区透明，用例名跟着改。
5. `tokens-categories.test.tsx`：只改注释与一个用例名里「见下面搜索用例」的指向（那个用例随页内搜索删了），断言不变。

## 门禁（`gates/`，都在工作树里跑）

| 门禁 | 结果 | 日志 |
| --- | --- | --- |
| `pnpm tokens:build` | exit 0；构建后 `tokens.json`、`tokens-lite.json` 去掉 `generatedAt` 后与提交逐字段一致（构建每次都会改时间戳，比完还原） | `tokens-build.txt` |
| `pnpm -r run typecheck` | exit 0（`b51dad69`） | `typecheck.txt` |
| `pnpm lint:tokens` | 548 个文件，没有写死的数值 | `lint-tokens.txt` |
| `pnpm -r run test` | **第一次**（`f11178b2`）：`tools/structure` 的 `device-viewport` 守卫 1 条失败——新加的窄视口用例写了 `page.viewport(390, 844)`（D-7：手机宽度的视口要取 `layout.screen`），pnpm 在这里停下，后面的 `packages/page`、`apps/export`、`apps/docs` 没跑完（`test-first-run.txt`）。改成取 `values.layout.screen`（`b51dad69`）后**第二次**全量一次通过：tokens 410、token-lint 126、governance 119、ui 2132、figma 346、biz 455、blocks 1355、structure 1389、page 495、export 106（4 条跳过，原来就有）、docs 1367，共 8,300 条通过；没有偶发超时，没有单独重跑哪个文件 | `test.txt`、`test-first-run.txt` |
| `pnpm docs:build` | exit 0；首屏入口 JS 308,163 字节（预算 600,000）。上一个任务的证据记的基线首屏是 308,038（`2026-10-14-component-preview-height-evidence`），多 125 字节：入口里多了按需 chunk `DocsSelect-*.js` 的预加载登记（入口里查得到这个文件名），其余差异没有逐字节核对 | `docs-build.txt` |
| `pnpm export` | 7 页都在 2253 KB 以内；改前改后各页字节数完全相同（首页 2,289,901 → 2,289,901，余量照旧约 17 KB）——这次没有改 `apps/export`、`packages/*` 的代码，设计变量只改了一条 app 层 `docs.*` 的说明 | `export.txt`、`export-before.txt`、`export-before-bytes.txt` |
| `pnpm governance check --phase 0`…`6` | 没有漂移（输出里没有「漂移」提示）；阶段 0、1、2、3、6 照旧有原来的待确认项（退出码 1），4、5 没有待确认项；`governance/` 与普查目录都没改 | `governance.txt` |

覆盖率普查 99.5%（1810/1819）、41 条例外：普查目录与非 app 层设计变量都没改，`tools/figma` 的普查基线测试在全量测试里通过。

导出改前改后的字节数说明：工作树里首页是 2,289,901 字节，与任务说明给的主检出数字 2,289,742 差 159 字节，原因没有核实（产物里搜不到工作树路径）；改前、改后都在这个工作树里、同一套依赖下比，完全相同。

## 截图（`screenshots/`，1 倍像素；`scripts/shot.mjs` 截、`scripts/compose.mjs` 拼成左改前右改后）

「改前」是基线 `014d2115` 的工作区跑的开发服务器（还没有任何改动时），「改后」是实现之后的工作区，Playwright 的 Chromium。页面详情、页面总览只取正文区域。

| 文件 | 内容 |
| --- | --- |
| `compare-tokens-color-top.png` | 设计变量·颜色页顶部（浅色，上改前、下改后）：标题右边的搜索框没了，标题区与别的栏目一样 |
| `compare-page-detail-light.png`、`compare-page-detail-dark.png` | 页面详情 `/pages/cart` 浅、深：外壳外面的白色（深色是 `#1A1A1A`）舞台、边框、圆角没了，外壳直接在页面底色上；深色下机身深灰边缘看得出轮廓；改后的「状态」是新下拉框 |
| `compare-pages-overview-light.png`、`compare-pages-overview-dark.png` | 页面总览浅、深：缩略区的舞台与边框没了，标题、id、状态数照旧 |
| `compare-page-detail-narrow.png` | 390 宽页面详情（浅色，整页）：整页没有横向滚动（`scrollWidth` 390），放外壳的那一层 358 宽、内容 424 宽，横向滚动（改前内容是 504：外壳加两侧各 40 的舞台内边距） |
| `compare-selects-light.png`、`compare-selects-dark.png` | 三处下拉框特写：页面详情「状态」平时与键盘焦点，动效页「时长」「缓动」一行平时、「时长」焦点、「缓动」焦点；左改前（浏览器自带外观）右改后 |
| `export-viewer-toolbar-light.png`、`export-viewer-toolbar-dark.png` | 导出查看器工具条现在的样子（这次不改，见第 3 节） |

## 疑虑

1. **全站搜索与原来的页内搜索匹配方式不同**：页内搜索是「路径、中文名、取值文本里包含就算命中」（子串），全站搜索是「完全匹配 > 整段前缀 > 按词前缀、汉字逐字」（方案 §6、`search-core.ts`）。
   这次只按需求补了夜间取值，没改匹配规则，所以下面这些页内搜索能找到、全站搜索找不到：十六进制不带 `#`（`515151`、`e6e6e6`）、路径中间的一段带点（`border.divider`；单独的 `divider`、`border` 能找到）。
   要不要让全站搜索也支持，需要设计负责人或主会话定（改的是全站共用的匹配规则，会影响组件、页面、指南的结果）。
2. **下拉框的尺寸、边框、悬停与焦点样式是代为决定的**（见「取舍」1–5），没有设计稿；焦点环用的是浏览器默认样式，与外壳其他控件一致，但各浏览器长得不一样（Chromium 是一圈蓝色的环，见 `compare-selects-*.png`）。
3. **动效页那一行高低不齐**：新下拉框 32 高、14/12 号字，旁边的「播放」按钮还是原来的 12 号字小按钮（约 24 高）、标签「时长」「缓动」「状态」也是 12 号字，需求只说下拉框所以没动，见 `compare-selects-*.png`。
4. **去掉舞台后页面详情整页变矮 80 多像素**（原来舞台上下各 40 内边距加边框），页脚跟着上移；窄屏时外壳从正文列左沿开始，左边不再有舞台的 40 留白。
5. 导出查看器的两个下拉框没换（按需求），文档站与导出页工具条现在长得不一样了。

## 评审修复（2026-10-14）

评审结论：需求符合、代码质量 Approved，5 条 Minor；另有主会话对疑虑 1、3 的裁定（疑虑 1 要支持、疑虑 3 要对齐）。同一分支上补了新提交，没有改写历史：

| 提交 | 内容 |
| --- | --- |
| `ae3e9071` | Minor 1、2、4：窄屏切口落在屏幕边缘；页面总览外壳与标题左对齐；device-shell 断言改成祖先都没有底色 |
| `032f3850` | Minor 3、疑虑 1：全站搜索认不带 `#` 的取值与路径中间一段；按取值命中时副标题后写出命中的取值 |
| `ca4a30a3` | 疑虑 3：动效页「播放」与下拉框同高、垂直居中；`apps/docs/README.md` 同步这一轮的三处 |
| `158f632e` | `pnpm lint:tokens` 拦下 `docs-search-value` 类名没有样式规则（见下面「门禁」），补一条规则：命中的取值整段不折行 |
| 本提交 | 本节、`red-review/`、`gates-review/`、`screenshots-review/`，`scripts/shot.mjs`（加搜索两张）、`scripts/compose.mjs`（加 `--review`） |

**逐条改了什么**

1. **窄屏的切口**（`overview.css`）：紧凑模式下 `.docs-page-frame` 加 `margin-inline: calc(-1 * var(--space-16)); padding-inline: var(--space-16)`。选择器 `[data-compact]` 与边距 `--space-16`
   就是 `shell.css` 里紧凑模式给 `.docs-layout` 的那一对（正文两侧各 16）。这一层与视口同宽（390 宽下实测 left 0、宽 390，原来是 left 16、宽 358），外壳在屏幕边缘被切开；
   滚到最左外壳左沿与标题左沿对齐（16），滚到最右外壳右边留 16；整页 `scrollWidth` 仍是 390。桌面宽度没有这两条（用例核对外边距、内边距都是 0）。
2. **页面总览外壳与标题左对齐**（`overview.css`、`PagesOverview.tsx`）：`.docs-page-thumb` 去掉四周 `--space-16` 的留白，外壳与卡片同宽、左沿与标题左沿对齐（外壳最左是侧键，侧键凸出 3 × 缩放比），
   相邻卡片靠网格的列距 `--space-16` 隔开。**取舍**：上下留白也一并归零，外壳底到标题的距离就是卡片自己的间距 `.docs-overview-card` 的 `--space-9`（HeroUI 实测缩略图到名称 9，方案 §14），
   不另加变量；行距 `docs.overview-grid-row-gap`（40）不变。量可用宽度改用带小数的 `getBoundingClientRect().width`：没有留白以后，取整的 `clientWidth` 比实际宽零点几像素时，
   外壳右沿会被 `overflow: hidden` 裁掉一点。组件总览没动（用例核对缩略框高度与 1px 边框）。
3. **按取值命中时写出命中的取值**（`SearchDialog.tsx`、`search-core.ts`、`search-index-plugin.ts`）：设计变量条目的取值从 `keywords` 挪到新字段 `values`（浅色在前，夜间不同的在后；同样参与匹配），
   `keywords` 只剩路径。新函数 `valueHits`：去掉取值后得分变低（取值让它命中、或让它排得更前）才算按取值命中，返回命中的是浅色还是夜间取值；路径、中文名已经说明了为什么命中的返回空
   （比如搜 `divider`、`分割线`）。弹窗在副标题后写「 · 取值 #515151」（只有一个取值的）、「 · 浅色取值 #E6E6E6」「 · 夜间取值 #515151」（夜间不同的），命中的字照样高亮，
   这一段在 `.docs-search-subtitle` 里面（选项仍是标题、副标题两个子元素，原有用例按 `lastElementChild` 找副标题的照过），整段不折行。
   **代价**：搜索索引（只在第一次打开搜索弹窗时加载，不进首屏）的 JSON 从 78,610 字符变成 82,999 字符（多 4,389：每个设计变量条目多一个 `values` 字段名；只收浅色取值的基线是 78,323），
   构建后搜索弹窗的按需 chunk 是 94,192 字节。
4. **device-shell 的断言**（`device-shell.test.tsx`）：原来断言 `.docs-page-frame` 没有底色、`body` 是页面底色——中间哪一层画了底，外壳背后实际露出的就不是页面底色。改为从放外壳的那一层往上直到 `body`（不含）
   每一层的底色都是透明，再断言 `body` 是页面底色。这条在 RED 时就通过（现在本来就没有哪一层画底），是把断言收紧，不是行为变化。
5. **不带 `#` 的取值、路径中间一段**（`search-core.ts`，疑虑 1 主会话裁定要支持）：按评审的修法改切分命中这一档的 `haystackWords`——每个词除了按 `. _ -` 拆开的各段，再补带点的各级后缀
   （`color.border.divider` 补 `border.divider`、`divider`）与去掉开头 `#` 的写法（`#515151` 补 `515151`）。这些写法只在切分命中一档用（得分 100 起），不加进索引关键词，
   完全匹配、前缀匹配两档与分组排序都不变（用例：`divider` 时组件「分割线 Divider」的完全匹配仍排在设计变量前面，分组顺序 component、token；原有 `groupHits` 等用例照过）。
   现在 `515151`、`e6e6e6` 找得到 `color.border.divider`（与 `color.border.subtle`、`color.neutral.675`），`border.divider` 找得到它；`order.divider`（不是哪一段的开头）仍找不到。
6. **动效页那一行对齐**（`controls.css`、`MotionScale.tsx`，疑虑 3 主会话裁定要对齐）：「播放」换成新类 `.docs-accent-button`：高 `--size-32`（与下拉框同高）、左右 `--space-12`、全圆角、文字 `docs.text.label`，
   这几项取文档站现有按钮——链接小标签 `.docs-link-chip`（高 32、左右 12、全圆角，HeroUI 实测）；用例拿一个链接小标签量出来的高度、内边距、圆角、字体逐项比。**取舍**：颜色仍是强调色底、
   强调色上的文字，没有用链接小标签的灰底——演示区自己的底就是 `docs.color.surface-muted`，同色的灰底按钮放上去看不出来，「播放」也是这里唯一的主操作。标签、两个下拉框、按钮原来就在
   `items-center` 的一行里，按钮变高以后用例核对它们的垂直中心在同一条线上（差不到 1 像素）。只用已有设计变量。

**RED**（`red-review/`，实现之前只有测试改动时跑的）：

- `red-review/unit.txt`：`search-core.test.ts`、`search-index.test.ts` 20 条里 8 条失败——`515151`、`border.divider` 得分 0（应为切分命中 100）、`valueHits` 还不存在、索引条目还没有 `values`。
- `red-review/browser.txt`：4 个文件 69 条里 8 条失败——「播放」高 22（应为 32，浅深各一条）；窄视口放外壳的那一层是 `[16, 374, 358]`（应为 `[0, 390, 390]`）；页面总览缩略区留白 16；
  全站搜索 `515151`、`border.divider` 没有「设计变量」分组，`#515151`、`#E6E6E6` 的副标题后没有取值。
- 原有断言改动：`search-index.test.ts` 两处——「设计变量链接到类别页锚点」那条原来断言 `keywords` 里有 `#1a1a1a`，改为 `values` 里有 `#1A1A1A`；我上一轮加的「可搜索文字」那条改为断言
  `keywords` 是 `[路径]`、`values` 是取值。`tokens-search.test.tsx` 取路径的辅助函数改为跳过副标题里的 `.docs-search-value`（只改取法，断言不变）。`device-shell.test.tsx` 见上面第 4 条。

**门禁**（`gates-review/`，都在工作树里跑）：

- **第一次**（`ca4a30a3`，日志在 `gates-review/first-run/`）：`pnpm lint:tokens` 1 处——`SearchDialog.tsx` 的 `docs-search-value` 是「未知的工具类」（文档站的类名都要在样式表里有规则，不然拼错了也看不出来）。
  补了 `search.css` 的规则（`158f632e`）。这一次其余门禁都过了（全量测试 8,318 条通过），日志一并留着。
- **第二次**（`158f632e`，`gates-review/*.txt`），全部通过：

| 门禁 | 结果 |
| --- | --- |
| `pnpm tokens:build` | exit 0；`tokens.json`、`tokens-lite.json` 去掉 `generatedAt` 后与提交一致，其余 dist 文件没有差异（这一轮没改设计变量） |
| `pnpm -r run typecheck` | exit 0 |
| `pnpm lint:tokens` | 548 个文件，没有写死的数值 |
| `pnpm -r run test` | 一次通过，没有重跑：tokens 410、token-lint 126、governance 119、ui 2132、figma 346、biz 455、blocks 1355、structure 1389、page 495、export 106（4 条跳过，原来就有）、docs 1385，共 8,318 条 |
| `pnpm docs:build` | exit 0；首屏入口 JS 308,163 字节，与第一轮相同（预算 600,000）；搜索弹窗的按需 chunk 94,192 字节 |
| `pnpm export` | 7 页字节数与改前、第一轮完全相同（首页 2,289,901，余量照旧约 17 KB） |
| `pnpm governance check --phase 0`…`6` | 没有漂移，输出与第一轮逐行相同（原来的待确认项照旧） |

- 关于 `arch -arm64`：这台机器上直接 `pnpm exec vitest` 能找到 rolldown 的原生绑定，这一轮与上一轮都没有加 `arch -arm64`。上一轮唯一一次报「Cannot find native binding」是在命令前面套了 `timeout`，
  去掉 `timeout` 就好了（原因没有深究，那次失败的输出没有留作证据）。

**截图**（`screenshots-review/`，1 倍像素，左「评审修复前」是提交 `7450b4fe` 的实现——把这一轮改到的 7 个源码文件临时换回 `7450b4fe` 的版本、重启开发服务器截的，截完换回；右「评审修复后」）：

| 文件 | 内容 |
| --- | --- |
| `compare-review-page-detail-narrow.png` | 390 宽页面详情：原来外壳在正文列右沿（x≈374）被切开、右边露 16 的页面底；现在切口在屏幕边缘 |
| `compare-review-pages-overview-light.png`、`-dark.png` | 页面总览浅、深：外壳与标题左对齐、与卡片同宽，外壳底到标题 9 |
| `compare-review-select-motion-light.png`、`-dark.png` | 动效页那一行：「播放」与下拉框同高（上：修复前，下：修复后） |
| `compare-review-search-hex.png` | 全站搜索 `#515151`：副标题后写出「夜间取值 #515151」「取值 #515151」 |
| `compare-review-search-hex-bare.png` | 全站搜索 `515151`（不带 `#`）：原来「没有找到」，现在找到三条并写出命中的取值 |

**这一轮的疑虑**

1. 全站搜索的切分命中补了写法以后，`5151`（不带 `#`、只是取值开头一段）也会命中 `#515151`——与原来 `#5151` 前缀命中的行为一致，没有另外限制。
2. 页面总览外壳底到标题只有 9，外壳比原来宽了约 32（留白归零），卡片整体更高；取的是卡片现有的间距，没有另设变量，观感待设计负责人看。
3. 「播放」的颜色保留强调色（理由见第 6 条），形状、高度、文字取链接小标签；如果设计负责人要完全一样的灰底按钮，演示区的底色得跟着换。
