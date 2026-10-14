# 页面预览的手机外壳换成 iPhone 16 Pro 外观、去掉顶部的灵动岛（设计负责人 2026-10-14）

设计负责人原话：「页面的设备外壳用iPhone 16pro的，且去掉顶部的灵动岛」。
范围只是 App 页面预览的外壳（文档站页面详情 `/pages/:id`、页面总览卡片、导出查看器），组件预览不加外壳（不变）。
工作树 `.claude/worktrees/iphone16pro-shell`，分支 `feat/iphone16pro-shell`，基于 main `65bd97ee`。实现提交 `bcd8a635`（本目录的门禁日志都是提交前在同一份工作区上跑的，检出一栏写「65bd97ee + 工作区改动」）。
上一轮外壳（iPhone 刘海屏外观）的实现与报告见 `docs/superpowers/reports/2026-10-13-phone-shell-evidence/`，那份报告是历史，没有改。

## 改了什么

| 位置 | 内容 |
|---|---|
| `packages/tokens/src/app/device-shell.json` | 19 个 → 18 个 app 层变量。改取值：黑边 17 → 10、机身边缘 4 不变（评审修复后的取值；实现提交时是黑边 7、边缘 7）、屏幕圆角 47 → 60、机身外圆角 68 → 74，侧键位置与长度按 16 Pro 重排。删掉刘海 `notch-width/height/radius/ear-radius` 四个、静音键 `silent-switch-top/height` 两个；新增操作按钮 `action-button-top/height`、相机控制 `camera-control-top/height/color`。`power-button-*` 路径保留（仍是右侧电源键），标签改为「侧边按钮」。每条说明都改写：出处「设计负责人 2026-10-14 要求改为 iPhone 16 Pro 外观、去掉灵动岛」（没有对应的 Figma 节点，不写节点），取值依据见下「取值」，没有官方数值的写「公开资料估算」或「目测近似」。仍全部 `provisional`、没有深色取值 |
| `packages/tokens/src/app/viewer.json` | `viewer.breakpoint-device-shell` 470 → 456（外壳总宽 424 + 两侧各 `space.16`），说明跟着改 |
| `packages/tokens/dist/*` | `pnpm tokens:build` 后提交（`tokens.css` 的 `:root` 里 `--device-shell-*` 由 19 行变 18 行、断点 456；`index.js`/`index.d.ts` 的 `deviceShell` 一组；`tokens.json`、`tokens-lite.json`）。`theme.css`、Figma 回写不变（app 层本来就不进这两处） |
| `packages/ui/src/device/device-shell.css` | 删掉刘海与两肩的样式；侧键改为操作按钮、音量加、音量减（左）与侧边按钮（右），凸出 3；相机控制画在机身右侧边缘上（宽度就是边缘宽，评审修复后是 4、两端圆头，颜色 `camera-control-color`，不凸出）。文件头注释按 16 Pro 改写（外壳 424×872） |
| `packages/ui/src/device/DeviceShell.tsx` | 去掉刘海元素；侧键列表 `action`、`volume-up`、`volume-down`（左）、`power`、`camera-control`（右）；屏幕里的内容套上 `InDeviceShell`；从同一个子路径再导出 `InDeviceShell` |
| `packages/ui/src/device/in-device-shell.tsx`（新） | 「在手机外壳的屏幕里」的 React 上下文：`InDeviceShell`（提供）与 `useInDeviceShell`（读）。只给外壳用的内部机制，不进主入口 |
| `packages/ui/src/status-bar/StatusBar.tsx`、`rules.md` | 灵动岛胶囊加 `data-part="dynamic-island"`（稳定的定位标记）；读 `useInDeviceShell()`，在外壳里 `visibility: hidden`——保留占位，时间与三个图标位置不变；外壳外不写，与原来一样。没有加属性，契约（`status-bar.contract.ts`、版本 1.0.0）不变。`rules.md` 加一节「在手机外壳里」 |
| `apps/docs/src/preview/PreviewPage.tsx` | 预览地址带 `shell=1` 时把 `PageView` 放进 `InDeviceShell`；不带照旧 |
| `apps/docs/src/pages/pages/PagePreview.tsx`、`PagesOverview.tsx` | 两处页面预览 iframe 的地址加 `shell=1`；注释改为 16 Pro（「外壳约 886 高」→「外壳 872 高」） |
| `apps/export/src/viewer/Viewer.tsx` | 只改注释：外壳直接包着 `PageView`，胶囊由外壳给的上下文隐藏，不用另外处理；窄视口不画外壳时胶囊照旧 |
| 测试 | `packages/tokens/test/device-shell.test.ts`、`packages/ui/test/browser/device-shell.test.tsx`、`apps/docs/test/browser/device-shell.test.tsx` 按新外壳改写；`apps/docs/test/browser/preview-rendering.test.tsx` 新增 2 条；`apps/export/test/export.test.ts` 的外壳用例按新外壳改；`apps/docs/test/browser/pages-overview.test.tsx` 改一条期望（见下「改了的断言」） |
| 文档与注释 | 根 `README.md`、`packages/ui/README.md`、`packages/tokens/README.md`、`apps/docs/README.md`（含 `preview.html` 查询字符串一条）、`docs/guides/dark-mode.md`、`apps/docs/src/styles/overview.css` 与 `apps/export/src/viewer/viewer.css` 的注释 |

