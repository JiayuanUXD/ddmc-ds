# App 页面预览加手机外壳（设计负责人 2026-10-13）

设计负责人原话：「设备框画布是否可以只在 app 页面上显示，也许可以增加用户的真实感，而在组件上显示设备框好像没有意义吧」，附 iPhone 刘海屏真机外观的参考图。
范围已定：**文档站页面详情 `/pages/:id`、页面总览 `/pages` 的卡片、导出查看器**，三处同一个外壳；组件预览（含骨架这类整屏示例）不加。
工作树 `.claude/worktrees/phone-shell`，分支 `feat/phone-shell`，基于 main `ef15fb39`。实现提交 `67b084d1`（本目录的门禁日志都是提交前在同一份工作区上跑的，检出一栏写「ef15fb39 + 工作区改动」）。

## 改了什么

| 位置 | 内容 |
|---|---|
| `packages/tokens/src/app/device-shell.json`（新） | 19 个 app 层设计变量 `device-shell.*`：黑边 17、机身边缘 4、机身外圆角 68、屏幕圆角 47、刘海 162 × 47（下圆角 20、两肩 6）、侧键凸出 3 与四个侧键的位置和长度；颜色机身 `{color.neutral.1000}`、边缘与侧键 `{color.neutral.700}`。中文标签「手机外壳·…」、`provisional: true`，说明都写出处「设计负责人 2026-10-13 参考图（iPhone 刘海屏真机外观）」与 iPhone 12–14 的规格依据（按 iPhone 13 公开外观尺寸折算，1 pt ≈ 0.166 mm；侧键位置等没有官方尺寸的写明是目测近似值）。没有深色文件，两个主题取值相同。`pnpm tokens:build` 后 dist 提交（`tokens.css` 的 `:root` 多 19 行，`index.js` 的 `vars`/`values` 多 `deviceShell`；`theme.css`、Figma 回写不变——app 层本来就不进这两处） |
| `packages/ui/src/device/DeviceShell.tsx`、`device-shell.css`（新） | 外壳组件，纯 CSS 绘制：外框（左右各留侧键凸出的宽度，`flex: none`、宽高跟着内容）> 机身（黑边 + 深灰边缘、外圆角与屏幕圆角同心）> 屏幕（圆角裁切 `overflow: hidden`）> 内容（自成层叠上下文，页面里再高的浮层也盖不过刘海）+ 刘海（贴屏幕上沿、居中、不接收指针，两肩是 `radial-gradient` 挖出的内凹小圆角）；侧键挂在外框上。装饰部分 `aria-hidden`，外壳没有文字 |
| `packages/ui/package.json` | 新子路径 `@ddmc-ds/ui/device-shell`。不进主入口、不登记组件契约、不进组件清单与 AI 上下文 |
| `tools/token-lint/exemptions.json` | 新增一条 `TL_APP` 豁免，**只放行** `packages/ui/src/device/device-shell.css` 引用 app 层变量（原因见下「放在哪」） |
| `apps/docs/src/pages/pages/PagePreview.tsx` | 舞台里的设备框外面包 `DeviceShell`，舞台、设备框（画布）、iframe 尺寸都不变 |
| `apps/docs/src/pages/pages/PagesOverview.tsx`、`styles/overview.css` | 缩略图框里放同比例缩放的外壳：缩放比 = 框内容宽（边框与四周 `--space-16` 留白以内）/ 外壳宽（含侧键，量 `offsetWidth`），在绘制之前量（`useLayoutEffect`），外壳用 `transform: scale` 缩、外面一层按缩放后的宽高占位，框高度跟着走；iframe 在外壳屏幕里按整屏尺寸排版，不再自己缩放。排队加载、进入视口才挂载、不可点不可聚焦都照旧 |
| `apps/export/src/viewer/Viewer.tsx` | 包着 `PageView` 的容器外面包 `DeviceShell`；这个容器原来的 `shadow-level-2` 投影去掉（加了外壳以后它在屏幕里、被圆角裁掉，看不见） |
| 文档 | `packages/ui/README.md`（新入口）、`packages/tokens/README.md`（app 目录与 TL_APP 例外）、`apps/docs/README.md`（页面栏目、设备框说明）、根 `README.md`、指南 `docs/guides/dark-mode.md` 各补一句 |

