# 接手 T2 证据：参考机型改为 390×844（D-7）

设计负责人 2026-09-30 决定 D-7（主会话转达，见接手计划「Spec」一节与 Task 2）：设计系统的参考机型由 375×812 改为 390×844，与 Figma DDMC APP UI Kits 的帧一致。

本任务做了这些事：
- `layout.screen` 改为 390×844；
- 查看器屏宽默认跟随参考机型，另留一个 375 供与 ddds 对照（新增 `viewer.screen-width-375`，`viewer.screen-width-390` 弃用并指向 `layout.screen.width`）；
- 所有浏览器测试的视口改取 `layout.screen`，并加守卫；
- ui/biz/blocks 的截图基准按新机型全部重建。

本目录的日志都是当次命令的原始输出。开头三行写命令、检出和提交号、开始时间，结尾是 `exit=`。提交前的日志，检出一栏写「提交 `08d8d7d` + T2 工作区改动」。干净检出上的终验日志在 `gates/`，被验证的提交号在 `commit.txt`。

## 1. 依据

**Figma**（`figma-evidence.txt`）：数据来自已入库的复验收证据 `ra-logs/figma-nodes.txt`，下面是用 grep 找到的行。T10 取数时要用 Figma REST 复核这 5 个节点。

| 行 | 节点 | 尺寸 |
|---|---|---|
| 3 | 帧「提单页」`25720:188895` | 390×844 |
| 426 | 帧「订单详情_配送中」`25708:175995` | 390×844 |
| 8 | StatusBar 实例 `25720:188899`（组件 `19359:27982`，灵动岛） | 390×59 |
| 1343 | Status Bar / iPhone X 实例 `25708:176037`（组件 `539:50734`，刘海） | 390×44 |
| 422 | Home Indicator 实例 `25720:189041`（组件 `811:51043`） | 390×34 |

**ddds**（只读核对过）：
- `DESIGN.md:129`：画布宽 `390px`；`:131`、`:132`：顶部/底部安全区 `44px`/`34px`。
- `src/dev/component-docs/HomeIndicator.tsx:12`：示例容器写死 `width: 375`，说明 ddds 的组件示例多按 375 宽写。
- `src/page-engine/viewer/Viewer.tsx:97-98`：ddds 查看器提供 375/390 两档；同文件第 57 行默认值是 390。

## 2. 状态栏冲突（Q1）

两个帧的状态栏不一致：`25720:188899` 是灵动岛，390×59；`25708:176037` 是刘海，390×44。

Q1 已按计划「待设计负责人决定」一节的授权说明取 A：`status-bar.height` 保持 59，`layout.safe-area.top` 保持 44。治理项 `rules.statusBarModel` 由 T3 登记。

`layout.safe-area.top` 的描述照此写成「已决定」。计划 Step 3 原文写的是「待设计负责人决定……决定前保持 44」，那段文字写于授权之前，取值不变，只是措辞跟着决定更新。

## 3. 覆盖率（Q2 是否需要）

`coverage-before.txt` 是改设计变量之前的结果，`coverage-after.txt` 是全部改完之后的结果。两次的总体与 9 个类别逐行相同：总体 99.5%（1810/1819）。

`coverage.json` 与 `coverage.md` 两次都只有生成时间变化，已 `git restore`。普查 `values.json` 里本来就没有 375/390/812/844 这几个取值。所以 **不需要登记 Q2**，也没有为此改任何设计变量。

## 4. ddds 对照说明

ddds 组件示例多按 375 宽实现（ddds DESIGN.md:129 的画布是 390），本仓库自 2026-09-30 起参考机型为 390×844。此前在 375 下做的 ddds 像素对照，数值类取值（间距、字号、颜色）不受影响；整宽元素与百分比布局按 390 重新核对（T14）。

查看器保留「375」一档，供与 ddds 的 375 宽示例对照。

## 5. `apps/docs/test/browser/shell.test.tsx` 为什么不改

`PHONE = { width: 375, height: 812 }` 检查的是文档站外壳在窄屏手机上的排版：搜索入口、横向滚动、页面预览外面的横滑容器。375 比 390 更窄，检查更严格，与参考机型无关，所以不改。它写成常量，本来就不会被 `device-viewport.test.ts` 的正则匹配到。它的第 1004–1005 行断言页面预览的手机框宽等于 `--layout-screen-width`，换成 390 后原样通过。