没动的：`tools/token-lint/exemptions.json`（`TL_APP` 豁免仍只放行 `packages/ui/src/device/device-shell.css`；新文件 `in-device-shell.tsx` 不引用 app 层变量，`pnpm lint:tokens` 照常检查它）；各包截图基准、7 张页面暗色基准、组件缩略图（`git status` 没有任何 `__screenshots__` 或 `apps/docs/src/thumbnails/` 的改动）；治理 JSON；`governance/census/` 的覆盖率记录（app 层变量本来就不计入覆盖率；没有改动普查目录，`tools/figma/test/census-baseline.test.ts` 守着的 99.5%、1810/1819、41 条例外这条基线在全量测试里通过）。

## 取值（写进了各变量的 `$description`）

主会话的裁定：屏幕里仍是参考机型 `layout.screen` 390×844（D-7，页面按它设计；查看器切到 375 时外壳照旧跟着变窄）。iPhone 16 Pro 逻辑分辨率 402×874，宽高比 0.4600，与 390×844 的 0.4621 几乎一样，外壳按 16 Pro 的外观比例、以屏幕宽度比 390/402 ≈ 0.970 缩放画。

公开数据：机身 149.6 × 71.5 mm（iFixit 等公开规格）；屏幕 1206 × 2622 像素、460 ppi → 66.59 × 144.78 mm，1 pt ≈ 0.1657 mm。

| 变量 | 改前 | 改后 | 依据 |
|---|---|---|---|
| `device-shell.bezel-width` | 17 | **10**（实现提交时 7） | 屏幕边缘到机身外沿左右 (71.5 − 66.59)/2 ≈ 2.46 mm ≈ 14.8 pt、上下 ≈ 2.41 mm ≈ 14.5 pt，× 0.970 ≈ 14 = 黑边 + 边缘，合计 14 是公开资料估算。拆分按产品图目测（评审修复，主会话裁定）：黑色钛金属边框正面看是一圈细边，边缘取 4，其余 10 是黑边。实现提交时按上市前报道的黑边约 1.2 mm ≈ 7.2 pt × 0.970 ≈ 7 拆成 7/7 |
| `device-shell.edge-width` | 4 | **4**（实现提交时 7） | 拆分按产品图目测，与上一版刘海屏外壳相同；合计 14 是公开资料估算 |
| `device-shell.screen-radius` | 47 | **60** | 没找到官方或可核对的数值；15 Pro 约 55 pt，报道称 16 Pro 更圆，按约 62 pt 估 × 0.970 ≈ 60。公开资料估算 |
| `device-shell.body-radius` | 68 | **74** | 与屏幕同心：60 + 10 + 4（实现提交时 60 + 7 + 7，同为 74） |
| `device-shell.button-width` | 3 | 3 | 沿用；目测近似 |
| `device-shell.action-button-top` / `-height` | （静音键 116 / 32） | **140 / 44** | 目测近似（从机身上沿量，含边缘；机身总高 844 + 2 × 14 = 872） |
| `device-shell.volume-up-top` | 180 | **205** | 目测近似 |
| `device-shell.volume-down-top` | 258 | **285** | 目测近似（与音量加相隔 18） |
| `device-shell.volume-button-height` | 62 | 62 | 目测近似 |
| `device-shell.power-button-top` / `-height` | 210 / 100 | **220 / 96** | 目测近似（侧边按钮，右侧） |
| `device-shell.camera-control-top` / `-height` | — | **520 / 62** | 目测近似（右侧下半部，与机身齐平不凸出） |
| `device-shell.body-color` | `{color.neutral.1000}` #000000 | 不变 | 黑色钛金属外观 |
| `device-shell.edge-color`、`button-color` | `{color.neutral.700}` #4D4D4D | 不变 | 同上；#2D2D2D 是夜间专用原始色，不能用 |
| `device-shell.camera-control-color` | — | **`{color.neutral.500}` #808080** | 代为决定，见「取舍」第 3 条 |
| `device-shell.notch-width/height/radius/ear-radius` | 162 / 47 / 20 / 6 | **删除** | 16 Pro 没有刘海，外壳顶部不画任何东西 |
| `device-shell.silent-switch-top/height` | 116 / 32 | **删除** | 换成操作按钮 `action-button-*` |
| `viewer.breakpoint-device-shell` | 470 | **456** | 外壳总宽 390 + 2 × (10 + 4 + 3) = 424，+ 两侧各 `space.16` |