## 放在哪、为什么

- **组件**：照简报建议放 `@ddmc-ds/ui` 的 `device` 目录（与设备容器 `DeviceProvider` 放一起）。文档站（外壳与 preview.html 两个入口）和导出查看器都依赖 ui，依赖方向 tokens ← ui ← … ← apps 上两边都能用、又最靠下的就是 ui。
  只从子路径导出：文档站的页面详情、总览是按需加载的路由，从子路径引入不会把 ui 主入口（antd-mobile 等）带进来；主入口的组件清单、契约也不受影响。
- **设计变量**：照简报放 app 层（外壳不对应 Figma 节点，不该进 Figma 回写、暂定清单与覆盖率）。但 `tools/token-lint` 的 `TL_APP` 规则只许 `apps/*/src` 引用 app 层变量，ui 包的代码引用会报错。
  两条要求只能放宽一边：放到 component 层会进 Figma 回写与治理阶段 1 的暂定清单（摘要会漂移）、覆盖率；所以保留 app 层，在 `exemptions.json` 加一条按文件的 `TL_APP` 豁免，只放行 `device-shell.css` 这一份样式表。
  组件的 TSX 只写类名，不引用变量。`tools/token-lint/test/lint.test.ts` 新增一条钉住范围：同目录的 `dark-only.css`、别的组件目录照常报。**这是一条新豁免，请设计负责人知悉**（治理阶段 0 的 `rules.lintExemptions`，摘要不含豁免文件内容，没有漂移）。

## 外形与取值（都待设计负责人认可，`provisional: true`）

- 屏幕边缘到机身外沿约 21 pt：iPhone 13 机身 71.5 × 146.7 mm、屏幕约 64.6 × 139.8 mm（1170 × 2532、460 ppi），四周都是约 3.45 mm；分成黑边 17 + 机身边缘 4。外框 438 × 886（含两侧各 3 的侧键）。
- 屏幕圆角 47（iPhone 12–14 约 47.33 pt），机身外圆角 68 = 47 + 17 + 4，同心。
- 刘海宽 162：iPhone 13、14 的刘海约 26.8 mm；iPhone 12 的约 210 pt 宽，放在 390 宽的状态栏上会挡到信号图标。居中后左右各留 114，时间（左侧一块居中）、信号与电池（右侧一块居中）都在刘海外面（测试钉住）。
- **刘海高 47（真机约 32）**：页面自己的状态栏 `StatusBar` 按灵动岛机型画，正中有一块灵动岛胶囊（`status-bar.pill-*`，上边距 10、高 37，下沿在 47）。刘海只有真机高度的话，下面会露出一截胶囊，像刘海下面又挂了个灵动岛；取 47 整块盖住它（也是 iPhone 12–14 刘海屏状态栏的高度）。比真机刘海深，见疑虑。
- 侧键：左侧静音键（上沿下 116、长 32）、音量加（180、62）、音量减（258、62），右侧电源键（210、100），凸出 3，外侧两角圆角取凸出宽度。位置按外观比例目测，没有官方尺寸。
- 颜色：机身与刘海纯黑 `#000000`；边缘与侧键深灰 `#4D4D4D`（`color.neutral.700`）。本想用更暗的 `#2D2D2D`（`color.neutral.800`），但它是暗黑模式登记的夜间原始色，`packages/tokens/test/dark-mode.test.ts` 不许浅色取值引用（第一次全量测试就是这条失败，日志 `gates/test-run1-tokens-fail.txt`），改用 700。两个主题相同。
- 页面详情：外壳在舞台里居中，屏幕里的 iframe 仍是 390 × 844；外壳比视口高时**整页竖向滚动、不缩放**（与加外壳之前的页面详情一样：原来的设备框也是固定真机尺寸、靠整页滚动），手机宽度下舞台横向滚动（`shell.test.tsx` 的 375 宽用例照旧通过）。
- 页面总览：外壳四周留 `--space-16`（代为决定），桌面宽度缩放比 0.518，缩略图框高 493（原来不带外壳是按卡片宽铺满，约 562），各卡片一样高、外壳整个在框里。
- 导出查看器：屏宽切「375」时外壳跟着变窄（屏幕 375、机身 417），刘海仍居中。

