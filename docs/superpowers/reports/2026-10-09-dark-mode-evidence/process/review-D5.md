# D5 评审：页面、文档站与导出

- 范围：`87c69d51..a0f78098`（`d2d2eab8`、`1c7a33e8`、`2fa48c9b`、`1cbb4648`、`b97b12c8`、`dba47bc9`、`a0f78098`），评审包 `.superpowers/sdd/dark-mode/review-D5.diff`（分段读完），实现方报告 `docs/superpowers/reports/2026-10-09-dark-mode-evidence/D5/README.md` 与全部截图（7 页暗色基准联系表、深浅缩略图联系表、组件页、页面预览、总览、设计变量页、导出查看器、AI 离线兜底页）。
- 依据：计划 `docs/superpowers/plans/2026-10-09-dark-mode.md` D5 与 Global Constraints、主会话补充说明 `.superpowers/sdd/dark-mode/D5-notes.md` 裁定 1–6。
- 我自己做的核对（都在 scratchpad 里，没有动工作树，跑完已删；没有跑整套测试）：
  1. 把文档站构建到 scratchpad（`vite build`，cacheDir、outDir 都指到 scratchpad，工作树 `git status` 干净），用 Playwright 的 `colorScheme` 模拟系统深浅色，逐项看预览；
  2. 同一份构建上从网络层（`page.on('request')` + Resource Timing）数总览页缩略图请求；
  3. 在 scratchpad 里调 `buildPage` 导出 checkout（645,854 字节，与报告逐字节一致），看删掉的变量名、Tag 的设计变量引用；再做一次「去掉 vars 映射」的变异；
  4. 一个最小页面验证「已移除的预览 iframe 里登记在外壳 `<html>` 上的 MutationObserver 还会不会触发」；
  5. 在构建好的页面预览里列出每页设备框内的纵向滚动容器，核对采样「最后一屏」取的是哪个元素。

## Spec 合规：✅

| 要求 | 结论 | 依据 |
|---|---|---|
| 裁定 1：7 页暗色逐页渲染，页面底 #0C0C0C、蒙层、采样判据写清；7 张整页暗色基准，不动浅色 | ✅ | `packages/page/test/browser/page-dark.test.tsx`、`dark-sampling.ts`；`real-page.tsx` 加 `{ theme }`；7 张 `page-*-dark` 新增；变异反证抓到 10/8/7 个残留点 |
| 裁定 2：组件页、页面预览跟随站点（含跟随系统）；去掉「深色舞台 + 浅色画布」；取值按主题；暗色缩略图同一套生成、按主题只加载一套；缩略图评审 Minor（webp 哈希、局限写明、生成环境、非 macOS 拒绝）；首屏预算不变；总览图片字节进报告 | ✅ | `preview-theme.ts`、`preview.html` 首绘前脚本、`theme.css`、`docs.color.preview-canvas`、`tokenValueText`、`thumbnailOf(name, theme)`、`sources.json` 的 `webpHash`/`environment`、`assertThumbnailPlatform`。我用模拟系统深色核对了「跟随系统」：预览不写 `data-theme`、`--color-bg-page` #0C0C0C、蒙层显示、`isolation: isolate`、画布像素 (31,31,31)；系统配色运行中切换时外壳与预览一起变；外壳选浅色压得住系统深色（像素白）、选深色在系统浅色下也是 (31,31,31) |
| 裁定 3：查看器三态、默认跟随系统、写 `data-theme`；评估只内联用到的变量（能做就做）；7 页 ≤ 2253 KB | ✅ | `Viewer.tsx`、`viewer.css`、`css-variables.ts`；首页 2,284,424 字节（预算 2,306,867，余量 22,443） |
| 裁定 4：AI 提示词不改；离线兜底页暗色渲染一次存证 | ✅ | `ai-offline/` 两页深浅对照 |
| 裁定 5：清单监听用例找真正原因、不加长超时；全量并行跑证明 | ✅（带说明） | 根因与修法见下文「疑虑判定」；全量 7 次里 6 次全过，失败那次在 blocks（与 D5 无关），清单用例在跑到的 6 次里都过——严格说「连续 5 次全量都通过」没有做到（4–7 连续 4 次），但被测用例本身的证据充分，见 Minor 8 |
| 裁定 6：浅色外观与 286 张浅色基准不变；覆盖率 1810/1819、例外 41；治理只经 CLI | ✅ | D5 没有改 `packages/ui`、`biz`、`blocks` 的任何文件；区间内没有修改过的 png，新增 png 只有 7 张页面暗色基准；浅色 95 张 webp 没有改动，新增 95 张暗色 webp；导出 7 页浅色手机框与 D5 之前逐像素相同；`coverage.txt`、`governance-check.txt` |