外壳外框 438×886 → **424×872**（机身 418×872，宽高比 0.4794；16 Pro 真机 71.5/149.6 = 0.4779）。

## 灵动岛隐藏的机制

要求：外壳里状态栏的胶囊不可见、位置保留；`StatusBar` 组件页、页面截图基准、各包截图基准里的胶囊照旧；导出查看器窄视口（不画外壳）照旧——隐藏跟着外壳走；三处都生效、不改页面配置、不进组件契约的公开属性。

- **上下文，不是样式**：`DeviceShell` 给屏幕里的内容套 `InDeviceShell`（React 上下文），`StatusBar` 读 `useInDeviceShell()`，在外壳里给胶囊写行内 `visibility: hidden`。`visibility` 保留盒子，`flex` 布局不变，时间与图标一点都不动（测试按「与外壳外逐个比较位置和大小」钉住）。
- **导出查看器**：外壳直接包着 `PageView`，上下文直接传到状态栏，`Viewer.tsx` 不用改代码；窄于断点时不套外壳，也就没有上下文，胶囊照旧。
- **文档站（iframe）**：外壳在父文档、页面在 `preview.html?kind=page` 的 iframe 里，父文档的样式和 React 上下文都进不了 iframe。页面详情与页面总览给 iframe 地址加 `shell=1`，`PreviewPage` 读到它就把 `PageView` 放进 `InDeviceShell`。
- **`kind=page` 的其他使用者（核对过）**：只有页面详情、页面总览两处 iframe（都在外壳里，都加了 `shell=1`）和测试 `preview-rendering.test.tsx`（直接渲染、不带 `shell`）；组件缩略图脚本 `pnpm docs:thumbnails` 用的是自己的取景页 `scripts/thumbnail-capture/`，不经过 `preview.html`；`anchors.test.tsx` 只链到 `/preview.html` 本身。不带 `shell` 的预览（单独打开、组件预览）照旧显示胶囊，没有误伤。
- **不进公开契约**：`StatusBar` 没加属性；`InDeviceShell` 只从子路径 `@ddmc-ds/ui/device-shell` 导出（与 `DeviceShell` 一样不进主入口、不登记契约、不进组件清单）。胶囊多了一个 `data-part="dynamic-island"`，与包里其他组件内部节点的 `data-part` 同一用法（定位用，不是属性）。

## 取舍（需求没覆盖、按「贴近真机外观、改动面最小、页面与截图基准不变」自己定的）

