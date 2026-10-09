# 文档站组件预览两处调整的证据（设计负责人 2026-10-09）

分支 `docs/preview-polish`（基于 main `5cb234b`），工作树 `.claude/worktrees/docs-preview-polish`。环境见 `gates/arch.txt`（arm64，不用 timeout，不 playwright install，构建与测试依次执行）。

## 截图 `screenshots/`

1440 宽，浅色、深色各一组，`before-*` 是改动前（基线代码的开发服务器），`after-*` 是改动后（含评审修复，提交见 `review-fix/`）：

- `*-component-example-*.png`：组件页（`/components/Button`）「示例」第一张卡片（预览区 + 代码），设备框的描边去掉了；
- `*-overview-*.png`：组件总览 `/components` 整页（先滚一遍让懒加载的缩略图都加载），组件在卡片缩略区里居中；
- `supplement/`：改动后的补充——骨架示例（`/components/PrimaryTemplate` 用法预览）与页面预览（`/pages` 第一个页面），用来说明圆角的取舍与页面预览也受影响。

截图脚本 `scripts/shoot.mjs`、`scripts/supplement.mjs`（playwright，开发服务器开在 5191 端口，脚本按自己的位置解析仓库根，不写死工作树路径）。
图是 playwright 直接写出的无损 PNG（8 位 RGB，不是调色板），由 `scripts/lossless-png.mjs` 原样复制进来并逐像素核对（`review-fix/lossless-check.txt`）。
第一版提交的截图经过 sharp `png({ effort })` 重压缩——`effort` 会打开调色板量化与抖动，图被压成 256 色，after 总览图里还抖出了界面上没有的淡粉色块（评审 Minor 1），
评审后全部重截替换：`before-*` 是把改动的源文件临时换回 `5cb234b` 的版本、起开发服务器重截的（与第一次截的原图逐像素相同），之后换回。

## 实测：几类组件的截图里内容在哪（`measure/content-boxes.tsv`）

每个契约的缩略图是第一个示例的截图基准图（宽度都是设备宽度 390）。「内容」= 铺在浅色画布色 `docs.color.stage`（#FFFFFF）上之后与画布色精确不同的像素
（淡阴影也算；基准图的白底来自测试页面的默认背景，与 `docs.color.stage` 只是同值）。截图就是整个设备框、内容从顶上起铺满宽度的标成整屏，包围盒取整张图。
`scripts/content-boxes.mts` 用文档站插件同一个函数量出全部 95 个，并按 1440 宽总览的缩略区内框（259×196，空隙 8，画布留白 16，整屏不加留白）算出显示缩放
（下表是评审修复后的数）：

| 类别 | 例子 | 原图 | 内容包围盒 | 显示缩放 | 处理 |
|---|---|---|---|---|---|
| 基础组件（小） | Button | 390×30 | 0,0 52×30（最左边） | 1.000 | 裁出内容，真实尺寸居中 |
| 基础组件（通栏） | NavBar | 390×42 | 17,5 368×27 | 0.574 | 宽度放不下，等比缩小居中 |
| 楼层 | SoulRecipe | 390×390 | 18,19 306×353（偏左上） | 0.419 | 高度放不下，等比缩小居中 |
| 浮层（无遮罩） | Menu | 390×844 | 260,86 130×128（右上角） | 1.000 | 只剩菜单本身，真实尺寸居中 |
| 浮层（无遮罩） | Toast | 390×844 | 143,395 104×54 | 1.000 | 同上 |
| 浮层（整屏遮罩） | Sheet / Dialog | 390×844 | 整屏（遮罩与画布色不同） | 0.213 | 整屏完整显示、不加留白，等比缩小居中，不裁 |
| 骨架 | PrimaryTemplate | 390×844 | 整屏 | 0.213 | 同上 |

改动前缩略图是整张截图按缩略区缩放（通栏的图约 0.66，整屏的图按高度约 0.23，图本身还带 1px 边框），组件靠左上。第一版整屏类也加了 16 的画布留白，缩放约 0.19；
评审修复后整屏不加留白、只留上下 8 的空隙，回到约 0.21。所有卡片的画布都与缩略区内沿留 8 的空隙，所以放不下的楼层与通栏组件比第一版小约 7%～10%。

## TDD `tdd/`

