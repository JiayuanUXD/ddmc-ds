# 「全部组件」总览缩略图变清晰、去掉组件外围白色背景的证据（设计负责人 2026-10-09）

设计负责人原话：「全部组件页面内的卡片上的组件有些模糊，请优化，另外，去掉组件的白色背景」。

分支 `docs/crisp-thumbnails`（基于 main `a699c45`），工作树 `.claude/worktrees/crisp-thumbnails`。环境见 `gates/arch.txt`（arm64 原生 shell，不用 timeout，
不 playwright install，构建与测试依次执行，没有同时跑）。

## 状态

完成。实现提交 `343af01`，本目录与验收记录 §12 的更新在其后的文档提交里。全套门禁在 `343af01` 上合格（见「门禁」）。
**待设计负责人决定**：深色主题下看不清的 10 张卡片（见「深色下看不清的卡片」），没有擅自加回白底。

## 做了什么

1. **缩略图单独生成**（`pnpm docs:thumbnails`，`apps/docs/scripts/generate-thumbnails.ts`、`scripts/thumbnails.ts`、取景页 `scripts/thumbnail-capture/`）：
   起一个文档站开发服务器（同一份 `vite.config.ts`，端口由系统分配，不开 WebSocket），Playwright Chromium 按设备框视口（`layout.screen`，390×844）、
   新登记的设计变量 `docs.overview-thumbnail-density`（number，取值 3）的设备像素比，逐个打开取景页渲染每个契约的**第一个示例**（与原来缩略图选的示例相同），
   对 `#root` 截透明背景的图（`omitBackground`），连续两次截图一模一样才算画稳；然后裁到组件内容（不透明度不为 0 的像素，淡阴影也算），
   按 CSS 像素向外对齐（CSS 尺寸是整数）；内容占满设备框的（整屏遮罩的浮层、ImageViewer、骨架）取整张；比缩略区高（`docs.overview-thumbnail-height`，198）的
   按 198 × 3 = 594 的像素高出图（它们只会缩小显示）。存成**无损 WebP**，提交在 `apps/docs/src/thumbnails/`：95 张 `<契约名>.webp`，
   `manifest.json`（每张的 CSS 尺寸、是不是整屏，总览页引入）、`sources.json`（生成记录：出图设置、示例名、截图基准图路径、示例源码与截图基准图的 sha256、像素尺寸，不进产物）。
   - 取景页的渲染方式与各包截图基准一致：示例外面包 `line-height: 0` 的 div，只引入组件自己的 `@ddmc-ds/ui/styles.css`，`<html lang="en">`（与 Vitest 测试页相同，汉字回退字体一致），
     价格字体主动加载、图片加载完才截。
   - 浮层打开时用程序把焦点移进去，一个从没有过鼠标操作的新页面里 Chromium 会画焦点环（第一版生成的 Menu 第一项外面有一圈蓝框，截图基准图里没有）。
     取景页先等一次鼠标按下再渲染，生成脚本在空白处点一下，焦点环就不画了。
   - 同一份代码连跑两次生成结果逐字节相同（`measure/generate-thumbnails.log` 是第二次的输出，跑完 `git status` 缩略图目录没有变化）。
2. **去掉白色画布**：`ComponentsOverview` 不再有浅色画布与裁切框，`<img class="docs-overview-thumb-image">` 直接放在缩略区里；缩略区底色就是舞台色
   （`docs.color.preview-stage`，浅色白、深色 #1A1A1A），组件自己的底色在图里。宽度算法不变：真实尺寸、缩略区内框宽扣两侧距离、按内框高折算的宽三者取最小。
   原来的「画布留白 16」改叫 `--thumb-padding`（不是整屏的组件四周再多留的一圈），「空隙 8」`--thumb-gap` 不变，整屏类只留空隙，所以组件在卡片里的大小与改动前一样。
   整屏类缩略图四角仍裁成 `--radius-8`（原来是整屏画布的圆角）。
3. **新鲜度**：`apps/docs/test/thumbnails.test.ts` 核对缩略图与契约、第一个示例一一对应，示例源码、截图基准图的哈希与生成记录一致，出图设置与设计变量一致；
   产物是无损 WebP、带透明通道、像素尺寸 = CSS 尺寸 × 密度、裁到内容；裁切算法用画出来的小图核对。示例或组件外观变了（各包截图测试会逼着更新截图基准图）没重新生成就失败，
   失败信息写着「运行 pnpm docs:thumbnails 重新生成」。