1. **隐藏机制用 React 上下文 + 地址参数 `shell=1`**，没用「外壳的样式表里写 `[data-ddmc-device-shell] [data-part=dynamic-island] { visibility: hidden }`」：样式进不了 iframe，iframe 那一侧还得再约定一个属性名、再引入一份样式；上下文有类型、导出查看器零改动。没用「iframe 自己去读 `frameElement` 是否在外壳里」：那样把页面的样子绑在父文档的结构上，跨源时也读不到；地址参数显式、能单独测。
2. **`power-button-*` 路径与 `data-button="power"` 保留**，只把标签改为「侧边按钮」：仍是同一个电源键，改名会多改一串引用；静音键与操作按钮是不同的键，改了名（`silent-switch-*` → `action-button-*`，`data-button` `silent` → `action`）。
3. **相机控制颜色取 `color.neutral.500`（#808080）**：它与机身边缘齐平，只能靠颜色看出来。浅色取值能用的灰阶里，比边缘暗的只有 #1A1A1A（`neutral.900`）和纯黑——#1A1A1A 正好是文档站深色舞台的颜色，画出来像边缘断了一截；#5C5C5C、#515151、#2D2D2D 是夜间专用原始色（`dark-mode.test.ts` 守着）。所以取亮一档的 #808080，深浅舞台上都看得出来。
4. **相机控制画法**：一段与边缘同宽（评审修复后是 4，实现提交时 7）的圆头条，盖在机身右侧边缘上（从外框右沿让过侧键凸出的 3），不改变外框尺寸；圆头用「圆角取边缘宽，浏览器按比例缩到一半」得到，不写 calc。
5. **`visibility: hidden` 而不是不渲染胶囊**：要保留占位；胶囊没有文字与可交互内容，隐藏与否对读屏没有影响。
6. **`InDeviceShell` 从 `@ddmc-ds/ui/device-shell` 子路径导出**（没有为它新开子路径）：文档站预览页引入它时，构建按需摇掉了 `DeviceShell` 与 `device-shell.css`，`preview.html` 只多一个 236 字节的小 chunk（`in-device-shell-*.js`），样式表没有进预览入口（`gates/docs-entry-bytes.txt`：同一次构建的 `preview.html` 资源列表里没有 `DeviceShell-*.css`，脚本 `scripts/entry-bytes.mjs`）。
7. **文档站首屏多 43 字节**（见门禁）：页面详情、页面总览两个按需路由多依赖一个 `in-device-shell` chunk，入口里按需加载的依赖表多这一个文件名（37 字节）与两个路由各一个下标（6 字节）。外壳本身仍不在首屏。

## 测试（先 RED）

RED 输出在 `red/`（只有测试、还没有实现时跑的；每份开头写命令、检出、开始时间，结尾 `exit=`）：

| 文件 | RED |
|---|---|
| `red/tokens-device-shell.txt` | `packages/tokens/test/device-shell.test.ts` 12 条里 11 条失败（路径表、出处、iPhone 16 Pro 依据、目测近似与公开资料估算、7/7/60/74、侧键位置、没有刘海、相机控制颜色、`tokens.css` 里的新变量、外壳总宽 424、侧键排列）；通过的 1 条是「外圆角与屏幕圆角同心」的等式守卫，旧取值 47 + 17 + 4 = 68 也成立 |
| `red/ui-device-shell.txt` | `packages/ui/test/browser/device-shell.test.tsx` 整个文件导入失败：`DeviceShell.tsx` 没有导出 `InDeviceShell` |
| `red/ui-device-shell-2.txt` | 第二次：只加了 `in-device-shell.tsx` 与 `DeviceShell.tsx` 里一行再导出（`StatusBar`、外壳样式、设计变量都没改）。10 条里 8 条失败（还有刘海、黑边 17、屏幕里多一个刘海层、胶囊没有 `data-part`、`InDeviceShell` 不隐藏胶囊、侧键名、颜色比较里取不到相机控制、375 下取不到相机控制）；通过的 2 条是尺寸与圆角裁切，它们按设计变量算期望值，旧取值下也成立 |
| `red/docs-3-files.txt` | 文档站 `device-shell`、`preview-rendering`、`pages-overview` 三个文件 40 条里 7 条失败：页面详情浅深两条（还有刘海）、胶囊隐藏与占位（找不到 `data-part="dynamic-island"`，等到超时）、缩略图地址没有 `shell=1`、`preview-rendering` 新增的两条（没有 `data-part`；「组件预览照旧显示」这条也因为找不到标记而失败）、`pages-overview` 改过的地址期望 |
| `red/export-shell.txt` | `apps/export/test/export.test.ts` 4 条失败：外壳结构（还有刘海）、胶囊隐藏与占位、375 切换（取不到相机控制）、深浅颜色（取不到相机控制）。断点那一条在 RED 时通过：它按设计变量算（断点 − 1、断点）并钉住等式，旧取值 438 + 32 = 470 也成立；新断点 456 由 tokens 测试钉住 |

### 新增与改写的断言

