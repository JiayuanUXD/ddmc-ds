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