## 测试（先 RED）

RED 输出在 `red/`（只有测试、还没有实现时跑的）：

| 文件 | RED |
|---|---|
| `packages/tokens/test/device-shell.test.ts`（新，8 条） | 8 条全失败：`src/app/device-shell.json` 不存在、`tokens.css` 里没有 `--device-shell-*` |
| `packages/ui/test/browser/device-shell.test.tsx`（新，9 条） | 整个文件导入失败：`src/device/DeviceShell.tsx` 不存在 |
| `tools/token-lint/test/lint.test.ts`（新增 1 条） | 1 条失败：`device-shell.css` 引用 app 层变量照样报 `TL_APP` |
| `apps/docs/test/browser/device-shell.test.tsx`（新，9 条）+ 改过的 `pages-overview.test.tsx`、`preview-theme.test.tsx` | 9 条失败（新文件 7 条、`pages-overview` 改过的 2 条）；新文件里「组件页的预览不加外壳」2 条在 RED 时就通过——它们是守卫，实现前本来就没有外壳 |
| `apps/export/test/export.test.ts`（新增 4 条） | 4 条全失败：查看器里没有外壳（第一次跑时设计变量还没登记，文件顶层读 `values.deviceShell` 就报错、整个文件没跑起来；改成用到时再读，重跑得到这 4 条断言失败，`red/export-shell.txt` 是重跑的那份） |

`preview-theme.test.tsx` 改过的那一条在 RED 时也通过（`closest('.docs-page-thumb')` 在没有外壳时同样找得到缩略图框）。`red/` 里是像素取样点改正之前的测试版本（见下「改了的断言」最后一段）。

### 新增的断言

- tokens：19 个路径、tier 是 app；中文标签、暂定、出处、iPhone 12–14 规格依据；颜色引用原始色、机身纯黑；两个主题相同（不带 `modes`，`:root` 之外的块里没有 `--device-shell-*`）；外圆角与屏幕圆角同心；刘海宽于灵动岛、不比灵动岛浅；侧键从上到下排列、落在机身以内。
- ui：各部分（机身、屏幕、刘海、四个侧键及左右）与 `aria-hidden`；屏幕就是内容的大小（390 × 844），机身、外框尺寸；机身黑、边缘与屏幕圆角取设计变量；屏幕圆角裁切（真实像素：屏幕四角是机身黑、最角上不是内容色，圆角以内与中间是内容色）；刘海尺寸、贴上沿、居中、画在任何内容之上；刘海整块盖住 `StatusBar` 的灵动岛、不挡时间与三个图标；侧键位置、长度、凸出宽度、贴机身外沿；深浅两主题颜色相同；内容变窄（375）外壳跟着变窄。
- 文档站：页面详情（浅、深）外壳包着 iframe、iframe 390 × 844、外壳在舞台里居中、机身与刘海黑色；页面详情（浅、深）真实页面画出来后屏幕四角的真实像素是机身黑；刘海盖住真实页面的灵动岛、不挡时间与图标；总览每张卡片都有外壳、外壳与页面同一个缩放比、外壳整个在框的内容区里、撑满内容宽、各卡片一样高；总览两主题机身黑色；组件页（Button、骨架 PrimaryTemplate）没有外壳、预览仍在原来的设备框里。
- 导出：外壳与各部分、设备容器在外壳里、屏幕 390 × 844、屏幕四角真实像素是机身黑（整页截图）；刘海盖住灵动岛、不挡时间与图标；375 切换外壳跟着变窄、刘海居中、切回恢复；系统浅色、系统深色、选深色、系统深色里选浅色四种情况机身与刘海黑、边缘与侧键颜色相同。
- token-lint：`device-shell.css` 放行，同目录 `dark-only.css`、`button/button.css` 照常报 `TL_APP`。