- tokens：18 个路径（没有 `notch`、`silent`）、tier 是 app；出处、不写 Figma 节点、不再写「刘海屏」；尺寸写 iPhone 16 Pro 依据，黑边、边缘、屏幕圆角写 390/402；侧键写「目测近似」且不写毫米数，黑边、边缘、屏幕圆角写「公开资料估算」，不说成官方规格；取值 10/4/60/74/3（评审修复后；实现提交时 7/7/60/74/3）；五个侧键的位置与长度；相机控制颜色是原始灰、不是黑、与边缘不同；两主题相同；同心；外壳总宽 424、断点 = 424 + 32；左右两侧侧键各自不重叠、都在机身直边以内。
- ui：没有刘海；五个侧键与左右；黑边 10、边缘 4（评审修复后；实现提交时 7、7）、外圆角 74、屏幕圆角 60（计算样式）；屏幕圆角裁切（真实像素）；屏幕里只有内容一层、屏幕上沿正中一带是内容色；**外壳里胶囊 `visibility: hidden`、胶囊/时间/三个图标的位置与大小和外壳外逐个相同、胶囊仍是 125×37，真实像素上外壳里胶囊位置是页面的底、外壳外是黑**；`InDeviceShell` 单独套也隐藏、不画外壳；四个侧键凸出在机身外沿、相机控制在机身以内贴右沿、宽度等于边缘宽、在下半部，真实像素上相机控制正中是它的颜色、上面一段是边缘色；深浅两主题颜色相同（含相机控制）；375 下右侧两个键仍贴机身右沿。
- 文档站：页面详情（浅、深）没有刘海、五个侧键、iframe 地址带 `shell=1`；**真实页面 iframe 里胶囊隐藏，位置与不带 `shell` 的同一页面逐个相同**；页面总览缩略图地址带 `shell=1`、iframe 里真实页面的胶囊隐藏；`preview-rendering`：`shell=1` 与不带并排渲染，隐藏、占位相同、不带的照旧是黑色胶囊；StatusBar 的组件预览照旧显示胶囊。原有的缩放、对齐、裁切、居中、组件页不加外壳等用例都在，按新尺寸通过。
- 导出：外壳没有刘海、五个侧键；**宽视口（画外壳）胶囊隐藏、窄视口（不画外壳）照旧显示，胶囊/时间/图标的位置在两种视口里逐个相同**；375 切换外壳跟着变窄、右侧两个键仍贴机身右沿；四种主题情况颜色相同（含相机控制）；断点用例加一条等式（外壳总宽 + 两侧 `space.16`），视口仍取「参考机型 390、断点 − 1、断点、桌面」，有无外壳、没有横向滚动的断言都保留。

### 改了的断言（原有用例）

1. `apps/docs/test/browser/pages-overview.test.tsx`「进入视口的那一张才挂载……」：缩略图地址的期望 `/preview.html?kind=page&id=${id}` → `/preview.html?kind=page&id=${id}&shell=1`（地址多了一个参数，不是放宽；「默认状态：地址里没有 state」照旧）。
2. 外壳自己的三个测试文件（ui、文档站、导出）里关于刘海的断言（刘海尺寸、贴上沿居中、盖住胶囊、不挡时间与图标、刘海黑色）整条换成上面的「没有刘海、胶囊隐藏与占位」——外观要求变了；静音键 → 操作按钮，侧键列表多了相机控制。

没有删掉与外壳无关的断言。

## 门禁（`gates/`，每份日志开头写命令、检出、开始时间，结尾 `exit=`）

| 门禁 | 结果 | 日志 |
|---|---|---|
| `pnpm tokens:build` | exit 0，dist 已提交；提交后再构建一次，只有 `tokens.json`、`tokens-lite.json` 的 `generatedAt` 时间戳不同（已还原，没有提交） | `tokens-build.txt` |
| `pnpm -r run typecheck` | exit 0 | `typecheck.txt` |
| `pnpm lint:tokens` | exit 0，546 个文件（多了 `in-device-shell.tsx`），没有写死的数值 | `lint-tokens.txt` |
| `pnpm -r run test` | exit 0，**一次通过、没有重跑**：11 个包 250 个测试文件，8,247 条通过，4 条跳过（导出测试原有的按条件跳过）。本次条数变化：tokens +2（外壳设计变量测试 10 → 12 条）、ui +1（外壳测试 9 → 10 条，包内共 2,129）、文档站 +3（共 1,338）、导出 0（刘海一条换成灵动岛一条） | `test.txt` |
| `pnpm docs:build` | exit 0；首屏（`index.html` 同步加载的 JS，算法同 `build-lazy.test.ts`）**308,081 字节**，预算 600,000。上两轮报告（手机外壳、组件预览修复）记录的都是 308,038，多的 43 字节见「取舍」第 7 条（推算：文件名 37 + 两个下标 6，与差值相等） | `docs-build.txt`、`docs-entry-bytes.txt` |
| `pnpm export` | exit 0，7 页都在 2253 KB 以内，每页少 415 字节（见下表） | `export.txt`（改前 `export-before.txt`；逐页字节 `export-before-bytes.txt`、`export-after-bytes.txt`） |
| `pnpm governance check --phase 0..6` | 没有漂移；阶段 0–3、6 照旧列出原有的待确认与待追认项、退出码 1，阶段 4、5 没有待确认项。与 main 上一轮的输出逐行比较，除了分隔行写法不同，内容完全一样 | `governance.txt` |