## 6. 与计划原文的出入（都已写进提交信息与任务报告）

**① 视口守卫的范围**（`tools/structure/test/device-viewport.test.ts`）

计划给的正则 `/\.viewport\(\s*\d/` 如果照原文扫 `apps/*/test`，会在 apps/docs 命中 32 行文档站外壳自己的桌面/窄屏窗口，例如 1280×960、900×800、500×800，第一个参数最小是 500（`tdd/0-docs-shell-viewports.txt`）。这些窗口不是参考机型，也不产生截图基准，而这些文件按 G15 本计划不能改。

守卫因此只在 apps/docs 里放行宽度 ≥ 500（比任何手机都宽）的写死视口。apps/docs 里手机宽度的写死视口照样拦；packages/* 与 apps/export 里任何数字视口都拦。守卫另加了一条用例，把放行规则钉死，防止放行范围悄悄变大。

RED 列出的正好是 19 处 `viewport(375, 812)`，与计划说的「约 20 处」一致。

**② 查看器按钮文字**（`apps/export/src/viewer/Viewer.tsx`）

计划原文是 `String(Number.parseFloat(values.layout.screen.width))`，照这样写有两个后果（`plan-literal-values-import.log`：临时改成原文写法跑一遍，跑完逐字节恢复）：
- `pnpm lint:tokens` 报 `TL_VALUES`：apps 源码禁止导入 `values`。g4 是强制门禁，G4 不许加豁免。
- 每页导出多约 64 KB，因为整份取值被打进包。home 由 2130 KB 变为 2194 KB，只剩 59 KB 余量。

改为从页面上已经生效的 CSS 变量读像素数：`getComputedStyle(document.documentElement).getPropertyValue('--layout-screen-width')`，另一档读 `--viewer-screen-width-375`。文档站 `apps/docs/src/pages/pages/PagesOverview.tsx:23` 读设备宽度也是这个做法。按钮文字仍然随设计变量变，包体积与 T1 相同。

**③ QualityTraceability 的实现修复**（Step 6.4「发现写死宽度……就修实现」）

这个楼层的卡片不随屏宽变宽：页边距写在 `OptionalPressable` 上，绑定了 `press` 就成了收缩到内容宽度的 `<button>`。已按 ddds 改为整宽减页边距、标题靠左，并加测试，先 RED 后 GREEN。详见 `baselines.md`「发现与处理」第 1 条。

订单楼层的 372 写死宽度是复验收重要-2，计划已指定由 T11 处理，本任务没动。

**④ 计划没点名但一并更正的说法**

`packages/tokens/README.md:284` 原来写 `layout.screen.width` = `375px`；`packages/ui/README.md:35` 原来写「最大内容视口 375×812」。这两处直接陈述取值，不改就会变成错的。

修复轮 1（评审 I-2）又改了一处：交接文档 `docs/handoff/2026-09-28-antigravity-handoff.md:249`（§5.6 测试，属于「必须遵守的规则（绑定）」）原来写「截图固定 1:1，`page.viewport(375, 812)`」，照做会被新守卫拦下。现在改为「视口一律取 `layout.screen`：`page.viewport(DEVICE.width, DEVICE.height)`」，并写明守卫文件。

还有一些没有改，原因分两类：
- **G15：本计划不能改的文档站文件。** `apps/docs/src/pages/components/IconGallery.tsx:5`、`apps/docs/src/styles/component-page.css:75`、`apps/docs/test/browser/component-page.test.tsx:660/676`、`apps/docs/test/browser/shell.test.tsx:65/995/1002` 仍写「375 宽的预览槽/iframe/手机框」。另外，`apps/docs/test/browser/component-page.test.tsx:239-262` 用 390×844 覆盖 `layout.screen`，D-7 之后这等于默认值，测不出「跟随」（T2 评审 M-4）。这些都交文档站分支。
- **为免冲突：不是 G15 的限制。** `packages/tokens/src/app/docs.json:139` 的描述写「（812）」「（375）」。G15 只管 `apps/docs` 里的文件，这个文件在 `packages/tokens` 下，本计划可以改。没改的原因是文档站分支也在这个文件里登记 `docs.*` 变量，两边同时改容易冲突，所以由主会话转交文档站分支（T2 评审 M-3）。

## 7. 文档站预览按 390 渲染的核对

**测试。** 本任务改了三处文档站测试：
- `preview-rendering.test.tsx`：设备高度、楼层预览宽、骨架预览高，改取 `DEVICE`；
- `pages-overview.test.tsx`：加一条断言，缩略图 iframe 缩放前是 390×844；
- `component-page.test.tsx` 与 `shell.test.tsx`：文档站分支已有的用例，断言设备框、iframe 等于 `--layout-screen-width`，原样通过。

**生产构建。** `docs-prod-build.log` 是 `pnpm docs:build` 的输出，`docs-prod-check.log` 是在 `vite preview` 起的静态服务上用 Playwright 实测的结果，脚本为 `scripts/t02-docs-prod-check.mjs`。9 项全部通过：
- 外壳根节点 `--layout-screen-width`/`--layout-screen-height` = 390px/844px；
- ProductGallery 示例预览 iframe 宽 390，设备框外宽 392（含两侧 1px 边框），iframe 里楼层宽 390；
- SecondaryTemplate 骨架预览 iframe 390×844，iframe 里骨架根节点 390×844；
- 页面预览 product-detail 的 iframe 390×844，iframe 里 `[data-ddmc-device]` 390×844；
- 页面总览第一张缩略图 iframe 缩放前 390×844。

## 8. 导出体积（`export.log`，预算 2253 KB，D-5）

| 页面 | 体积（KB） |
|---|---|
| cart | 837 |
| category | 1526 |
| checkout | 795 |
| home | 2130 |
| order-detail | 803 |
| product-detail | 968 |
| profile | 669 |

全部在预算内。与 T1 终验（`t01-gates/final/g08-export-all.log`）相比，checkout 与 profile 各多 1 KB，其余相同。

## 9. TDD 记录（`tdd/`）

| 测试 | RED | GREEN |
|---|---|---|
| `packages/ui/test/browser/device-size.test.tsx`（新建，计划原文） | `1-red-device-size.log`：两条都失败，得到 375×812 | `2-green-device-size.log` |
| `tools/structure/test/device-viewport.test.ts`（新建） | `1-red-device-viewport.log`：列出 19 处 `viewport(375, 812)` | `2-green-device-viewport.log`，3 条 |
| `packages/blocks/test/browser/blocks.test.tsx`：两个骨架根节点 390×844 | `1-red-blocks-templates.log`：[375, 812] | `2-green-blocks-templates.log` |
| `apps/docs/test/browser/pages-overview.test.tsx`：缩略图 iframe 390×844 | `1-red-docs-pages-overview.log` | `2-green-docs-pages-overview.log` |
| `apps/export/test/export.test.ts`：查看器屏宽默认 390，可切 375 再切回 | `1-red-export-viewer.log`：expected 375 to be 390 | `2-green-export-viewer.log`（查看器改为读 CSS 变量之后重跑） |
| `apps/docs/test/browser/preview-rendering.test.tsx`（改断言取 `DEVICE`） | — | `2-green-docs-preview-rendering.log`，5 条 |
| `blocks.test.tsx`：QualityTraceability 卡片宽 = 容器宽 − 2×页边距 | `3-red-quality-traceability-width.log`：实测 91.2px，期望 372px | `4-green-quality-traceability-width.log` |

## 10. P1 门禁（干净检出，`gates/`，摘要见 `gates/summary.md`）

按 P2 取 `3b76a1d` 的干净检出：本工作树打 bundle 后克隆到会话 scratchpad，跑完已删除。用该提交里的 `scripts/p1-gates.sh` 跑 P1 全套，含 g2b。

| 门禁 | 结果 |
|---|---|
| g0 install | exit 0 |
| g1 tokens:build | exit 0；g01b：只有 `tokens.json`、`tokens-lite.json` 的时间戳变化 |
| g2 typecheck | exit 0 |
| g2b manifest | exit 0；清单 821 个设计变量（T1 为 820，多 `viewer.screen-width-375`）、49 个组件、37 个楼层/骨架、7 个页面 |
| g3 test | exit 0；178 个测试文件 / 5773 个用例，失败 0 |
| g4 lint:tokens | 493 个文件，exit 0 |
| g5 check:pages | 7 页，exit 0 |
| g6 manifest | exit 0 |
| g7 export product-detail | 968 KB |
| g8 export | 7 页，同 §8，全部 ≤ 2253 KB |
| g9 docs:build | exit 0 |
| g10 governance p0–p5 | exit 1/1/1/1/0/0；p0 1 条待确认 + 2 条代为决定，p1 3 条，p2 5 + 20 条，p3 6 条，p4、p5 没有待确认项；没有「内容已经漂移」「尚未写入阶段」 |
| g11 coverage | 99.5%（1810/1819）；g11b：只有时间戳变化 |
| g12 git status | 空 |
| g12b 失败截图 | 没有 |

g3 比 T1 终验（176 / 5765）多 2 个文件、8 个用例：
- ui +2：`device-size.test.tsx`；
- structure +3：`device-viewport.test.ts`；
- blocks +1：QualityTraceability 卡片宽度；
- export +1：查看器屏宽切换；
- governance +1：T1 修复轮 1 的反证用例。

文档站的新断言加在已有用例里，不增加用例数。

提交前在工作树里跑过同样的 P1，日志没有入库：g0–g11 的结果与上表相同；g01b、g11b、g12 当时列出的是尚未提交的 T2 改动，属正常。

## 11. 文件

- `README.md`：本说明。
- `baselines.md`：截图基准三类数量，52 张看过的图，发现与处理，272 张逐张说明。
- `classify.txt`：`scripts/classify-baselines.mjs` 的输出。
- `right-margin.txt`：`scripts/t02-right-margin.mjs` 的输出，右侧留白筛查。
- `baselines-run/`：重建基准的原始日志。1–3 是不带 `-u` 的首跑，4–6 是逐包 `-u`，7–9 是 QualityTraceability 修复后的核对与单张更新。
- `coverage-before.txt`、`coverage-after.txt`：改设计变量前后的覆盖率。
- `export.log`：7 页导出体积。
- `plan-literal-values-import.log`：查看器照计划原文导入 `values` 的对照，见 §6 ②。
- `step3-1-tokens-build.log`、`step3-2-tokens-migrate.log`、`step3-3-governance-seed-p1.log`：Step 3 的三条命令。migrate 的结果是没有对弃用变量的引用；seed 没有产生变化，因为 viewer.* 是 app 层级，不计入暂定清单，暂定路径名单也没变。
- `consumers.txt`：Step 4 最后一条，逐个核实其余消费方只读设计变量。
- `figma-evidence.txt`：§1 的 grep。
- `docs-prod-build.log`、`docs-prod-check.log`：§7 的生产构建核对。
- `tdd/`：§9 的 RED/GREEN 日志；`0-docs-shell-viewports.txt` 是 §6 ① 的依据。
- `gates/`、`commit.txt`：提交后在干净检出上跑 P1 的原始日志与被验证的提交号，在第二个提交里补上。
- `fix1/`：修复轮 1 的证据，见 §12。
- 脚本在 `../scripts/`：`classify-baselines.mjs`（计划指定）、`t02-right-margin.mjs`、`t02-side-by-side.mjs`、`t02-baselines-table.mjs`、`t02-docs-prod-check.mjs`。凡是用 sharp 或 playwright 的，都用 `pnpm --filter @ddmc-ds/export exec node <脚本>` 运行。

## 12. 修复轮 1（评审 `task-T2-review.md` 的 I-1、I-2、M-1、M-2、M-3、M-5、M-6、M-7）

日志都在 `fix1/`，检出一栏写「提交 `3a59be2` + 修复轮 1 改动」。

**I-1 Faq、SoulRecipe 的文字居中。**
- 原因：`OptionalPressable` 绑定了事件就渲染成原生 `<button>`，浏览器默认的 `text-align: center` 会被卡片里的文字继承，Tailwind 4 的 preflight 不重置它。结果是 Faq 的回答、SoulRecipe 的菜谱名居中。ddds 两张卡都是块级 `<div role="button">`，文字靠左：`常见问题/index.tsx:25`、`:41`，`灵魂菜谱/index.tsx:44`、`:79`。
- Faq 还是最后一个把页面边距写在 `OptionalPressable` 上的楼层，内容一短就会收缩。
- 修法：Faq 同 QualityTraceability，外层 div 管页边距，卡片 `w-full text-left`；SoulRecipe 菜谱卡加 `text-left`。
- 测试先写：Faq 加进「卡片宽度铺满容器」用例组；另加一组「卡片的文字靠左」，读 QualityTraceability、Faq、SoulRecipe 三张卡计算后的 `text-align`。
  - RED（`1-red-faq-soul-recipe.log`）：Faq 卡片宽 110.8px，期望 372px；Faq 与 SoulRecipe 的 `text-align` 为 `center`，期望 `left`。
  - GREEN（`2-green-faq-soul-recipe.log`）：7 条全过。

**M-6 视口守卫加固。**
- 改动：apps/docs 以外，宽、高两个参数只要有一个写死数字就拦。改为按整个 `.viewport(…)` 调用匹配，调用写成多行也认得出来。
- RED（`3-red-device-viewport-second-arg.log`）：旧实现漏掉 `viewport(DEVICE.width, 812)`。
- GREEN（`4-green-device-viewport-second-arg.log`）：3 条全过。
- 反证（`5-counterproof-planted-second-arg.log`）：把一个真实测试文件临时改成跨行的 `page.viewport(DEVICE.width, 812)`，守卫在正确的行号报出这一处；跑完原样恢复，用 `cmp` 核对。

**M-7 示例容器宽度。**
- 这些示例原来写死 357：coupon-card 4 个、mind-belt、product-card 的 single-col 与 swimlane。357 是旧机型 375 − 2×9。
- 现在改为 `calc(layout.screen.width − 2 × space.page.gutter)`，390 下是 372，也就是页面里卡片的真实宽度。
- product-card 的 182、115 与 button 的 320 不是由 375 推出来的（评审 M-7 的分析），不改。

**截图基准。**
- 先不带 `-u` 跑 blocks 与 biz（`6-blocks-browser-before-u.log`、`7-biz-browser-before-u.log`）。只有下面 9 张不一致，其余用例全过：blocks 130 条，含新增 4 条；biz 100 条。
- 然后只对这 9 张 `-t … -u`（`8-…`、`9-…`）。
- `classify.txt`、`right-margin.txt` 相对 `3a59be2`：9 张全是 repainted，尺寸不变；7 张 biz 右侧留白都少了正好 15（内容由 357 变 372），Faq 与 SoulRecipe 的留白不变，只有文字对齐变了。
- 9 张都用「旧图 | 新图」拼图打开看过，逐张说明见 `baselines.md`「修复轮 1」。
- RED 运行留下的 3 张 `*-1.png` 已删。

**记录。**
- `baselines.md`：「发现与处理」第 3、5 条（原第 5 条说 FAQ「当前没有表现出来」，不实）已更正，新增「修复轮 1」一节。
- 本文件 §6 ④：`docs.json` 的原因写对了；补上交接文档一行，补上 M-4 的转交。
- STATUS 机器可读区：`UPDATED_AT` 改为 T2 进展记录的时间 22:30，`HEAD_AT_UPDATE` 改为 `3b76a1d`（主会话的约定）。`STATUS:` 行不动。
- `packages/ui/test/browser/device-size.test.tsx` 文件头：列出全部仍写着 390/844 字面值的断言。

**验证。** 依次在工作树里跑：
- 受影响各包的测试：`10-test-blocks.log`、`11-test-ui.log`、`12-test-biz.log`、`13-test-structure.log`；
- `pnpm -r run typecheck`（`14-typecheck.log`）；
- `pnpm lint:tokens`（`15-lint-tokens.log`）；
- `pnpm manifest`（`16-manifest.log`）；
- `pnpm -r --no-bail run test`（`17-test-all.log`）。

结果见任务报告「修复轮 1」一节。