### 改了的断言（原有用例，都是外壳改了结构，不是放宽）

1. `apps/docs/test/browser/pages-overview.test.tsx`「缩略图高度 = 整屏高度 × 卡片宽 / 设备宽……」→「缩略图高度 = 外壳高度 × 缩放比 + 上下留白与边框，缩放比 = 缩略图内容宽 / 外壳宽……」：原来 iframe 铺满框内、按设备宽缩放；现在缩放的是整个外壳。仍是 1 px 以内的等式，窗口宽度变了重新算这一半不变，前提改成「外壳比屏幕宽（量到的是缩放前的外壳）」。
2. 同文件「进入视口的那一张才挂载……」里的位置断言：原来是 iframe 从缩略图边框以内的左上角开始、宽度等于缩略图内宽；现在是 iframe 铺满外壳的屏幕（左上角、宽、高都对齐，多了高度），外壳宽度等于缩略图边框与留白以内的宽度。其余断言（地址、不可聚焦、不可点、Tab 不进缩略图、iframe 行内尺寸是 `layout.screen` 变量）不变。
3. `apps/docs/test/browser/preview-theme.test.tsx`「页面总览的缩略图框……」最后一条：取缩略图框原来写 `frame.parentElement`，现在 iframe 在外壳屏幕里、不是框的直接子节点，改成 `frame.closest('.docs-page-thumb')`，期望值不变。

没有删掉任何断言。实现中还改过一处**新写的**像素断言（未提交前）：屏幕矩形最角上那一点离圆角圆心比黑边还远（机身内圆角与屏幕圆角同心），落在深灰边缘上，第一次跑 ui 测试取到 `rgb(39, 39, 39)`；取样点改为沿对角线往里、离圆心「屏幕圆角 + 黑边一半」的地方（被裁掉的页面角落，应为纯黑），另加「最角上那一点不是内容色」，三处测试同一算法。

## 门禁（`gates/`，每份日志开头写命令、检出、开始时间，结尾 `exit=`）

| 门禁 | 结果 | 日志 |
|---|---|---|
| `pnpm tokens:build` | exit 0，dist 与提交一致（`build.test.ts` 的新鲜度检查通过） | `tokens-build.txt` |
| `pnpm -r run typecheck` | exit 0 | `typecheck.txt` |
| `pnpm lint:tokens` | exit 0，545 个文件（多了 `DeviceShell.tsx`、`device-shell.css`），没有写死的数值 | `lint-tokens.txt` |
| `pnpm -r run test` | exit 0，**一次通过、没有重跑**：11 个包 249 个测试文件 8,222 条用例通过，4 条跳过（导出测试里原有的按条件跳过，与本次无关） | `test.txt` |
| 同上，第一次 | tokens 1 条失败（`dark-mode.test.ts`「浅色取值不许引用暗黑模式新登记的原始色」：边缘色原来取 `color.neutral.800`），改成 `color.neutral.700` 后重跑全量 | `test-run1-tokens-fail.txt` |
| `pnpm docs:build` | exit 0；首屏（`index.html` 同步加载的 JS，算法同 `build-lazy.test.ts`）**308,038 字节**，预算 600,000 不变 | `docs-build.txt` |
| `pnpm export` | exit 0，7 页都在 2253 KB 以内（见下表） | `export.txt`（基线 `export-before.txt`） |
| `pnpm governance check --phase 0..6` | 没有漂移（「已经漂移」0 处）；阶段 0–3、6 照旧列出原有的待确认与待追认项、退出码 1，阶段 4、5 没有待确认项，与 main 相同 | `governance.txt` |