## Strengths

- 预览主题的规则只有一份（`previewThemeFor`），首绘前脚本逐个外壳状态（含跨源、单独打开）执行后与它比对（`apps/docs/test/theme.test.ts`），写法稳。为什么必须在第一帧之前写（`color-scheme` 不一致时 iframe 会自己先画一块不透明的底），有实测、有真实像素断言，取点从 (2,2) 改到 (20,20) 也有理由。
- 外壳正文样式改成按 `data-docs-preview` 排除预览，D4 疑虑 5（主题根节点文字色规则会命中外壳 `<html>`）有正反两面断言：外壳 `<body>` 仍是 `docs.color.fg`，预览 `<body>` 是组件主要文字色。
- isolation 改成只在暗黑模式下加，是逐像素比对浅色导出时发现的问题（单独去掉这条规则、单独只删变量各做了一次对照），处理思路对。
- 缩略图按主题只放一套地址进 `<img>`，第一次渲染就读 `<html data-theme>`（`useSyncExternalStore`），不会先请求浅色再换。我在生产构建上从网络层核对过：以深色打开、滚到底一共 94 个 webp 请求，全部属于暗色那一套；以浅色打开同样只请求浅色那一套。两套里有 16 个地址相同，是因为这 16 张深浅两张图逐字节相同、Vite 按内容哈希合并成了同一个文件，并没有重复下载。
- 采样判据把「浅色残留」定义成能复核的规则（亮度阈值、按元素找来源、饱和度区分品牌色），三次误报都是改判据、没改阈值，过程写在注释里；变异反证有效。
- 清单监听用例真正找到了原因（FSEvents 事件流比 `getWatched()` 的登记晚 100ms 以上才生效），有可复现的压力脚本和对照组（`useFsEvents: false`、延迟 1 秒、重写），修法只改用例、没有加长超时，两种变异（去掉 `addWatchFile`、连「进监听列表」这一步也去掉）都还会失败。
- 断言改动逐条列出、写明原因，没有放宽；`dark-mode.test.ts` 收窄的比对范围只有 `--docs-color-preview-canvas` 这一行，而且另外断言了它的取值。

## Issues

### Critical

无。

### Important