4. 构建期的缩略图插件（`virtual:ddmc-thumbnails`、按白底量包围盒）删掉；总览页直接引入 `manifest.json` 与 `../thumbnails/*.webp` 的 `?url&no-inline` glob。
   各包的截图基准图不再进文档站产物（原来 glob 了全部 271 张）。
5. 文档：`apps/docs/README.md`、根 `README.md` 的总览说明；文档站验收记录 §12 的取值表按新含义改写，并补「第二次调整」一段。顺带把 `apps/docs/README.md` 同一行里过时的
   「86 个组件」改成 95 个（与根 README、导航索引一致）。

### 为什么用图片，不在卡片里直接渲染组件

| | 生成的图片（采用） | 卡片里直接渲染组件 |
|---|---|---|
| 首屏 | 不变（307,648 字节） | 不变（总览页本来就按需加载） |
| 总览页要下载的 | 94 个图片请求、2,302,006 字节，靠近视口才请求；按需 chunk 13.66 kB | 全部组件实现与示例：今天的预览入口 `preview.html` 是 272 个 JS/CSS 文件、1,466,384 字节（gzip 513,823），还要在页面里同时渲染 95 个组件（含 6 个整屏） |
| 清晰度 | 3 倍像素，2 倍、3 倍屏上都不放大 | 矢量，最清晰 |
| 风险 | 改了示例或外观要重跑一条命令（测试会提醒） | 组件样式与文档站外壳样式会互相影响（组件页的示例为此放在 iframe 里）；浮层（Sheet、Dialog、Toast）挂到 body、锁滚动，不能原样放进卡片；整屏的要缩放 |

## 截图 `screenshots/`

1440 宽、无损 PNG（playwright 直接写出，8 位 RGB，不是调色板；`*-x4.png` 与 `dark-hard-to-see/` 由 sharp 只设压缩级别写出），`before-*` 是改动前（`a699c45` 的生产构建，
`vite preview`），`after-*` 是改动后（`343af01` 的生产构建）：

- `*-overview-light.png` / `*-overview-dark.png`：总览页局部，「基础组件」前三行九张卡片（1 倍像素）。改动前深色下每个组件垫着一块白板，改动后组件直接在深色缩略框上。
- `*-zoom-button-*.png`、`*-zoom-tag-*.png`：按钮、标签两张卡片的缩略区，2 倍像素（模拟 2 倍屏）；`*-zoom-button-*-x4.png` 是按钮缩略区正中 120 × 60 按最近邻放大 4 倍，
  改动前「确认」两个字明显发虚，改动后边缘清楚。
- `dark-hard-to-see/`：深色下看不清的卡片（见下节）。

截图脚本 `scripts/shoot.mjs`、`scripts/dark-cards.mjs`（脚本按自己的位置解析仓库根，不写死工作树路径）。

## 实测

| 项 | 改动前（`a699c45`） | 改动后（`343af01`） | 出处 |
|---|---|---|---|
| 首屏入口 JS（与 `build-lazy.test.ts` 同一算法） | 307,648 字节 | 307,648 字节（不变） | `before/dist.json`、`after/dist.json` |
| 总览页按需 chunk | 73,827 字节（gzip 10,869） | 13,661 字节（gzip 3,890） | 同上 |
| 文档站样式表 | 108,453 字节 | 108,012 字节 | 同上 |
| 产物里的截图基准图 | 271 张 | 0 张（缩略图 94 个 WebP，内容相同的两张合并） | 同上 |
| 从首页点进总览页、滚到底的请求 | 96 个（图片 94、脚本 2） | 96 个（图片 94、脚本 2），**新增 0 个** | `before/overview-network.json`、`after/overview-network.json` |
| 总览页图片总字节 | 2,170,547 | **2,302,006**（+6.1%） | 同上 |
| 总览页脚本字节 | 75,239 | 15,073 | 同上 |
| 缩略图像素 / 显示（1440 宽） | 按真实尺寸显示的小组件 1.0 倍（按钮 390 像素宽的图显示 390） | 最小 3.0 倍（按真实尺寸显示的），按钮 156×90 像素显示 52×30；楼层 PromoBar 5.3 倍；骨架 PrimaryTemplate 3.3 倍 | 浏览器测试、`measure/generate-thumbnails.log` |