首屏比基线（main 上同一算法 307,959 字节）多 79 字节：页面详情、页面总览两个按需路由现在共用一个 `DeviceShell` 小 chunk（JS 与 CSS），入口里按需加载的依赖表多了这两个文件名（67 字节）和两个路由各两个下标（12 字节）；外壳本身不在首屏。

截图基准一张没变：各包 `__screenshots__` 与 7 张页面暗色基准都没有改动（外壳是展示层，加在 `PageView`/预览 iframe 外面，页面本身不变）；失败截图已删（RED 时文档站与 ui 各生成过一批，都在 `.gitignore` 里，已删掉）。

## 导出体积（`pnpm export`，7 页 ≤ 2253 KB）

| 页面 | 改前（字节） | 改后（字节） | 增加 | 余量（2.2 MiB = 2,306,867 字节） |
|---|---|---|---|---|
| cart | 899,444 | 904,240 | 4,796 | 1,402,627 |
| category | 1,592,618 | 1,597,414 | 4,796 | 709,453 |
| checkout | 645,837 | 650,633 | 4,796 | 1,656,234 |
| **home** | **2,284,410** | **2,289,206** | 4,796 | **17,661（约 17 KB，原来约 22 KB）** |
| order-detail | 937,972 | 942,768 | 4,796 | 1,364,099 |
| product-detail | 1,152,935 | 1,157,731 | 4,796 | 1,149,136 |
| profile | 1,090,253 | 1,095,049 | 4,796 | 1,211,818 |

每页多 4,796 字节，比「只多一小段 CSS」多：在首页产物里量，外壳的样式规则 2,363 字节（15 条），`tokens.css` 的 `:root` 多 19 个 `--device-shell-*` 声明 668 字节，
每页 JS 里整份 `vars` 映射多了 `deviceShell` 一组 962 字节（导出的 JS 本来就带着整份 `vars`，含文档站的 `docs.*`，见 `apps/export/scripts/css-variables.ts` 的说明），
`DeviceShell` 组件本身约 750 字节。没用到的 CSS 变量剪枝数不变（每页 29–30 个）。

## 截图（无损 PNG，2 倍像素，`scripts/shot.mjs`）

- `docs-page-detail-light.png`、`docs-page-detail-dark.png`：文档站页面详情（首页），舞台里的外壳。
- `docs-pages-overview-light.png`、`docs-pages-overview-dark.png`：页面总览的整个卡片网格（7 张卡片的预览都画出来以后截）。
- `export-viewer-home.png`：导出查看器（首页，跟随系统、浏览器浅色），整页含工具条。

脚本读到的计算样式：页面详情两主题机身 `rgb(0, 0, 0)`、边缘与侧键 `rgb(77, 77, 77)`，外壳 438 × 886、iframe 390 × 844，舞台浅色白、深色 `rgb(26, 26, 26)`；总览缩放比 0.518、缩略图框都是 493 高；查看器外壳 438 × 886、屏幕 390。

## 疑虑（待设计负责人看）