- `red-browser.log`：先改测试、不改实现，跑 4 个浏览器测试文件——13 条失败，都是预期的原因（设备框边框 1px、Button/SoulRecipe/Menu 内容中心横向偏 111.5/11.9/29.9px、
  总览没有浅色画布那一层）；失败截图已删。
- `green-browser.log`：实现之后同一批 116 条全部通过。
- `counterproof-no-height-fit.log`：反证——把裁切框宽度里「按缩略区高度折算」那一项换成一个很大的值，整屏类与 SoulRecipe 被缩略区裁掉，`没有被裁掉` 的断言抓到（5 条失败），之后改回。
- `red-unit-against-baseline-plugin.log` / `green-unit.log`：插件的单元测试（包围盒算法、画布色来源、依赖文件登记）是实现之后补的，补测时把插件换回基线版本跑一遍是红的，换回来是绿的。

## 门禁 `gates/`（提交前在工作区上跑，工作区内容就是之后的提交 `ce2e3ab`：提交后 `git diff ce2e3ab` 除本目录外为空）

| 门禁 | 结果 |
|---|---|
| g01 `pnpm -r run typecheck` | exit 0 |
| g02 `pnpm lint:tokens` | exit 0，532 个文件无写死数值 |
| g03 `pnpm --filter @ddmc-ds/docs test` | exit 0，54 个文件、1,249 条 |
| g04 `pnpm docs:build` | exit 0 |
| g05 首屏入口 | 307,653 字节，与基线（`82f2069` 的门禁记录，之后到 `5cb234b` 只改了文档）相同；总览页按需 chunk 64.89 → 72.37 kB（gzip 9.27 → 10.80，多了包围盒数据），样式表 109.28 → 109.77 kB |
| g06 `pnpm -r --no-bail run test` | 第 2 次 exit 0：223 个文件、7,315 条（比 `82f2069` 多 11 条，都是这次新增的）。第 1 次只有 `manifest-fields-plugin.test.ts` 的文件监视用例 5 秒内没等到 change 事件（与本改动无关，上一轮也记过同样的偶发，见 `2026-10-09-drop-component-values-evidence/tdd/green-docs-unit-run1-watcher-flake.log`），单独跑 3 次都通过，日志留在 `g06-all-test-run1-watcher-flake.log` |
| g07 / g08 | 工作区只有本次改动；没有失败截图 |

没有新增或改动设计变量（只用了已有的 `--space-16`、`--radius-8`、`--radius-12`、`docs.color.stage`），所以没有跑 `pnpm tokens:build`，`packages/tokens/dist` 不变；
各包的截图基准图没有变化。

## 决定与取舍

- **设备框圆角两个主题都保留 `--radius-12`**：组件示例的内容离画布四角有空白，浅色下圆角看不出、也无害；骨架示例与页面预览铺满设备框，页面底灰在四角被裁成圆角，
  浅色下看得出，仍读成一块手机屏幕（`screenshots/supplement/`）；深色下浅色画布可见，有圆角比直角柔和（试过直角，更生硬）。没有分主题做，免得为一个圆角登记分主题的变量。
- **页面预览受影响**：`/pages/:id` 用的是同一个 `.docs-preview-device`，一并没有描边；舞台 `.docs-page-frame` 自己的外框不变。
- **总览缩略图**：原来缩略图本身带 1px 边框与 `--radius-8`（另一道描边），去掉了；裁出来的组件外面包一块无描边的浅色画布（留白 `--space-16`、圆角 `--radius-8`），
  浅色下与舞台同色，深色下组件不会带着白色直角边贴在深色舞台上。留白与圆角是代为决定的取值，用的都是已有阶梯变量（评审后又加了画布与缩略区内沿的空隙 8，
  整屏的不加留白；三个取值记在验收记录 §12）。
- 新增 devDependency `sharp@^0.35.4`（与 `apps/export` 同版本，锁文件只多 importer 一条），只在构建期的缩略图插件里用，不进产物。

## 断言的增删改

改（按新要求把旧值换成新值，没有放宽）：