- 图片格式：第一次生成时同一批图存成无损 PNG 是 4,627,202 字节，转成无损 WebP 是 2,325,546 字节，所以用 WebP；现在提交的 95 张 WebP 共 2,323,932 字节，
  总字节与改动前的 1 倍截图基准图相当。
  `thumbnails.test.ts` 按 RIFF 块核对每张都是无损编码（只有 VP8L，没有有损的 `VP8 `、`ALPH` 块）。
- `before/baseline-boxes.txt`：改动前每个契约用的截图基准图与包围盒（`scripts/baseline-boxes.mts`，只能在 `a699c45` 上跑）。
- `measure/compare-baselines.tsv`：新缩略图铺白底、缩回 1 倍后与截图基准图按内容对齐逐像素比（`scripts/compare-baselines.mjs`）。95 张里平均每通道差 ≤ 10 的 91 张；
  超过 10 的 4 张（PageNotice 24.7、InfiniteScroll 22.5、HomeIconGrid 17.8、IngredientNutrition 10.4）逐张目视过，内容一致，差值来自 1 倍与 3 倍的字形栅格化、
  细字的内容范围差 1 行造成的错位，以及组件白底现在算内容、对齐点不同。
  缩略图的内容范围普遍比原来的包围盒大：组件自己的白底原来与白底截图同色、被当成背景裁掉，现在是组件的一部分（如 AdSlot 112×29 → 372×75）。

## 深色下看不清的卡片（待设计负责人决定）

组件只有浅色设计。去掉白色画布后，组件里直接画在透明处、又是深色的东西（没有底色的黑字、深色图标）在深色缩略框（#1A1A1A）上看不清。按要求没有加回白底，名单如下，
对照图 `screenshots/dark-hard-to-see/sheet.png`（每行一张卡片，左浅色、右深色，2 倍像素），深色单图 `screenshots/dark-hard-to-see/<契约名>-dark.png`：

| 卡片 | 深色下看不清的部分 |
|---|---|
| 图标 Icon | 全部图标 |
| 可按压容器 Pressable | 图标 |
| 步进器 Stepper | 减号、加号（数字框看得见） |
| 加减号 QuantityControl | 中间的数字 |
| 分隔标题 DividerTitle | 标题文字与两个圆点（只剩两条线） |
| 模块标题 ModuleTitle | 「今日疯抢」文字（只剩闪电图标） |
| 选择按钮 SelectButton | 选项文字与未选中圆圈的描边（只剩白色圆） |
| 优惠活动 PromoActivities | 标题与各条说明文字（只剩红色标签与按钮） |
| 预估价明细 PriceEstimate | 顶上一行「购买 1 份享受以下优惠」 |
| 优惠券列表区 CouponList | 标题「会员专享品牌券」 |

另有两张边界变淡、文字仍看得清，不算看不清，一并放在对照图里：轻提示 Toast、菜单 Menu（半透明深色底与深色缩略框接近）。

名单是逐张看过深色总览定的；`measure/dark-visibility.tsv`（`scripts/dark-visibility.mjs`）作辅助：每个像素与周围一个 CSS 像素内的最大亮度对比度，
统计「浅色舞台上 ≥ 3:1、深色舞台上 < 3:1」的内容像素占比，上面 10 张在 13.5%～100%，Toast 16.3%、Menu 9.0% 是边界像素，其余 ≤ 2.9%。
灰色文字（如 PriceTextTag 的划线价、InfiniteScroll 的「加载中…」）在深色上对比度反而更高，不在名单里。

## TDD `tdd/`

先写测试、不改实现，跑 RED；实现后同一批测试 GREEN。失败截图（`apps/docs/test/browser/__screenshots__/`、`apps/docs/.vitest-attachments/`）跑完就删了。

- `red-unit.log`：`thumbnails.test.ts`、`shell-data.test.ts`、`docs-tokens.test.ts`、`plugin-watch-files.test.ts`、`build-lazy.test.ts`。4 个文件失败：
  `thumbnails.test.ts`、`shell-data.test.ts` 因被测模块 `scripts/thumbnails.ts` 还不存在整体导入失败；`build-lazy` 找不到缩略图 glob 的 chunk；`docs-tokens` 没有 `docs.overview-thumbnail-density`。