1. **刘海比真机深**：页面状态栏 `StatusBar` 画的是灵动岛（治理项 `rules.statusBarModel` 当时取了灵动岛 59），外壳是刘海机型；刘海要整块盖住灵动岛只能取 47 高（真机约 32）。要更像真机，得让状态栏有刘海版（或外壳改灵动岛机型），这超出本次范围。
2. **新增一条 `TL_APP` 豁免**：只放行 `packages/ui/src/device/device-shell.css` 引用 app 层的 `device-shell.*`，其余照常（测试钉住）；替代做法是把外壳变量放进 component 层，会进 Figma 回写、暂定清单与覆盖率，没有选。
3. **尺寸里有目测值**：侧键位置与长度、机身边缘宽、刘海圆角与两肩没有官方尺寸，按外观比例估的，说明里都写了「近似值」。
4. **导出首页余量从约 22 KB 降到约 17 KB**：每页多 4.8 KB，其中约 1 KB 是导出 JS 带着整份 `vars` 映射造成的（app 层变量也在里面）。
5. **边缘与侧键同为 `#4D4D4D`**：更暗的 `#2D2D2D` 是只给夜间用的原始色，不能用；浅色舞台上这圈深灰比较显眼，要换得另选一档或新登记原始色。
6. **代为决定的版式**：总览缩略图框里外壳四周留 `--space-16`，框高由约 562 变为 493；页面详情外壳 886 高，比原来的设备框多 42，常见笔记本视口下仍要整页滚动才看得到底部。

## 评审修复（2026-10-13，评审 `.superpowers/sdd/phone-shell/review.md`：Needs fixes，只有 I1）

主会话裁定：I1 照文档站 `useMinWidth` + 断点变量的做法修；M1、M2、M3、M4、M7 修；M5、M6 可选。修复提交 `de9bd498`（在 `67b084d1`、`5891789f` 之后，没有 amend；`gates-review/` 的日志是提交前在同一份工作区上跑的）。

### I1 导出查看器在手机宽度的视口里横向滚动、画假刘海

- 原因：外壳连两侧侧键共 438 宽，查看器根节点居中、外壳 `flex: none`；390–437 宽的视口（在手机上打开导出页）出现 4–24 px 的页面级横向滚动，真手机上还多画一个刘海与圆角。
- 修法：`packages/tokens/src/app/viewer.json` 登记 `viewer.breakpoint-device-shell` = 470（外壳总宽 438 + 两侧各 `space.16`，留白给可能出现的竖向滚动条；`packages/tokens/test/device-shell.test.ts` 钉住这个等式，外壳尺寸变了它要跟着改）。
  `Viewer.tsx` 加 `useMinWidth`（与 `apps/docs/src/layout/useMinWidth.ts` 同样：运行时读断点变量拼媒体查询，第一次渲染就按当前视口算，窗口宽度变了跟着变），视口不小于断点才套 `DeviceShell`；
  窄视口只显示设备容器，并恢复原来的 `shadow-level-2` 投影（与加外壳之前一样）。跨过断点时外壳加上或去掉，页面会重新挂载，状态在地址的 `#state=` 里，不丢。
- 测试（`apps/export/test/export.test.ts` 新增 1 条，先 RED）：视口 390（参考机型）、469 不画外壳，470、1440 画；四种视口都没有横向滚动、设备容器都是 390 宽；
  同一页面 390 → 1440 → 390 改窗口大小，外壳跟着出现、消失。RED（`red-review/export-narrow.txt`，断点变量已登记、查看器没改）：「视口 390：外壳 expected 1 to be 0」。
- 截图：`export-viewer-home-390.png`（390 × 844、2 倍像素）——没有外壳、`scrollWidth` 390 = `innerWidth` 390（`scripts/shot-output.txt`）。

### Minor

- **M1**：`DeviceShell` 去掉没用到的 `className`。
- **M2**：`TL_APP` 的报错文字改为「……不能在组件库代码里引用（个别按文件登记的例外见 tools/token-lint/exemptions.json，如手机外壳的样式表）」，`lint.ts` 的注释补上这个例外；`lint.test.ts` 那条加断言「报错文字提到 exemptions.json」（先 RED）。
- **M3**：`packages/page/scripts/manifest.ts` 给 `tokenKind` 字段生成候选（`enum`）时不收 app 层变量——`device-shell.*` 与原来就混进去的 `docs.*`、`viewer.*` 一起排除（它们是 app 自己的展示用变量，组件库不许引用，也不该进 AI 读的 `components.json`）。
  **改了一条原有断言**：`packages/page/test/manifest.test.ts`「Tag 的 tone.bg/tone.border/tone.text/gradient 都带 tokenKind 与对应类型的全部合法路径」，期望的候选原来是「按 `$type` 的全部路径」，现在是「按 `$type`、不含 app 层的路径」，另加两条：清单里确实有 app 层颜色变量（前提）、四个字段的候选里没有 `docs.`/`viewer.`/`device-shell.` 开头的路径。这是收紧，先 RED（`red-review/page-manifest.txt`）。
  页面校验器（`E_TOKEN_PATH`，读 `tokens-lite.json`）仍认 app 层路径，没动——不在 AI 上下文里，改它会影响已有页面配置的校验，不在这次范围。