截图基准一张没变（各包 `__screenshots__`、页面暗色基准都没有改动）。RED 与实现过程中各测试生成的失败截图（`__screenshots__` 下 `-1.png` 结尾的 10 张）与 `.vitest-attachments/` 都在 `.gitignore` 里，交付前已删掉。

## 导出体积（`pnpm export`，7 页 ≤ 2253 KB；2.2 MiB = 2,306,867 字节）

| 页面 | 改前（字节，65bd97ee） | 改后（字节） | 变化 | 余量 |
|---|---|---|---|---|
| cart | 904,812 | 904,397 | −415 | 1,402,470 |
| category | 1,597,986 | 1,597,571 | −415 | 709,296 |
| checkout | 651,205 | 650,790 | −415 | 1,656,077 |
| **home** | **2,289,778** | **2,289,363** | −415 | **17,504（原来 17,089）** |
| order-detail | 943,340 | 942,925 | −415 | 1,363,942 |
| product-detail | 1,158,303 | 1,157,888 | −415 | 1,148,979 |
| profile | 1,095,621 | 1,095,206 | −415 | 1,211,661 |

拆开看（`<style>` 与 `<script>` 的内容分别量）：CSS 每页 −583 字节（刘海与两肩的规则、径向渐变去掉，`:root` 少一个变量、几个变量名变短，多一条相机控制的规则），JS 每页 +168 字节（`InDeviceShell` 上下文、`StatusBar` 读上下文与 `data-part`、`vars` 映射里 `deviceShell` 一组的变化）。
（简报里写的首页 2,289,742 字节是组件预览修复之前的数；main `65bd97ee` 上实测 2,289,778。）

## 截图（`screenshots/`，无损 PNG，2 倍像素，`scripts/shot.mjs before|after`）

改前在 main `65bd97ee`（实现之前的同一个工作树）上截，改后在实现之后截；两次都是 `pnpm docs:build` + `vite preview --port 5197`（用完已关）与 `pnpm export` 的产物。脚本打印的尺寸、颜色、胶囊可见性在 `scripts/shot-output-before.txt`、`scripts/shot-output-after.txt`。

| 文件 | 内容 |
|---|---|
| `docs-page-detail-light-{before,after}.png`、`docs-page-detail-dark-{before,after}.png` | 文档站页面详情（首页）舞台里的外壳。改后：外壳 424×872、黑边 10、边缘 4（评审修复后重截，见末尾「评审修复」）、圆角 74/60，没有刘海，状态栏胶囊 `visibility: hidden`，胶囊、时间（左 48.875）、图标（左 257.5）的位置与改前相同 |
| `docs-page-detail-top-{before,after}.png`、`compare-docs-page-detail-top.png` | 外壳顶部局部，左改前（刘海盖住胶囊）、右改后（顶部什么都不画，胶囊隐藏） |
| `docs-pages-overview-light-{before,after}.png`、`docs-pages-overview-dark-{before,after}.png` | 页面总览整个卡片网格。缩放比 0.518 → 0.535，缩略图框高 493 → 501，7 张一样高；7 张缩略图里的胶囊都隐藏 |
| `export-viewer-home-{before,after}.png` | 导出查看器首页，1280 宽（画外壳），含工具条 |
| `export-viewer-home-390-after.png` | 导出查看器首页，390 宽（不画外壳），胶囊照旧显示。改前改后两张逐字节相同（`scripts/cmp-390.txt`），所以只留一张 |

整张图的改前改后没有再拼成对照图（每张拼出来约 3 MB，与两张原图重复），只拼了顶部局部（`scripts/compose.mjs`）。

## 疑虑（待设计负责人看）