- `red-browser.log`：`components-overview.test.tsx` 27 条里 17 条失败，原因都是预期的：缩略图地址不是生成的缩略图；`.docs-overview-thumb-canvas` 是白底；
  按钮、标签、PromoBar 的自然像素宽 390 只有显示宽的 1.0、1.0、1.65 倍（骨架 PrimaryTemplate 原来缩小显示，本来就超过 2 倍，这条改动前后都通过）；按钮、标签图的四角是不透明的白；
  居中与留白用例按「不透明像素」量内容，白底基准图整张都是内容；`--docs-overview-thumbnail-density`、`--thumb-padding` 还不存在。
- `green-unit.log`（62 条）、`green-browser.log`（27 条）：`343af01` 上同一批全部通过。
- `counterproof-stale.log`：新鲜度反证，三次都失败、恢复后通过——①把 Button 第一个示例那一行按钮文字「确认」改成「确定」（`sed` 按整行替换，示例文件里另一个写法相同的示例一并改了）；②把 Button 的截图基准图换成另一张；
  ③把设计变量清单里的像素密度临时改成 2。三处都没重新生成缩略图，测试分别报「Button 的缩略图过期了…运行 pnpm docs:thumbnails 重新生成」「设计变量改了…」。
- `precommit-docs-test-watcher-flake.log`：提交前在工作区（内容与 `343af01` 相同）跑的一次 `pnpm --filter @ddmc-ds/docs test`，只有
  `manifest-fields-plugin.test.ts` 的文件监视用例 5 秒内没等到变化（与本改动无关的已知偶发，前几轮证据也记过），单独连跑 3 次都通过；门禁里的那次全部通过。

## 门禁 `gates/`（在提交 `343af01` 上跑）

| 门禁 | 结果 |
|---|---|
| g01 `pnpm -r run typecheck` | exit 0（`apps/docs/tsconfig.json` 的 include 加了 `scripts`，生成脚本与取景页一并检查） |
| g02 `pnpm lint:tokens` | exit 0，536 个文件无写死数值 |
| g03 `pnpm --filter @ddmc-ds/docs test` | exit 0，56 个文件、1,272 条（比改动前净增 15 条：新增 21 条，删 6 条，见下节） |
| g04 `pnpm docs:build` | exit 0 |
| 首屏 | 307,648 字节，与改动前相同（`build-lazy.test.ts` 的预算 600,000 不变） |
| g07 `pnpm -r --no-bail run test` | exit 0，227 个文件、7,295 条 |
| g08 | 工作区只有本目录未提交；没有失败截图 |

`pnpm tokens:build` 跑过一次（登记 `docs.overview-thumbnail-density`），`packages/tokens/dist` 的变化只有这一条变量（外加 `generatedAt`）。各包的截图基准图没有变化。

## 断言的增删改

改（按新要求把旧值换成新值，没有放宽）：

1. `components-overview.test.tsx`「四个分组；Button 卡片带缩略图…」：地址 `/button-.+-chromium-darwin/` → `/\/thumbnails\/Button\.webp/`（缩略图换了出处）。
2. 同文件「每张卡片都有缩略图」：地址 `/-chromium-darwin/` → `/thumbnails/<这张卡片的契约名>.webp`（比原来严：必须是自己那张）。
3. 同文件主题用例（浅色、深色各一）：原来断言缩略图外有一块浅色画布、画布白底、画布圆角 `--radius-8`、画布与 img 无描边；改为**每张卡片**（原来只查 Button）从 img 到缩略框之间的每一层
   （含 img 本身）背景色透明、没有背景图、没有描边；「缩略框是舞台色」不变。
4. 同文件量内容的助手 `contentBoxOf`：「与浅色画布色不同的像素」→「不透明度不为 0 的像素」（缩略图是透明背景）；只为它服务的 `stageRgb` 删掉。居中 ±2px、不被裁掉的判断不变。
5. 同文件「小组件按真实尺寸显示」：`缩放 ≈ 1`（截图 1 像素 = 1 CSS 像素）→ `显示宽 × docs.overview-thumbnail-density ≈ 自然像素宽`（误差 < 0.5 像素）；
   整屏的「缩放 < 1」→「显示高度 < 设备框高度 layout.screen.height」。
6. 同文件留白三条：①「整屏类浅色画布内边距为 0，别的内边距 > 0」→「整屏类上下与缩略区内沿的距离 ≈ `--thumb-gap`，别的四边 ≥ `--thumb-gap` + `--thumb-padding`（且 `--thumb-padding` > 0）」；
   ②「每张卡片的浅色画布与内沿至少 1px、至少 `--thumb-gap`」→「每张卡片的组件与内沿至少 1px；整屏的至少 `--thumb-gap`，别的至少 `--thumb-gap` + `--thumb-padding`」（非整屏从 8 提到 24，比原来严）；
   ③「整屏类显示高度 = 内框高 − 2 × 空隙」：显示高度改取 img 的实际高度（原来是缩放 × 原图高），期望值不变。