- **M4**：没有官方尺寸、按参考图目测的 11 个取值（机身边缘、刘海下圆角与两肩、侧键凸出、四个侧键的位置与长度）的说明去掉换算出来的毫米数，改写成「取 N pt，是按参考图目测的近似值」；由公开外观尺寸推出来的（黑边、屏幕圆角、外圆角、刘海宽高）保留毫米依据。`device-shell.test.ts` 新增一条钉住（先 RED）。
- **M5**（可选，做了）：`apps/docs/test/browser/device-shell.test.tsx` 新增「缩放后的屏幕圆角照样裁切」：页面总览缩略图里，按缩放比换算取样点，屏幕四角的真实像素是机身黑、屏幕中间是画布白。这是给已有行为补的守卫，实现前就通过（`red-review/docs-overview-pixels.txt`）。
- **M6**（可选，没做）：给屏幕加 `isolation: isolate` 防 WebKit 裁不住被合成的子元素——本机只有 Chromium（不许 `playwright install`），验证不了效果，不加没验证过的改动；留作疑虑。
- **M7**：`scripts/shot.mjs` 按自己的位置推出仓库根目录，Playwright 从 `apps/docs` 的依赖里解析，输出目录默认是证据目录；用法写在头注释。原有 5 张截图用新脚本重截，像素逐字节相同（git 没有改动）。

### 门禁（`gates-review/`）

| 门禁 | 结果 |
|---|---|
| `pnpm tokens:build` | exit 0，dist 提交 |
| `pnpm -r run typecheck` | exit 0 |
| `pnpm lint:tokens` | exit 0，545 个文件 |
| `pnpm -r run test` | exit 0，一次通过、没有重跑：249 个测试文件 8,226 条通过，4 条跳过（原有） |
| `pnpm docs:build` | exit 0，首屏 308,038 字节（不变） |
| `pnpm export` | exit 0，7 页都在预算内（下表） |
| `pnpm governance check --phase 0..6` | 没有漂移，待确认项与之前相同 |

| 页面 | 基线（字节） | 加外壳（67b084d1） | 评审修复后 | 比基线多 | 余量 |
|---|---|---|---|---|---|
| cart | 899,444 | 904,240 | 904,776 | 5,332 | 1,402,091 |
| category | 1,592,618 | 1,597,414 | 1,597,950 | 5,332 | 708,917 |
| checkout | 645,837 | 650,633 | 651,169 | 5,332 | 1,655,698 |
| **home** | 2,284,410 | 2,289,206 | **2,289,742** | 5,332 | **17,125** |
| order-detail | 937,972 | 942,768 | 943,304 | 5,332 | 1,363,563 |
| product-detail | 1,152,935 | 1,157,731 | 1,158,267 | 5,332 | 1,148,600 |
| profile | 1,090,253 | 1,095,049 | 1,095,585 | 5,332 | 1,211,282 |

评审修复每页又多 536 字节（查看器里的 `useMinWidth`、断点变量的声明与 `vars` 条目）。

### 疑虑（追加）

7. 查看器跨过 470 断点（拖动窗口宽度）时页面会重新挂载，地址里的状态不丢，但打开着的浮层等临时状态会复位。
8. M6 没做：WebKit 上圆角裁切是否裁得住 iframe 与缩放中的外壳没有验证。