1. **取值大多不是官方数值**：黑边与边缘合计 14、屏幕圆角 60（15 Pro 55 pt 加「16 Pro 更圆」的报道估成 62）都是公开资料估算；黑边与边缘怎么拆（评审修复后 10/4）、五个侧键的位置与长度是按产品图目测的。说明里都如实写了，全部 `provisional`。
2. ~~**深灰边缘与黑边一样宽**（7/7）：截图里深灰一圈比较显眼~~——评审修复已按主会话裁定改为黑边 10、边缘 4，见末尾「评审修复」。
3. **相机控制的颜色 #808080 是代为决定的**（理由见「取舍」第 3 条），实机是蓝宝石玻璃、颜色随机身；它只是边缘上一段亮一点的圆头条。
4. **状态栏仍按页面原来的样子排**：页面的 `StatusBar` 高 59（治理项 `rules.statusBarModel` 取 A），时间与图标位置没有按 16 Pro 实机重新核对，只是按要求保持不变、隐藏胶囊。
5. **隐藏胶囊靠预览地址的 `shell=1`**：以后若有别处把页面预览 iframe 放进外壳，也要带这个参数，否则会画出胶囊；不带参数打开预览（单独打开、组件预览）照旧显示，这是有意的。
6. **导出查看器断点 470 → 456**：456–469 宽的视口以前不画外壳、现在画（外壳总宽变窄了，两侧仍各留 16，没有横向滚动，测试钉住）。
7. 上一轮疑虑里「刘海比真机深」一条不再存在（没有刘海了）；「新增一条 `TL_APP` 豁免」「WebKit 上圆角裁切没有验证」「跨断点重新挂载」几条照旧。
8. 证据目录约 14 MB，主要是 13 张 2 倍像素截图。

## 评审修复（2026-10-14，评审结论：需求符合、代码质量 Approved，另有主会话裁定 1 条、Minor 2 条）

同一工作树、同一分支上的新提交，没有改写历史。`gates-review/`、`red-review/` 的日志是提交前在同一份工作区上跑的（检出一栏写「a6adf6b3 + 工作区改动」）。

### A. 黑边 10、机身边缘 4（主会话裁定，针对疑虑 2）

- 取值：`device-shell.bezel-width` 7 → **10**，`device-shell.edge-width` 7 → **4**，合计 14 不变——机身外圆角 74（60 + 10 + 4）、外壳 424×872、导出断点 456 都不变。
- 说明：两条都改成「合计 14 按公开尺寸估算（公开资料估算）；拆分按产品图目测——黑色钛金属边框正面看是一圈细边，边缘取 4（与上一版刘海屏外壳相同），其余 10 是黑边（目测近似）」；
  `body-radius`、`viewer.breakpoint-device-shell` 说明里的算式跟着改；`device-shell.css` 文件头、`PagePreview.tsx` 注释里的「黑边 7、边缘 7」改成 10、4。相机控制的宽度取边缘宽，跟着变成 4。
- 测试（先 RED）：`packages/tokens/test/device-shell.test.ts` 取值期望改为 10/4，并新增「黑边与边缘的说明写目测近似（拆分是目测）」；`packages/ui/test/browser/device-shell.test.tsx` 计算样式期望改为 `10px`/`4px`。
  RED：`red-review/tokens-bezel-edge.txt` 12 条里 2 条失败（「expected 7 to be 10」，黑边说明里没有「目测近似」）；`red-review/ui-bezel-edge.txt` 10 条里 1 条失败（「黑边: expected '7px' to be '10px'」）。
  文档站、导出、ui 其余用例的期望值都从设计变量算（圆角裁切的取样点按「屏幕圆角 + 黑边一半」，黑边 10 时离屏幕角对角线往里 14 像素），不用改。
- **改了自己上一轮新写的一条断言**：`device-shell.test.ts`「不再写刘海屏参考图」原来是 `not.toContain('刘海屏')`，裁定的说明文字要写「与上一版刘海屏外壳相同」，改为 `not.toContain('刘海屏真机外观')`——它要拦的是上一版的出处原文「参考图（iPhone 刘海屏真机外观）」，意图不变。
- 截图：`screenshots/` 里改后的六张（文档站页面详情浅深、页面总览浅深、导出查看器宽视口、顶部局部）与 `compare-docs-page-detail-top.png` 重截覆盖，`scripts/shot-output-after.txt` 同步更新（黑边 `10px`、边缘 `4px`，其余量值与上一轮相同：外壳 424×872、总览缩放比 0.535、缩略图框 501、胶囊隐藏且位置不变）。
  窄视口那张 `export-viewer-home-390-after.png` 重截后逐字节不变（git 没有改动）。

### B. Minor 1：`StatusBar` 的 `rules.md` 只写看得到的现象