**I1. 「只内联用到的 CSS 变量」的安全前提写错了，也没有守卫：组件运行时确实会拼变量名**
- `apps/export/scripts/css-variables.ts:8` 写的是「组件与查看器的源码里没有这种写法（D5 时 grep 过）」，报告 `README.md:271`（疑虑 5）也说「目前源码里没有这种写法」。实际上 `packages/ui/src/contract/token-ref.ts:159` 的 `resolveTokenVar(path)` 会在运行时把设计变量路径拼成 `var(--…)`（经 `cssVarFromPathSegments`），`packages/ui/src/tag/Tag.tsx:87-92` 用它给 `tone.bg/text/border` 和 `gradient` 取色。checkout 页面里的 `packages/blocks/src/order-item-corridor/index.tsx:36,118` 就是这样用的（`'color.bg.brand-subtle'`、`'color.text.tertiary'` 等），而且这种字段是页面配置（包括 AI 生成的页面）能直接写的。
- 现在没出问题，只是巧合：每页 JS 都带着整份 `vars` 映射，793 个设计变量的 `var(--x)` 字符串都在里面，所以设计变量一个都不会被删。我在 checkout 产物上核对过：实际删掉的 29 个是 `--adm-*`（26 个）、`--ddmc-dark-blend`、`--lightningcss-light/dark`，Tag 用到的 5 个变量都还在。
- 风险正好落在报告自己建议的下一步（`README.md:128-129`：「让 `vars` 能按属性摇树，或把 `docs.*` 拆出去」）：我在 checkout 产物上去掉 JS 里的 `var(--x)` 字符串再剪一次，会删掉 708 个声明、48,436 字节。这一页 Tag 用到的变量碰巧在 CSS 里也有引用，所以还在；但页面配置给 Tag 写一个别处没引用的颜色路径时，那个声明会被悄悄删掉，没有任何测试会报错。`expectPrunedVariables`（`apps/export/test/export.test.ts`）只检查 CSS 内部有没有新增悬空引用、JS 里字面出现的名字还在不在，看不到「路径 → 变量名」这种运行时拼接。
- 修法（任选其一，都很小）：(a) 剪枝时把 JS 里符合设计变量路径语法的字符串（`TOKEN_PATH_SYNTAX`）按 `cssVarFromPathSegments` 换算出变量名，一起当作根；或 (b) 设计变量（`tokens.css` 声明的名字 / `vars` 里的名字）一律不剪，只剪第三方与工具链的变量（现在实际省下的就是这些，收益不变）。同时改正 `css-variables.ts:8` 与 README 疑虑 5 的说法，再加一条守卫：用一个只在页面配置里出现、别处没有引用的 Tag 颜色路径做单元测试（或者在 checkout 产物上断言 corridor 的 5 个变量仍有声明，再加一条「去掉 `var()` 字符串后仍保留」的变异）。

### Minor

1. `apps/docs/src/pages/components/TokensTable.tsx:1-2` 头注释「深色外壳只覆盖 docs.*，组件用到的变量取值不受影响」已经和事实相反：D1 起外壳 `<html data-theme="dark">` 就会让组件变量取夜间值，D5 这一节的改动正是基于这一点。需要改正。
2. `apps/export/scripts/css-variables.ts:10` 写「每页只删掉 40 个左右……约 1 KB」，实测是 28–29 个、1,249–1,564 字节，和报告对不上。改 I1 时一并改。
3. `packages/page/test/browser/dark-sampling.ts:29` 的 `BRAND_SATURATION = 0.3` 几乎没有余量：第二档浅色 #FFD7B3、#B3E1FF 叠上 16% 蒙层后饱和度是 0.299，只比阈值低 0.001（#FFC1C2 是 0.243，#B3E9C6 是 0.235）。第 16 行的说明只列了最浅一档（≤ 0.26），漏了这一档。品牌色、按钮金色最低 0.43，建议把阈值取在中间（比如 0.35），并把第二档浅底写进说明。
4. isolation 规则在 `apps/export/src/viewer/viewer.css:39-50` 与 `apps/docs/src/styles/theme.css:27-37` 各写一份，而页面暗色基准（`page-dark.test.tsx`）的渲染里没有这条规则。结果是：用户在文档站、导出里看到的暗色（checkout 支付按钮一带差 4,910 个通道值）既没有被页面暗色基准覆盖，也没有导出暗色基准。建议把它挪进 `@ddmc-ds/ui` 的 dark-only 样式（与蒙层的显示开关同一处、同一套选择器），所有宿主共用一份，页面暗色基准顺带守住（需要重录带 DeviceProvider 的暗色基准）；做不到的话至少给导出 checkout 加一张暗色手机框截图。
5. `apps/docs/src/theme/useDocsTheme.ts:7-11` 每个组件实例各建一个 MutationObserver。TokenRow（`TokenRow.tsx:152`）、组件页「设计变量」表每一行（`TokensTable.tsx:13`）都会调用，设计变量页上就是几百个观察者。建议在模块里共用一个观察者，加一个监听者集合。
6. 文档站浏览器用例只在系统浅色下覆盖了「跟随系统」（`preview-theme.test.tsx` 那条注释也写明了）。系统深色时的跟随系统路径（`color-scheme: light dark` 不闪白底、`@media` 里的 isolation、蒙层显示）没有自动化用例。我在 scratchpad 的构建上手动核对过，结果都对。建议通过 Vitest 自定义命令调用 Playwright 的 `page.emulateMedia({ colorScheme: 'dark' })`，补一条用例。
7. 16 张暗色缩略图与浅色逐字节相同：Badge、Button、CartButton、HomeBanner、HomeIndicator、ImageViewer、IngredientBadge、Keyboard、LocationBar、MemberBadge、MindBelt、NoticeBar、Squircle、StatusBar、Swiper、Toast。我抽看过，都说得通（第一个示例本身不随主题变，或者显式写了浅色）。产物里会合并成同一个文件，不会重复下载，但仓库里多存了一份。另外，报告里「暗色一套 2,238,742 字节」是源文件合计；以深色打开总览实际传输 2,216,490 字节，其中 16 张与浅色共用。建议在报告里写一句。
8. 门禁的措辞与 flake：裁定 5 要的是「全量并行跑 5 次都通过」，实际是 7 次里 6 次全过（失败在 blocks 的 `profile-header：default` 浅色基准差 1 个像素，与 D5 无关）。被测的清单用例在跑到的 6 次里都通过，证据够用，但报告应写成「6/7，连续最多 4 次」。`profile-header` 的 1 像素 flake 会威胁 D6「干净检出上跑全套门禁」，建议另开一个任务查根因，做法与这次清单用例一样。
9. 清单监听：修法只在测试里，真实开发服务器上「登记后马上改文件」的窗口仍在（报告疑虑 6）。可以选做：插件在 `configureServer` 时就把清单文件加进监听（或启动时 `server.watcher.add`），让事件流在第一次生成清单之前就已经生效。不阻塞。