7. `build-lazy.test.ts` 缩略图一段：找 chunk 的标记 `-chromium-darwin.png` → glob 键 `../thumbnails/`（首屏不含它，且有正向对照）；不内联检查在 `data:image/png` 之外加 `data:image/webp`；
   「基准图作为带哈希的独立文件进产物」→「每个契约的缩略图都进了产物」（按文件内容核对：内容相同的两张 Vite 只输出一个文件）；原来「首屏入口不含 `-chromium-darwin.png`」的宽断言保留。
8. `shell-data.test.ts`「缩略图映射」：函数换成 `resolveThumbnailSources`，原有断言不变（键 = 契约名、基准图存在、两条路径正则），加一条「基准图属于第一个示例」。

删：

9. `shell-data.test.ts`「缩略图里组件内容的包围盒」5 条（画布色取自 `docs.color.stage`、两块内容合成一个包围盒、透明像素按铺在画布上算/整张同色退回整张、每个契约的包围盒落在原图里、
   整屏名单）：被测的 `measureContentBox`、`readCanvasColor`、`resolveThumbnailBoxes`、`toThumbnailBox` 随插件删掉。同样的判断搬到 `thumbnails.test.ts`：裁切算法 7 条
   （合成一个包围盒、半透明算内容、全透明报错、补透明像素、整屏取整张、浮层只裁内容、高度上限）与「整屏名单不变、Button 只占设备宽度的一小段」。
10. `plugin-watch-files.test.ts`「缩略图映射：每个契约的示例文件与解析到的截图基准图…」1 条：插件删掉了，缩略图是普通的 JSON 与图片引入，Vite 自己监视；是否过期由 `thumbnails.test.ts` 守着。

增：

11. `thumbnails.test.ts` 14 条（一一对应且不过期 4 条、产物 3 条、裁切算法 7 条）。
12. `components-overview.test.tsx` 7 条：清晰（按钮、标签、楼层 PromoBar、骨架 PrimaryTemplate 的自然像素宽、高 ≥ 显示宽、高 × 2，外加全部卡片）5 条；按钮、标签图四角透明、图里有不透明像素 2 条。
    「2 倍」是验收标准本身，写成测试里的具名常量 `MIN_PIXEL_DENSITY`；出图倍数是设计变量。
13. `docs-tokens.test.ts`「总览页版式已登记」加一条：`docs.overview-thumbnail-density` 是 number，取值 3。

RED 之后、GREEN 之前对新写断言的调整（需求不变）：

- 格式从 PNG 改成无损 WebP（字节减半）：`thumbnails.test.ts` 的文件名、格式断言，`build-lazy.test.ts` 的文件名，浏览器测试的地址正则跟着改，另加「无损编码」断言。
- 「带透明通道」：组件铺满自己包围盒、一个透明像素都没有的（AddToCartBar、BottomActionBar 等），无损 WebP 编码器不写透明通道；改为「带透明通道，或者逐像素核对全都不透明」。
- 产物里的缩略图从按文件名逐个核对改为按内容核对（同上第 7 条）。

## 疑虑

- 新鲜度只看第一个示例的源码与它截图基准图的哈希：示例文件里被引用的其它常量、取景页或生成脚本改了，若组件外观（截图基准图）没变就不会报过期。
- 缩略图来自取景页，不是截图基准图本身；渲染方式照着截图测试做了，95 张与基准图逐张对照过（`measure/compare-baselines.tsv`），但 3 倍渲染与 1 倍的字形、抗锯齿不会逐像素相同。
- 深色下 10 张卡片看不清，按要求没处理，等设计负责人决定（加回各自的浅色底、只给这几张加、或接受）。
- 总览页图片总字节比改动前多 6.1%（2.17 → 2.30 MB）；换成 PNG 会到约 4.6 MB。
- 留白 16、空隙 8、整屏圆角 8 沿用并改了含义，仍是代为决定的取值（验收记录 §12）；像素密度 3 是新登记的 `docs.*` 变量。
- 生成脚本依赖本机已装好的 Playwright Chromium（不在脚本里安装）；CI 里不跑生成，只跑新鲜度测试。