`rules.md` 会经 `pnpm manifest` 全文进 `components.json` 的 `rules` 字段（AI 生成页面读的清单），原来那一节写了子路径 `@ddmc-ds/ui/device-shell` 与上下文机制，与「不进组件清单与 AI 上下文」矛盾。
现在只留：「放在 App 页面预览的手机外壳里时（……），正中的灵动岛胶囊不可见、保留占位，时间与信号、Wi-Fi、电池图标的位置不变。不需要传参数；不在外壳里时胶囊照旧显示。」机制留在 `StatusBar.tsx` 的注释里。
`pnpm manifest` exit 0（`gates-review/manifest.txt`）；生成的 `components.json` 里 StatusBar 的 `rules` 是新的这一节，整份清单里没有 `@ddmc-ds/ui/device-shell`、`InDeviceShell`，StatusBar 的规则里没有「上下文」。
清单输出目录 `dist-manifest/` 在 `.gitignore` 里，不是入库产物，没有要提交的。

### C. Minor 2：`shell=1` 的约定收到一个文件

新文件 `apps/docs/src/preview/page-preview-src.ts`：参数名常量 `PAGE_PREVIEW_SHELL_PARAM`（`'shell'`）、写地址的 `pagePreviewSrc({ id, state, inShell })`（参数顺序 kind、id、shell、state，与原来一样）、读地址的 `isInShell(searchParams)`。
页面详情、页面总览两处写入，`PreviewPage` 一处读取，都改用它；行为不变（`pages-overview.test.tsx` 对缩略图地址的整串期望、`docs.test.tsx` 的状态切换、文档站外壳测试照旧通过，没有改测试）。
它与 `message.ts` 一样不含组件实现，两个构建入口都引用。构建后它是一个 219 字节的共享 chunk，首屏入口的按需依赖表多这一个文件名，见下面门禁。

### 门禁（`gates-review/`）

| 门禁 | 结果 | 日志 |
|---|---|---|
| `pnpm tokens:build` | exit 0，dist 提交（`tokens.css` 两行、`index.js`/`index.d.ts` 两个取值、`tokens.json`、`tokens-lite.json`） | `tokens-build.txt` |
| `pnpm -r run typecheck` | exit 0 | `typecheck.txt` |
| `pnpm lint:tokens` | exit 0，547 个文件（多了 `page-preview-src.ts`） | `lint-tokens.txt` |
| tokens、ui、文档站、导出四个包的测试 | exit 0，**一次通过、没有重跑**：tokens 11 个文件 401 条、ui 53 个文件 2,129 条、文档站 60 个文件 1,338 条、导出 8 个文件 106 条通过 4 条跳过（原有） | `test.txt` |
| `pnpm export` | exit 0，7 页都在预算内；每页比实现提交多 1 字节（`10px` 比 `7px` 多一个字符），首页 2,289,364 字节，**余量 17,503** | `export.txt`、`export-bytes.txt` |
| `pnpm governance check --phase 0..6` | 没有漂移，与上一轮 `gates/governance.txt` 逐行相同 | `governance.txt` |
| `pnpm manifest` | exit 0（见上 B） | `manifest.txt` |
| `pnpm docs:build`（截图用） | exit 0；首屏 308,125 字节（预算 600,000），比实现提交的 308,081 多 44：按需依赖表多 `page-preview-src` 这个文件名（37 + 逗号 1）与两个路由各一个下标（6） | `docs-build.txt` |

| 页面 | 改前（65bd97ee） | 实现提交 | 评审修复后 | 比改前 | 余量 |
|---|---|---|---|---|---|
| cart | 904,812 | 904,397 | 904,398 | −414 | 1,402,469 |
| category | 1,597,986 | 1,597,571 | 1,597,572 | −414 | 709,295 |
| checkout | 651,205 | 650,790 | 650,791 | −414 | 1,656,076 |
| **home** | 2,289,778 | 2,289,363 | **2,289,364** | −414 | **17,503** |
| order-detail | 943,340 | 942,925 | 942,926 | −414 | 1,363,941 |
| product-detail | 1,158,303 | 1,157,888 | 1,157,889 | −414 | 1,148,978 |
| profile | 1,095,621 | 1,095,206 | 1,095,207 | −414 | 1,211,660 |

截图基准一张没变。RED 时 ui 测试生成的 1 张失败截图与 `.vitest-attachments/` 已删掉。截图用的 `vite preview`（端口 5197）用完已关；上一轮留着的后台监视任务（盯全量测试日志的 `tail -f`）已停掉，交付时没有自己起的服务器或后台进程在跑。