## 疑虑判定

1. **设备画布 #1F1F1F 与舞台 #1A1A1A 几乎分不开**：保持现状。截图上深色时能看出一条很淡的边界（对比度约 1.06:1），浅色下画布与舞台同为白色、完全没有边界，这是设计负责人 2026-10-09 已经认可的观感，深色只会更清楚。画布引用 `color.bg.card`，与浅色「画布 = 卡片底白」是一一对应的。如果设计负责人想在深色下看清屏幕范围，**只改画布、不改舞台**：把 `docs.dark.json` 的 `preview-canvas` 改成 `{color.bg.page}`（#0C0C0C，对比约 1.12:1，浅色像素不变，页面预览本来铺的就是 #0C0C0C，卡片在画布上也能看出边界）。舞台 #1A1A1A 要与下面的代码面板连成一块（设计负责人 2026-09-30），不要动。描边已经被否决，不要再提。列进待设计负责人认可清单。
2. **预览依赖同源**：可以接受。`preview.html` 总是由文档站同源提供，跨源嵌入不是支持的场景；读不到外壳时退回跟随系统，有说明、有用例。我顺带核对了生命周期：反复插入、移除 20 个 iframe 后改外壳属性，已移除 iframe 里的观察者一次都没触发（Chromium 在文档销毁时就断开了），不会泄漏。改用 URL 参数会让切换主题时重新加载 iframe、丢掉「已加载的预览跟着变」，用 postMessage 又多一层复杂度，都没必要。
3. **isolation 只在暗黑模式下加，暗色导出没有基准守着**：可以接受，理由成立（加在浅色上会改变按钮抗锯齿，浅色逐像素不变优先）。缺口用 Minor 4 补：挪进 ui 的 dark-only，或给导出加一张暗色基准。
4. **只内联用到的变量只省 1.2–1.6 KB，留还是删**：留，但先修 I1。这套剪枝本身隔离得好，测试也不少；更重要的是它是后续把 `vars` 摇树之后再省约 48 KB 的前提（checkout 实测 708 个声明、48,436 字节），首页只剩 22 KB 余量，以后用得上。反过来，如果不修 I1，这些收益就会变成悄悄的取色错误，那还不如删掉。
5. **分类页「头部配置氛围图时，顶部区域屏蔽暗黑模式」没做**：不在 D5 范围（计划 D5 没有这条，是 D3 记下的设计稿标注 2308:60006）。目前它只出现在 D3、D4、D5 的报告里，治理待确认项和任何清单里都没有。D6 的验收记录「未还原项」必须列出来，等设计负责人决定要不要加参数。不阻塞 D5。
6. **blocks 的 profile-header 1 像素 flake**：与 D5 无关（D5 没有改 blocks，D4 严格比对里它本来就是有像素差的那几张之一）。不阻塞 D5，但应在 D6 跑门禁之前另开任务查清（见 Minor 8）。