1. `component-page.test.tsx`「浅色外壳里…设备框在舞台里带 1px 边框」→「…设备框没有描边」：`borderTopWidth` `'1px'` → `'0px'`。
2. `component-page.test.tsx`「iframe 保持设备整宽…设备框带 1px 边框与 --radius-12 圆角」：边框 `1` → `0`；「外宽 = 设备宽度加两侧边框」→「外宽 = 设备宽度」；圆角、overflow 两条不变。
3. `surface-layers.test.tsx`（浅色、深色各一）：`borderTopWidth === '1px'` → 四条边都是 `'0px'`。
4. `pages-overview.test.tsx`（浅色、深色各一）：设备框 `borderTopWidth` `'1px'` → `'0px'`。
5. `components-overview.test.tsx` 主题用例（浅色、深色各一）：原来断言缩略图 img 白底、1px 边框、`--radius-8` 圆角；改为缩略图外有一块浅色画布（在缩略框里）、画布白底、
   画布圆角 `--radius-8`、画布与 img 四条边都是 `0px`；「缩略框是舞台色」不变。
6. `plugin-watch-files.test.ts` 缩略图那条：登记的依赖文件除示例文件、基准图外还要有 `packages/tokens/dist/tokens.json`（加强）。

删（对应的东西不存在了）：

- `surface-layers.test.tsx` 的「边框与分隔线同色」（`borderTopColor`）与 `backgroundClip === 'padding-box'`，两个主题各两条；
- `components-overview.test.tsx` 主题用例里 img 的 `backgroundClip === 'padding-box'`（img 白底挪到画布上，见上面第 5 条）。

增：

- `components-overview.test.tsx`「组件总览：缩略图里组件居中」：Button、SoulRecipe、Menu、Sheet、PrimaryTemplate 各一条（内容中心与缩略区中心差 ≤ 2px，内容没被任何一层裁切容器裁掉）；
  「Button、Menu 缩放为 1，Sheet、PrimaryTemplate 缩放 < 1」一条；「每张卡片都居中、不被裁」一条。内容包围盒由测试自己从截图量（画进 canvas，与 `--docs-color-stage` 不同的像素），不读插件的数据。
- `shell-data.test.ts`「缩略图里组件内容的包围盒」4 条：画布色来自 `docs.color.stage`；两块内容合成一个包围盒；透明像素算背景、全画布色退回整张图；95 个契约的包围盒都在原图内，
  Button 只占一小段，Sheet、Dialog、PrimaryTemplate 占满宽度。

## 评审修复 `review-fix/`（评审结论 Ready，修 6 条 Minor）

1. 截图改为无损重截（见上面「截图」）：`lossless-check.txt`。
2. `apps/docs/scripts/thumbnails-plugin.ts` 顶部注释写明「精确颜色判背景、不设容差，近白的淡阴影算内容」的取舍。
3. 同处与 `overview.css`、测试注释改正：基准图的白底来自测试页面默认背景，与 `docs.color.stage` 只是同值，改它之前先看哪两条用例会红。
4. 留白 16、圆角 8（以及新加的空隙 8）作为代为决定的取值记进文档站验收记录 §12，写明用的 `--space-16`、`--radius-8`、`--space-8`。
5. 整屏类不加留白、画布不顶到缩略区内沿（先 RED）：`red-browser.log`（3 条失败：Sheet 画布留白 16、Sheet 画布顶到缩略区上沿空隙 0、Sheet 显示高度 166 不是放到最大）、
   `red-unit.log`（整屏判定没有）；`green-browser.log`（总览 20 条）、`green-unit.log`（21 条）。
   断言只增不改不删：`components-overview.test.tsx` 新增一组 3 条（整屏的 6 个画布四边留白为 0、别的 6 个四边留白都大于 0；每张卡片的画布四边与缩略区内沿的空隙
   不小于 1px 且不小于缩略区声明的 `--thumb-gap`；整屏的显示高度等于缩略区内框高减上下空隙），`shell-data.test.ts` 新增 1 条（整屏判定恰好是那 6 个、包围盒取整张图，
   Toast、Menu、Button、HomeHeader、RichTextDetail 不是整屏）。
6. 证据脚本按自己的位置解析仓库根，不再写死工作树路径。

门禁（工作区，内容即评审修复提交）：`g01` `pnpm -r run typecheck` exit 0；`g02` lint:tokens exit 0（532 个文件）；`g03` `pnpm --filter @ddmc-ds/docs test` 54 个文件、1,253 条全部通过；
`g04` `pnpm docs:build` exit 0；`g05` 首屏入口 307,653 字节不变（总览按需 chunk 73.84 kB，gzip 10.89 kB）；失败截图已删。