另外几项点名要看的：
- **缩略图深浅两套真的按主题懒加载、不会都下载**：是。测试同时看了 DOM（全部卡片的 `src` 都是这一套）和 Resource Timing（按发起时间筛，另一套一个都没有），我又在生产构建上从网络层核对过一遍（见 Strengths）。
- **预览 iframe 跟着实时切换、「跟随系统」生效**：是。外壳切换有浏览器用例；系统配色运行中切换由我手动核对（Minor 6 建议补用例）。
- **外壳不受组件主题根节点文字色规则影响**：是。`:root[data-theme]:not([data-docs-preview]) body` 不在 layer 里、直接作用于 body，优先于 ui 基础层的 `[data-theme]`、`:root body`；用例断言外壳 body 的文字色等于 `docs.color.fg`。
- **导出主题切换的默认值与记忆**：默认跟随系统，系统深浅两种情况都有用例；不记住选择是有意的（单个 HTML 文件，说明写在 `Viewer.tsx` 头注释里），计划也只要求默认跟随系统，没问题。选做：如果需要可分享的链接，可以学 `#state=` 放进 hash（要改 `readStateFromHash` 的写法）。`isolation` 只在暗黑模式下：四种组合都有用例；浅色下没有蒙层，与 D5 之前完全一样，不会坏任何东西。
- **清单监听用例的根因解释**：成立。FSEvents 的事件流在 fsevents 自己的线程上异步启动，启动之前的改动不会补发；chokidar 对同一文件的 change 有 50ms 节流，用例每轮间隔 100ms 大于它；压力数据、对照组、两种变异都对得上。修法相当于「事件流生效之后又写了一次」，没有削弱「插件必须登记监听」这条被测行为。
- **页面采样判据是否太松**：不算松。变异时一块楼层写成浅色能抓到 7–10 个点；放过的只有图片（有意为之：内容图片夜间不压暗，保持原样的切图在治理里）和高饱和底色。已知缺口（格距约 78×105px，小于格距的浅色小块会漏；图片整体豁免，所以漏了 60% 压暗层也发现不了，这部分由 D3 用例守着）在报告疑虑 1 里写了。阈值余量的问题见 Minor 3。「最后一屏」取的滚动容器我核对过：每页取到的都是正确的内容区；分类页是右侧商品列表，只能滚 112px，所以首末屏计数相同是正常的。

## 交给 D6 / 待设计负责人（补充）

- 预览画布深色取卡片底还是页面底（疑虑判定 1）；分类页氛围图屏蔽暗黑（疑虑判定 5）列进未还原项。
- AI 离线兜底页的浅灰占位图在深色下是大块亮块（`ai-offline/offline-fruit-light-dark.png`）。按「内容图片不压暗」的规则这是符合预期的，但它们是兜底时生成的占位图、不是真实内容，可以在指南或待确认清单里提一句。

## Assessment

- Spec 合规：✅
- 质量：**Needs fixes**——只需要修 I1（改正剪枝的安全前提，加上「设计变量路径 → 变量名」的根或者不剪设计变量，再补一条守卫）；Minor 1–2 可以同一个提交顺手改掉。其余 Minor 不阻塞 D5，可以带到 D6。
