# 接手 T2 截图基准重建记录（D-7：参考机型 375×812 → 390×844）

这次改动是有意的：设计负责人 2026-09-30 决定 D-7，参考机型由 375×812 改为 390×844（主会话转达），所有浏览器测试的视口改取 `layout.screen`，ui/biz/blocks 的截图基准按新机型全部重建。

- 对比基准：T2 提交之前的 HEAD `08d8d7d`（旧图用 `git show HEAD:<路径>` 取）。
- 重建方式（计划 P5、Step 6）：
  1. 先不带 `-u` 把三个包的浏览器测试各跑一遍（`baselines-run/1-ui-browser-before-u.log`、`2-biz-…`、`3-blocks-…`）。失败只有 `toMatchScreenshot`，其它用例（热区探针、交互、布局断言）全过：ui 175 条、biz 34 条、blocks 63 条，正好等于三个包的基准张数。报错一律是「Expected image dimensions to be 375×H px, but received 390×H' px」。
  2. 逐包 `vitest run --project browser -u`（`4-ui-browser-update.log`、`5-biz-…`、`6-blocks-…`），三个包全过。
  3. 按 Step 6.4 查看基准时发现 QualityTraceability 卡片不随屏宽变宽（见下文「发现与处理」第 1 条），修了实现。修完后不带 `-u` 重跑 blocks（`7-blocks-browser-after-qt-fix.log`），只有 `quality-traceability：default` 这一张不一致。然后只对这一张 `-t "quality-traceability：default" -u`（`8-…`；补 `text-left` 后又做了一次，`9-…`）。
  4. 失败截图 `*-1.png` 已全部删除，这些文件只来自 RED 运行：device-size 2 张、blocks 骨架 2 张、docs 总览 1 张、blocks 卡片宽度 1 张。截图不一致时，Vitest 把实际图写进被 git 忽略的 `.vitest-attachments/`，不在 `__screenshots__` 下留 `-1.png`。
- 张数（`git ls-files '<包>/*-chromium-darwin.png' | wc -l`）：ui 175 → 175、biz 34 → 34、blocks 63 → 63，没有新增，也没有删除。

## 三类数量（`classify.txt`，脚本 `scripts/classify-baselines.mjs`）

| 类别 | ui | biz | blocks | 合计 |
|---|---|---|---|---|
| identical（逐字节相同） | 0 | 0 | 0 | 0 |
| resized（宽或高变了） | 175 | 34 | 63 | 272 |
| repainted（尺寸不变、像素变了） | 0 | 0 | 0 | 0 |

每张图至少宽度 375→390。另有两类图高度也变了：
- 23 张整屏图 375×812→390×844：blocks 骨架 11 张，ui 浮层 12 张（dialog 6、image-viewer 2、menu 1、sheet 2、toast 1）。
- 6 张按宽度等比缩放的图：home-banner、product-gallery ×2、product-waterfall、review-area、rich-text-detail。

## 按性质分开（「只是截图容器变宽」与真实变化分开写）

`scripts/t02-right-margin.mjs` 逐张比较新旧图的「右侧留白」，也就是从最右一列往左数、与最右一列完全相同的列数，结果在 `right-margin.txt`：
- stretched（留白不变）：内容跟着变宽；
- centered（留白多 7～8）：内容居中，自身宽度不变；
- fixed（留白正好多 15）：内容靠左，自身宽度不变；
- other：留白多 2～4 或其它变化。

逐张说明表由 `scripts/t02-baselines-table.mjs` 在这个结果上加特例生成（见文末）。按性质的张数：

| 包 | 性质 | 张数 |
|---|---|---|
| biz | 仅容器变宽 | 23 |
| biz | 示例内容变化 | 7 |
| biz | 随机型的布局变化 | 4 |
| blocks | 仅容器变宽 | 1 |
| blocks | 实现修复 | 1 |
| blocks | 已知遗留 | 4 |
| blocks | 随机型的布局变化 | 57 |
| ui | 仅容器变宽 | 116 |
| ui | 示例内容变化 | 4 |
| ui | 随机型的布局变化 | 55 |

各性质的含义：
- **仅容器变宽**：组件自身渲染不变，只是截图容器（等于视口宽度）由 375 变 390，多出来的是空白。包括按内容收缩的控件（按钮、标签、徽标、价格等），示例容器写死的宽度，以及居中的固定尺寸内容（dialog 卡片 320 宽、toast、HomeIndicator 横条等）。
- **随机型的布局变化**：组件按设计跟着设备宽高变化。包括整宽组件变宽，等分/两端对齐的一排元素重新分布（状态栏、TabBar、分段筛选、选项卡、服务宫格的间距多 2～4），按宽度等比缩放的图片，以及整屏 390×844 的骨架与半屏面板。这是 D-7 本身要的变化。
- **示例内容变化**：示例代码本身改了。5 个 biz 示例（7 张）的容器宽由写死的 375 改为 `vars.layout.screen.width`；swiper（2 张）与 image-viewer（2 张）示例的占位图改按 `layout.screen` 生成。
- **实现修复**：QualityTraceability 1 张，见下。
- **已知遗留**：订单楼层 4 张，见下。

## 看过的图（Read 打开「旧图 | 新图」并排的拼图，拼图脚本 `scripts/t02-side-by-side.mjs`，拼图放会话 scratchpad，不入库）

共 52 张，每个包都有；全部整屏图（blocks 骨架 11 张、ui 浮层 12 张）都看过；筛查里标出的不随屏宽变化的 blocks 图也都看过：
- blocks（24）：`template-primary-{home,category,cart,mine}`、`template-secondary-{default,immersive,none,standard}`、`template-sheet-{auto,default,max85}`、`order-item-default`、`order-item-corridor-default`、`quality-traceability-default`（修复前、修复后、加 text-left 后共看三次）、`soul-recipe-default`、`home-banner-default`、`product-gallery-default`、`product-waterfall-default`、`review-area-default`、`rich-text-detail-default`、`profile-service-grid-default`、`home-header-default`、`category-view-default`、`checkout-address-delivery-default`
- ui（21）：`dialog-{confirm,feedback,input,multi-actions,scrollable,stacked}`、`image-viewer-{multi,single}`、`menu-default`、`sheet-{auto,max85}`、`toast-basic`、`swiper-{default,single}`、`status-bar-light`、`cell-default`、`tabs-four-column`、`button-primary-xlarge-fullwidth`、`segmented-filter-default`、`nav-bar-no-left-action`、`location-bar-default`
- biz（7）：`dingdong-features-default`、`search-bar-default`、`today-frenzy-default`、`icon-grid-default`、`product-info-list-default`、`coupon-card-regular-use`、`product-card-single-col`

其余 220 张没有逐张打开，靠右侧留白筛查逐张归类。看过的图里没有发现截断、错位或别的异常：
- 骨架：根节点整屏，状态栏与 TabBar/底栏整宽，HomeIndicator 贴新底边；二级页正方形主图 390×390，卡片仍留 9px 页边距；sheet 贴底，max85 的面板顶边由约 122 变为约 127，也就是 844 的 15%。
- 浮层：dialog 卡片保持 320 宽居中；menu 仍贴右上；image-viewer 整屏，「关闭」贴新底边。

## 发现与处理

1. **QualityTraceability 卡片不随屏宽变宽（已修）。**
   - ddds 的品控溯源是块级 `<div>`：`~/App/ddds/src/blocks/品控溯源/index.tsx:62` 写 `margin: '9px 9px 0'`，整宽减左右页边距。
   - 本仓库把页边距写在 `OptionalPressable` 上。它绑定了 `press` 时渲染成原生 `<button>`，于是收缩到内容宽度（375 下约 262 宽，五个步骤文字挤在一起），`<button>` 默认的居中又把标题从盾牌旁边推到中间。商品详情页 `content/pages/product-detail/page.json` 绑定了 `press`，真实页面同样有这个问题。
   - 修法同 PromoBar/ServiceBar 的 fix round 1 #1（裁决 P3-R15）：外层纯布局 `<div>` 管页边距，`OptionalPressable` 加 `w-full`，并加 `text-left`。ddds 同文件第 60 行的根节点是 `<div role="button">`，默认左对齐，第 67 行的标题 `<span>` 因此紧跟盾牌靠左。
   - 测试：先在 `packages/blocks/test/browser/blocks.test.tsx` 的卡片宽度用例组里加 QualityTraceability 一条。RED 时实测宽 91.2px，期望 372px（`tdd/3-red-quality-traceability-width.log`）；修完后 GREEN（`tdd/4-green-…`）。
   - 新基准：卡片整宽，时间轴铺开，标题靠左。
2. **订单楼层卡片写死 372 宽（留给 T11）。** `order-item-{default,long-list}` 与 `order-item-corridor-{default,more-items}` 用 `order-item.card-width` / `order-item-corridor.card-width` = 372px（Figma designedWidth），不随屏宽变化。这是复验收重要-2，计划指定由 T11 按 Figma 节点改为 9px 页边距自适应（计划 T11 的「覆盖」与「清理旧变量」两段，以及问题覆盖对照「重要-2 372px 与 9px 页边距 → T11」）。T2 不抢做，也不改这 4 张图的实现。390 下卡片正好等于 Figma 帧里的 372 宽，右侧比 375 下多空 15。
3. **示例容器写死的组件宽度。**
   - 这些示例容器写死了宽度：coupon-card 4 个、mind-belt 1 个、product-card 的 single-col 与 swimlane 用 357（= 375 − 2×9），product-card 的 default/double-col/out-of-stock/new-user 用 182，three-col 用 115，button 的 primary-xlarge-fullwidth 用 320。
   - 它们是「组件放在某个容器里」的示例宽度，不是设备宽度，计划 T2 只要求把示例里等于设备宽度的 375 改成 `layout.screen.width`，所以 T2 首轮没改，390 下它们右侧多空 15。
   - 〔修复轮 1 更正（评审 M-7）〕357 那 7 个已改为 `calc(layout.screen.width − 2 × space.page.gutter)`，390 下是 372，即页面里卡片的真实宽度，见文末「修复轮 1」。182、115、320 不是由 375 推出来的，不改。
4. **按设计就是固定宽度的内容。** 灵魂菜谱卡 306 宽（`soul-recipe.card-width`，ddds 灵魂菜谱 index.tsx:45，横滑卡片）；叮咚特色磁贴条（74 宽磁贴、间距 6、横向滚动，ddds 叮咚特色.tsx:49-58）。两者都与 ddds 一致，不改。
5. **Faq 与 SoulRecipe 的文字居中（修复轮 1 已修）。**
   - 〔修复轮 1 更正（评审 I-1）〕这里原来写「FAQ 有同样的隐患，但当前没有表现出来」，这是**不实的**。
   - 右侧留白筛查只量宽度，看不出对齐。Faq 的卡片确实是整宽：回答文字很长，max-content 大于可用宽度，筛查结果是 stretched。但它的回答文字继承了 `<button>` 默认的 `text-align: center`，在 `08d8d7d` 和 `3b76a1d` 的基准里，折行后的末行「天。」都居中。SoulRecipe 的菜谱名同样居中。
   - ddds 两张卡都是块级 `<div role="button">`，文字靠左：`常见问题/index.tsx:25`、`:41`，`灵魂菜谱/index.tsx:44`、`:79`。商品详情页绑定了这两个事件，真实页面也是这样。
   - Faq 也把页边距写在 `OptionalPressable` 上，内容一短就会收缩：RED 实测 110.8px，期望 372px。
   - 修复轮 1 已按 QualityTraceability 的做法修好，见文末「修复轮 1」。

## 逐张说明（272 张，`scripts/t02-baselines-table.mjs` 生成）

其中 9 行末尾的〔修复轮 1 又更新了这张……〕是修复轮 1 手工加的注，表的其余部分仍是 T2 首轮（`3b76a1d`）相对 `08d8d7d` 的生成结果。

| # | 基准 | 分类 | 旧 → 新 | 性质 | 原因 |
|---|---|---|---|---|---|
| 1 | `biz/add-to-cart-bar-default` | resized | 375x55 → 390x55 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 2 | `biz/add-to-cart-bar-empty-cart` | resized | 375x55 → 390x55 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 3 | `biz/add-to-cart-bar-favorited` | resized | 375x55 → 390x55 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 4 | `biz/add-to-cart-bar-out-of-stock` | resized | 375x55 → 390x55 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 5 | `biz/coupon-card-member-expanded` | resized | 375x101 → 390x101 | 仅容器变宽 | 示例容器写死 357 宽（375 − 2×9 页边距），组件不变，右侧空白多 15〔修复轮 1 又更新了这张：示例容器改为 layout.screen.width − 2×page.gutter（372），见文末〕 |
| 6 | `biz/coupon-card-member-use` | resized | 375x102 → 390x102 | 仅容器变宽 | 示例容器写死 357 宽（375 − 2×9 页边距），组件不变，右侧空白多 15〔修复轮 1 又更新了这张：示例容器改为 layout.screen.width − 2×page.gutter（372），见文末〕 |
| 7 | `biz/coupon-card-regular-claim` | resized | 375x101 → 390x101 | 仅容器变宽 | 示例容器写死 357 宽（375 − 2×9 页边距），组件不变，右侧空白多 15〔修复轮 1 又更新了这张：示例容器改为 layout.screen.width − 2×page.gutter（372），见文末〕 |
| 8 | `biz/coupon-card-regular-use` | resized | 375x111 → 390x111 | 仅容器变宽 | 示例容器写死 357 宽（375 − 2×9 页边距），组件不变，右侧空白多 15〔修复轮 1 又更新了这张：示例容器改为 layout.screen.width − 2×page.gutter（372），见文末〕 |
| 9 | `biz/dingdong-features-default` | resized | 375x142 → 390x142 | 示例内容变化 | 示例容器宽由写死的 375 改取 layout.screen.width（390）；磁贴是 ddds 的横滑条（74 宽磁贴、间距 6，ddds 叮咚特色.tsx:49-58），内容本身不变宽，右侧空白多 15 |
| 10 | `biz/divider-title-default` | resized | 375x36 → 390x36 | 仅容器变宽 | 居中内容，自身尺寸不变，两侧留白各多 7～8（右留白 133→141） |
| 11 | `biz/divider-title-recommend` | resized | 375x36 → 390x36 | 仅容器变宽 | 居中内容，自身尺寸不变，两侧留白各多 7～8（右留白 133→141） |
| 12 | `biz/icon-grid-default` | resized | 375x189 → 390x189 | 示例内容变化 | 示例容器宽由写死的 375 改取 layout.screen.width（390），内容随之变宽 |
| 13 | `biz/icon-grid-with-indicator` | resized | 375x207 → 390x207 | 示例内容变化 | 示例容器宽由写死的 375 改取 layout.screen.width（390），内容随之变宽 |
| 14 | `biz/ingredient-badge-clean` | resized | 375x18 → 390x18 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 15 | `biz/ingredient-badge-default` | resized | 375x18 → 390x18 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 16 | `biz/member-badge-default` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 17 | `biz/member-badge-one-year` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 18 | `biz/member-badge-three-years` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 19 | `biz/mind-belt-default` | resized | 375x52 → 390x52 | 仅容器变宽 | 示例容器写死 357 宽（375 − 2×9 页边距），组件不变，右侧空白多 15〔修复轮 1 又更新了这张：示例容器改为 layout.screen.width − 2×page.gutter（372），见文末〕 |
| 20 | `biz/module-title-today-frenzy` | resized | 375x22 → 390x22 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 21 | `biz/price-default` | resized | 375x36 → 390x36 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 22 | `biz/price-integer` | resized | 375x36 → 390x36 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 23 | `biz/price-with-extra` | resized | 375x36 → 390x36 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 24 | `biz/product-card-default` | resized | 375x285 → 390x285 | 仅容器变宽 | 示例容器写死 182 宽（双列卡片宽），组件不变，右侧空白多 15 |
| 25 | `biz/product-card-double-col` | resized | 375x309 → 390x309 | 仅容器变宽 | 示例容器写死 182 宽（双列卡片宽），组件不变，右侧空白多 15 |
| 26 | `biz/product-card-new-user` | resized | 375x176 → 390x176 | 仅容器变宽 | 示例容器写死 182 宽（双列卡片宽），组件不变，右侧空白多 15 |
| 27 | `biz/product-card-out-of-stock` | resized | 375x245 → 390x245 | 仅容器变宽 | 示例容器写死 182 宽（双列卡片宽），组件不变，右侧空白多 15 |
| 28 | `biz/product-card-single-col` | resized | 375x189 → 390x189 | 仅容器变宽 | 示例容器写死 357 宽（375 − 2×9 页边距），组件不变，右侧空白多 15〔修复轮 1 又更新了这张：示例容器改为 layout.screen.width − 2×page.gutter（372），见文末〕 |
| 29 | `biz/product-card-swimlane` | resized | 375x195 → 390x195 | 仅容器变宽 | 示例容器写死 357 宽（375 − 2×9 页边距），组件不变，右侧空白多 15〔修复轮 1 又更新了这张：示例容器改为 layout.screen.width − 2×page.gutter（372），见文末〕 |
| 30 | `biz/product-card-three-col` | resized | 375x209 → 390x209 | 仅容器变宽 | 示例容器写死 115 宽（三列卡片宽），组件不变，右侧空白多 15 |
| 31 | `biz/product-info-list-default` | resized | 375x250 → 390x250 | 示例内容变化 | 示例容器宽由写死的 375 改取 layout.screen.width（390），内容随之变宽 |
| 32 | `biz/search-bar-default` | resized | 375x48 → 390x48 | 示例内容变化 | 示例容器宽由写死的 375 改取 layout.screen.width（390），内容随之变宽 |
| 33 | `biz/search-bar-without-ai` | resized | 375x48 → 390x48 | 示例内容变化 | 示例容器宽由写死的 375 改取 layout.screen.width（390），内容随之变宽 |
| 34 | `biz/today-frenzy-default` | resized | 375x174 → 390x174 | 示例内容变化 | 示例容器宽由写死的 375 改取 layout.screen.width（390），内容随之变宽 |
| 35 | `blocks/bottom-action-bar-default` | resized | 375x55 → 390x55 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 36 | `blocks/bottom-action-bar-out-of-stock` | resized | 375x55 → 390x55 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 37 | `blocks/cart-header-default` | resized | 375x70 → 390x70 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 38 | `blocks/cart-header-free` | resized | 375x70 → 390x70 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 39 | `blocks/cart-item-group-default` | resized | 375x227 → 390x227 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 40 | `blocks/cart-item-group-with-expired` | resized | 375x249 → 390x249 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 41 | `blocks/cart-settle-bar-default` | resized | 375x63 → 390x63 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 42 | `blocks/cart-settle-bar-empty` | resized | 375x49 → 390x49 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 43 | `blocks/category-header-default` | resized | 375x168 → 390x168 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 44 | `blocks/category-view-default` | resized | 375x321 → 390x321 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 45 | `blocks/checkout-address-delivery-default` | resized | 375x111 → 390x111 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 46 | `blocks/checkout-address-delivery-empty-address` | resized | 375x81 → 390x81 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 47 | `blocks/checkout-pay-bar-default` | resized | 375x63 → 390x63 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 48 | `blocks/checkout-pay-bar-disabled` | resized | 375x63 → 390x63 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 49 | `blocks/coupon-list-available` | resized | 375x142 → 390x142 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 50 | `blocks/coupon-list-member` | resized | 375x133 → 390x133 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 51 | `blocks/faq-default` | resized | 375x169 → 390x169 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变〔修复轮 1 又更新了这张：回答文字改为靠左（Faq 卡片 text-left，页边距挪到外层 div），见文末〕 |
| 52 | `blocks/home-banner-default` | resized | 375x108 → 390x112 | 随机型的布局变化 | 横幅按宽高比缩放（宽 357→372，高 108→112） |
| 53 | `blocks/home-features-default` | resized | 375x118 → 390x118 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 54 | `blocks/home-header-default` | resized | 375x133 → 390x133 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 55 | `blocks/home-icon-grid-default` | resized | 375x82 → 390x82 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 56 | `blocks/home-today-frenzy-default` | resized | 375x150 → 390x150 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 57 | `blocks/ingredient-nutrition-default` | resized | 375x322 → 390x322 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 58 | `blocks/order-action-bar-in-transit` | resized | 375x115 → 390x115 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 59 | `blocks/order-action-bar-pending-pay` | resized | 375x93 → 390x93 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 60 | `blocks/order-action-bar-pending-sort` | resized | 375x115 → 390x115 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 61 | `blocks/order-item-corridor-default` | resized | 375x106 → 390x106 | 已知遗留 | 卡片宽度写死 372（order-item.card-width / order-item-corridor.card-width），不随屏宽变化：容器 375→390 后右侧空白多 15；复验收重要-2，由 T11 按 Figma 节点改为 9px 页边距自适应 |
| 62 | `blocks/order-item-corridor-more-items` | resized | 375x106 → 390x106 | 已知遗留 | 卡片宽度写死 372（order-item.card-width / order-item-corridor.card-width），不随屏宽变化：容器 375→390 后右侧空白多 15；复验收重要-2，由 T11 按 Figma 节点改为 9px 页边距自适应 |
| 63 | `blocks/order-item-default` | resized | 375x310 → 390x310 | 已知遗留 | 卡片宽度写死 372（order-item.card-width / order-item-corridor.card-width），不随屏宽变化：容器 375→390 后右侧空白多 15；复验收重要-2，由 T11 按 Figma 节点改为 9px 页边距自适应 |
| 64 | `blocks/order-item-long-list` | resized | 375x902 → 390x902 | 已知遗留 | 卡片宽度写死 372（order-item.card-width / order-item-corridor.card-width），不随屏宽变化：容器 375→390 后右侧空白多 15；复验收重要-2，由 T11 按 Figma 节点改为 9px 页边距自适应 |
| 65 | `blocks/order-timeline-completed` | resized | 375x125 → 390x125 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 66 | `blocks/order-timeline-delivering` | resized | 375x165 → 390x165 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 67 | `blocks/price-estimate-default` | resized | 375x133 → 390x133 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 68 | `blocks/price-estimate-multi` | resized | 375x133 → 390x133 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 69 | `blocks/product-gallery-default` | resized | 375x375 → 390x390 | 随机型的布局变化 | 正方形主图随宽度变为 390×390 |
| 70 | `blocks/product-gallery-minimal` | resized | 375x375 → 390x390 | 随机型的布局变化 | 正方形主图随宽度变为 390×390 |
| 71 | `blocks/product-summary-default` | resized | 375x351 → 390x351 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 72 | `blocks/product-summary-minimal` | resized | 375x131 → 390x131 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 73 | `blocks/product-waterfall-default` | resized | 375x306 → 390x314 | 随机型的布局变化 | 两列商品卡的图片按列宽等比变高（306→314） |
| 74 | `blocks/profile-header-black-gold` | resized | 375x121 → 390x121 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 75 | `blocks/profile-header-default` | resized | 375x121 → 390x121 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 76 | `blocks/profile-header-regular` | resized | 375x121 → 390x121 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 77 | `blocks/profile-order-belt-default` | resized | 375x92 → 390x92 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 78 | `blocks/profile-order-belt-empty-badge` | resized | 375x92 → 390x92 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 79 | `blocks/profile-service-grid-default` | resized | 375x168 → 390x168 | 随机型的布局变化 | 一排等分/两端对齐的元素随宽度重新分布，间距略增（右留白 33→35） |
| 80 | `blocks/promo-activities-default` | resized | 375x159 → 390x159 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 81 | `blocks/promo-bar-default` | resized | 375x126 → 390x126 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 82 | `blocks/quality-traceability-default` | resized | 375x82 → 390x82 | 实现修复 | 卡片原来收缩到内容宽度（375 下约 262 宽、步骤文字挤在一起、标题居中），接手 T2 按 ddds（品控溯源/index.tsx:62、:67）改为整宽减 9px 页边距、标题靠左；另外容器 375→390 |
| 83 | `blocks/review-area-default` | resized | 375x340 → 390x344 | 随机型的布局变化 | 晒图按宽度等比变大（340→344） |
| 84 | `blocks/rich-text-detail-default` | resized | 375x814 → 390x838 | 随机型的布局变化 | 图文详情长图按宽度等比变高（814→838） |
| 85 | `blocks/service-bar-default` | resized | 375x126 → 390x126 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 86 | `blocks/soul-recipe-default` | resized | 375x390 → 390x390 | 仅容器变宽 | 菜谱卡宽 306（soul-recipe.card-width = ddds 灵魂菜谱 index.tsx:45，横滑卡片），右侧空白多 15〔修复轮 1 又更新了这张：菜谱名改为靠左（菜谱卡 text-left），见文末〕 |
| 87 | `blocks/template-primary-cart` | resized | 375x812 → 390x844 | 随机型的布局变化 | 整屏：骨架根节点按 layout.screen 375×812→390×844，状态栏、TabBar/底栏整宽，HomeIndicator 贴新底边，内容区多出 32 高 |
| 88 | `blocks/template-primary-category` | resized | 375x812 → 390x844 | 随机型的布局变化 | 整屏：骨架根节点按 layout.screen 375×812→390×844，状态栏、TabBar/底栏整宽，HomeIndicator 贴新底边，内容区多出 32 高 |
| 89 | `blocks/template-primary-home` | resized | 375x812 → 390x844 | 随机型的布局变化 | 整屏：骨架根节点按 layout.screen 375×812→390×844，状态栏、TabBar/底栏整宽，HomeIndicator 贴新底边，内容区多出 32 高 |
| 90 | `blocks/template-primary-mine` | resized | 375x812 → 390x844 | 随机型的布局变化 | 整屏：骨架根节点按 layout.screen 375×812→390×844，状态栏、TabBar/底栏整宽，HomeIndicator 贴新底边，内容区多出 32 高 |
| 91 | `blocks/template-secondary-default` | resized | 375x812 → 390x844 | 随机型的布局变化 | 整屏：骨架根节点按 layout.screen 375×812→390×844，状态栏、TabBar/底栏整宽，HomeIndicator 贴新底边，内容区多出 32 高 |
| 92 | `blocks/template-secondary-immersive` | resized | 375x812 → 390x844 | 随机型的布局变化 | 整屏：骨架根节点按 layout.screen 375×812→390×844，状态栏、TabBar/底栏整宽，HomeIndicator 贴新底边，内容区多出 32 高 |
| 93 | `blocks/template-secondary-none` | resized | 375x812 → 390x844 | 随机型的布局变化 | 整屏：骨架根节点按 layout.screen 375×812→390×844，状态栏、TabBar/底栏整宽，HomeIndicator 贴新底边，内容区多出 32 高 |
| 94 | `blocks/template-secondary-standard` | resized | 375x812 → 390x844 | 随机型的布局变化 | 整屏：骨架根节点按 layout.screen 375×812→390×844，状态栏、TabBar/底栏整宽，HomeIndicator 贴新底边，内容区多出 32 高 |
| 95 | `blocks/template-sheet-auto` | resized | 375x812 → 390x844 | 随机型的布局变化 | 整屏：半屏骨架的设备容器 375×812→390×844，面板贴新底边（max85 按 844 换算） |
| 96 | `blocks/template-sheet-default` | resized | 375x812 → 390x844 | 随机型的布局变化 | 整屏：半屏骨架的设备容器 375×812→390×844，面板贴新底边（max85 按 844 换算） |
| 97 | `blocks/template-sheet-max85` | resized | 375x812 → 390x844 | 随机型的布局变化 | 整屏：半屏骨架的设备容器 375×812→390×844，面板贴新底边（max85 按 844 换算） |
| 98 | `ui/badge-bordered` | resized | 375x34 → 390x34 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 99 | `ui/badge-count-large` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 100 | `ui/badge-count-overflow` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 101 | `ui/badge-count-small` | resized | 375x12 → 390x12 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 102 | `ui/badge-dot-large` | resized | 375x8 → 390x8 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 103 | `ui/badge-dot-small` | resized | 375x6 → 390x6 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 104 | `ui/badge-text-large` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 105 | `ui/badge-text-small` | resized | 375x14 → 390x14 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 106 | `ui/button-default` | resized | 375x30 → 390x30 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 107 | `ui/button-disabled` | resized | 375x42 → 390x42 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 108 | `ui/button-icon-only` | resized | 375x30 → 390x30 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 109 | `ui/button-primary-large` | resized | 375x30 → 390x30 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 110 | `ui/button-primary-medium` | resized | 375x24 → 390x24 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 111 | `ui/button-primary-small` | resized | 375x20 → 390x20 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 112 | `ui/button-primary-xlarge` | resized | 375x42 → 390x42 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 113 | `ui/button-primary-xlarge-fullwidth` | resized | 375x42 → 390x42 | 仅容器变宽 | 示例容器写死 320 宽（通栏按钮示例容器），组件不变，右侧空白多 15 |
| 114 | `ui/button-secondary-large` | resized | 375x30 → 390x30 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 115 | `ui/button-secondary-medium` | resized | 375x24 → 390x24 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 116 | `ui/button-with-icons` | resized | 375x24 → 390x24 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 117 | `ui/cart-button-badge-overflow` | resized | 375x26 → 390x26 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 118 | `ui/cart-button-default` | resized | 375x26 → 390x26 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 119 | `ui/cart-button-default-medium` | resized | 375x22 → 390x22 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 120 | `ui/cart-button-default-small` | resized | 375x18 → 390x18 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 121 | `ui/cart-button-disabled` | resized | 375x26 → 390x26 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 122 | `ui/cart-button-out-of-stock` | resized | 375x26 → 390x26 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 123 | `ui/cart-button-with-badge` | resized | 375x26 → 390x26 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 124 | `ui/cell-avatar` | resized | 375x49 → 390x49 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 125 | `ui/cell-button` | resized | 375x61 → 390x61 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 126 | `ui/cell-default` | resized | 375x102 → 390x102 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 127 | `ui/cell-select-button` | resized | 375x98 → 390x98 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 128 | `ui/cell-switch` | resized | 375x61 → 390x61 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 129 | `ui/cell-with-trailing-info` | resized | 375x82 → 390x82 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 130 | `ui/dialog-confirm` | resized | 375x812 → 390x844 | 仅容器变宽 | 整屏：设备容器 375×812→390×844；弹窗卡片宽 320（dialog.width）不变，仍在新容器里居中 |
| 131 | `ui/dialog-feedback` | resized | 375x812 → 390x844 | 仅容器变宽 | 整屏：设备容器 375×812→390×844；弹窗卡片宽 320（dialog.width）不变，仍在新容器里居中 |
| 132 | `ui/dialog-input` | resized | 375x812 → 390x844 | 仅容器变宽 | 整屏：设备容器 375×812→390×844；弹窗卡片宽 320（dialog.width）不变，仍在新容器里居中 |
| 133 | `ui/dialog-multi-actions` | resized | 375x812 → 390x844 | 仅容器变宽 | 整屏：设备容器 375×812→390×844；弹窗卡片宽 320（dialog.width）不变，仍在新容器里居中 |
| 134 | `ui/dialog-scrollable` | resized | 375x812 → 390x844 | 仅容器变宽 | 整屏：设备容器 375×812→390×844；弹窗卡片宽 320（dialog.width）不变，仍在新容器里居中 |
| 135 | `ui/dialog-stacked` | resized | 375x812 → 390x844 | 仅容器变宽 | 整屏：设备容器 375×812→390×844；弹窗卡片宽 320（dialog.width）不变，仍在新容器里居中 |
| 136 | `ui/frenzy-price-tag-long` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 137 | `ui/frenzy-price-tag-medium` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 138 | `ui/frenzy-price-tag-overview` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 139 | `ui/frenzy-price-tag-short` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 140 | `ui/home-indicator-dark` | resized | 375x34 → 390x34 | 仅容器变宽 | 居中内容，自身尺寸不变，两侧留白各多 7～8（右留白 119→127） |
| 141 | `ui/home-indicator-dark-on-dark-bg` | resized | 375x34 → 390x34 | 仅容器变宽 | 居中内容，自身尺寸不变，两侧留白各多 7～8（右留白 119→127） |
| 142 | `ui/home-indicator-light` | resized | 375x34 → 390x34 | 仅容器变宽 | 居中内容，自身尺寸不变，两侧留白各多 7～8（右留白 119→127） |
| 143 | `ui/home-indicator-light-on-light-bg` | resized | 375x34 → 390x34 | 仅容器变宽 | 居中内容，自身尺寸不变，两侧留白各多 7～8（右留白 119→127） |
| 144 | `ui/icon-basic` | resized | 375x24 → 390x24 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 145 | `ui/icon-colors` | resized | 375x24 → 390x24 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 146 | `ui/icon-sizes` | resized | 375x32 → 390x32 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 147 | `ui/icon-unknown-fallback` | resized | 375x24 → 390x24 | 仅容器变宽 | 未知图标的回退占位是空白（整张图只有背景），宽 375→390 |
| 148 | `ui/image-viewer-multi` | resized | 375x812 → 390x844 | 示例内容变化 | 整屏：设备容器 375×812→390×844；占位图改为按 layout.screen 生成的 390×844，文字居中，「关闭」贴新底边 |
| 149 | `ui/image-viewer-single` | resized | 375x812 → 390x844 | 示例内容变化 | 整屏：设备容器 375×812→390×844；占位图改为按 layout.screen 生成的 390×844，文字居中，「关闭」贴新底边 |
| 150 | `ui/infinite-scroll-loading` | resized | 375x50 → 390x50 | 仅容器变宽 | 居中内容，自身尺寸不变，两侧留白各多 7～8（右留白 164→172） |
| 151 | `ui/infinite-scroll-no-more` | resized | 375x50 → 390x50 | 仅容器变宽 | 居中内容，自身尺寸不变，两侧留白各多 7～8（右留白 159→166） |
| 152 | `ui/input-controlled` | resized | 375x34 → 390x34 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 153 | `ui/input-disabled` | resized | 375x34 → 390x34 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 154 | `ui/input-search` | resized | 375x50 → 390x50 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 155 | `ui/input-text` | resized | 375x34 → 390x34 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 156 | `ui/input-with-value` | resized | 375x34 → 390x34 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 157 | `ui/keyboard-lower` | resized | 375x291 → 390x291 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 158 | `ui/keyboard-symbol` | resized | 375x291 → 390x291 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 159 | `ui/keyboard-upper` | resized | 375x291 → 390x291 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 160 | `ui/location-bar-default` | resized | 375x42 → 390x42 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 161 | `ui/location-bar-interactive` | resized | 375x42 → 390x42 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 162 | `ui/location-bar-long-address` | resized | 375x42 → 390x42 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 163 | `ui/menu-default` | resized | 375x812 → 390x844 | 仅容器变宽 | 整屏：设备容器 375×812→390×844，菜单尺寸不变、仍贴右上角 |
| 164 | `ui/nav-bar-close-with-right-text` | resized | 375x42 → 390x42 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 165 | `ui/nav-bar-immersive` | resized | 375x60 → 390x60 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 166 | `ui/nav-bar-no-left-action` | resized | 375x18 → 390x18 | 仅容器变宽 | 居中内容，自身尺寸不变，两侧留白各多 7～8（右留白 156→163） |
| 167 | `ui/nav-bar-standard` | resized | 375x42 → 390x42 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 168 | `ui/notice-bar-general` | resized | 375x40 → 390x40 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 169 | `ui/notice-bar-general-icon` | resized | 375x40 → 390x40 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 170 | `ui/notice-bar-green-card` | resized | 375x40 → 390x40 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 171 | `ui/notice-bar-important` | resized | 375x40 → 390x40 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 172 | `ui/notice-bar-no-callbacks` | resized | 375x40 → 390x40 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 173 | `ui/notification-closable` | resized | 375x30 → 390x30 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 174 | `ui/notification-default` | resized | 375x48 → 390x48 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 175 | `ui/notification-general-tag` | resized | 375x30 → 390x30 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 176 | `ui/notification-important-icon` | resized | 375x30 → 390x30 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 177 | `ui/notification-important-tag` | resized | 375x30 → 390x30 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 178 | `ui/notification-no-callback` | resized | 375x30 → 390x30 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 179 | `ui/pressable-default` | resized | 375x24 → 390x24 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 180 | `ui/pressable-disabled` | resized | 375x24 → 390x24 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 181 | `ui/pressable-icon-only` | resized | 375x24 → 390x24 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 182 | `ui/pressable-with-text` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 183 | `ui/price-text-tag-overview` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 184 | `ui/price-text-tag-pink-price` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 185 | `ui/price-text-tag-pink-price-with-original` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 186 | `ui/price-text-tag-pink-text` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 187 | `ui/price-text-tag-red-text` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 188 | `ui/product-image-tag-gray` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 189 | `ui/product-image-tag-green` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 190 | `ui/product-image-tag-orange` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 191 | `ui/product-image-tag-overview` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 192 | `ui/product-image-tag-pink` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 193 | `ui/product-image-tag-red` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 194 | `ui/product-image-tag-yellow` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 195 | `ui/quantity-control-default` | resized | 375x22 → 390x22 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 196 | `ui/quantity-control-max-reached` | resized | 375x22 → 390x22 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 197 | `ui/quantity-control-min-reached` | resized | 375x22 → 390x22 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 198 | `ui/segmented-filter-ascending` | resized | 375x43 → 390x43 | 随机型的布局变化 | 一排等分/两端对齐的元素随宽度重新分布，间距略增（右留白 43→45） |
| 199 | `ui/segmented-filter-default` | resized | 375x43 → 390x43 | 随机型的布局变化 | 一排等分/两端对齐的元素随宽度重新分布，间距略增（右留白 43→45） |
| 200 | `ui/segmented-filter-descending` | resized | 375x43 → 390x43 | 随机型的布局变化 | 一排等分/两端对齐的元素随宽度重新分布，间距略增（右留白 43→45） |
| 201 | `ui/segmented-filter-selected-sortable-default` | resized | 375x43 → 390x43 | 随机型的布局变化 | 一排等分/两端对齐的元素随宽度重新分布，间距略增（右留白 43→45） |
| 202 | `ui/select-button-disabled` | resized | 375x108 → 390x108 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 203 | `ui/select-button-green-card` | resized | 375x108 → 390x108 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 204 | `ui/select-button-group-disabled` | resized | 375x108 → 390x108 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 205 | `ui/select-button-selected` | resized | 375x108 → 390x108 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 206 | `ui/select-button-unselected` | resized | 375x108 → 390x108 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 207 | `ui/select-button-with-subtitle` | resized | 375x102 → 390x102 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 208 | `ui/select-button-with-tag` | resized | 375x108 → 390x108 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 209 | `ui/sheet-auto` | resized | 375x812 → 390x844 | 随机型的布局变化 | 整屏：设备容器 375×812→390×844，半屏面板整宽、贴新底边（max85 按 844 换算） |
| 210 | `ui/sheet-max85` | resized | 375x812 → 390x844 | 随机型的布局变化 | 整屏：设备容器 375×812→390×844，半屏面板整宽、贴新底边（max85 按 844 换算） |
| 211 | `ui/squircle-basic` | resized | 375x72 → 390x72 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 212 | `ui/squircle-full` | resized | 375x44 → 390x44 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 213 | `ui/squircle-radius-steps` | resized | 375x44 → 390x44 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 214 | `ui/squircle-smoothing` | resized | 375x44 → 390x44 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 215 | `ui/squircle-with-content` | resized | 375x72 → 390x72 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 216 | `ui/status-bar-dark` | resized | 375x59 → 390x59 | 随机型的布局变化 | 一排等分/两端对齐的元素随宽度重新分布，间距略增（右留白 26→30） |
| 217 | `ui/status-bar-dark-on-light-bg` | resized | 375x59 → 390x59 | 随机型的布局变化 | 一排等分/两端对齐的元素随宽度重新分布，间距略增（右留白 26→30） |
| 218 | `ui/status-bar-light` | resized | 375x59 → 390x59 | 随机型的布局变化 | 一排等分/两端对齐的元素随宽度重新分布，间距略增（右留白 26→30） |
| 219 | `ui/status-bar-light-on-dark-bg` | resized | 375x59 → 390x59 | 随机型的布局变化 | 一排等分/两端对齐的元素随宽度重新分布，间距略增（右留白 26→30） |
| 220 | `ui/stepper-default` | resized | 375x26 → 390x26 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 221 | `ui/stepper-disabled` | resized | 375x26 → 390x26 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 222 | `ui/stepper-max-reached` | resized | 375x26 → 390x26 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 223 | `ui/stepper-min-reached` | resized | 375x26 → 390x26 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 224 | `ui/stepper-small-default` | resized | 375x23 → 390x23 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 225 | `ui/stepper-small-disabled` | resized | 375x23 → 390x23 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 226 | `ui/stepper-small-max-reached` | resized | 375x23 → 390x23 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 227 | `ui/stepper-small-min-reached` | resized | 375x23 → 390x23 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 228 | `ui/swiper-default` | resized | 375x280 → 390x280 | 示例内容变化 | 占位幻灯片宽改取 layout.screen.width（390，高仍 280），整宽轮播里 1:1 显示；轮播本身随容器 375→390 变宽，指示点居中 |
| 229 | `ui/swiper-single` | resized | 375x280 → 390x280 | 示例内容变化 | 占位幻灯片宽改取 layout.screen.width（390，高仍 280），整宽轮播里 1:1 显示；轮播本身随容器 375→390 变宽，指示点居中 |
| 230 | `ui/switch-disabled-off` | resized | 375x32 → 390x32 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 231 | `ui/switch-disabled-on` | resized | 375x32 → 390x32 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 232 | `ui/switch-medium-off` | resized | 375x24 → 390x24 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 233 | `ui/switch-medium-on` | resized | 375x24 → 390x24 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 234 | `ui/switch-off` | resized | 375x32 → 390x32 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 235 | `ui/switch-on` | resized | 375x32 → 390x32 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 236 | `ui/switch-small-off` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 237 | `ui/switch-small-on` | resized | 375x16 → 390x16 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 238 | `ui/tab-bar-ddds-six-tab` | resized | 375x79 → 390x79 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 239 | `ui/tab-bar-ddds-with-ai-slot` | resized | 375x79 → 390x79 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 240 | `ui/tab-bar-default` | resized | 375x79 → 390x79 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 241 | `ui/tab-bar-no-home-indicator` | resized | 375x45 → 390x45 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 242 | `ui/tab-bar-selected-mine` | resized | 375x79 → 390x79 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 243 | `ui/tab-bar-with-badge` | resized | 375x79 → 390x79 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 244 | `ui/tabs-four-column` | resized | 375x43 → 390x43 | 随机型的布局变化 | 一排等分/两端对齐的元素随宽度重新分布，间距略增（右留白 33→35） |
| 245 | `ui/tabs-three-column` | resized | 375x43 → 390x43 | 随机型的布局变化 | 一排等分/两端对齐的元素随宽度重新分布，间距略增（右留白 48→51） |
| 246 | `ui/tabs-two-column` | resized | 375x43 → 390x43 | 随机型的布局变化 | 一排等分/两端对齐的元素随宽度重新分布，间距略增（右留白 110→113） |
| 247 | `ui/tabs-vertical` | resized | 375x144 → 390x144 | 仅容器变宽 | 竖向选项卡的轨道与内容宽度固定，右侧空白多 15 |
| 248 | `ui/tag-basic` | resized | 375x24 → 390x24 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 249 | `ui/tag-basic-green` | resized | 375x24 → 390x24 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 250 | `ui/tag-custom-gradient` | resized | 375x26 → 390x26 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 251 | `ui/tag-custom-tone` | resized | 375x24 → 390x24 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 252 | `ui/tag-dashed-neutral` | resized | 375x26 → 390x26 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 253 | `ui/tag-outline-blue` | resized | 375x26 → 390x26 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 254 | `ui/tag-pill` | resized | 375x24 → 390x24 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 255 | `ui/tag-sizes` | resized | 375x28 → 390x28 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 256 | `ui/tag-solid-red` | resized | 375x24 → 390x24 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 257 | `ui/tag-variants` | resized | 375x26 → 390x26 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 258 | `ui/text-area-controlled` | resized | 375x80 → 390x80 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 259 | `ui/text-area-default` | resized | 375x80 → 390x80 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 260 | `ui/text-area-disabled` | resized | 375x80 → 390x80 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 261 | `ui/text-area-with-count` | resized | 375x80 → 390x80 | 随机型的布局变化 | 整宽内容随容器 375→390 变宽，高度与内容不变 |
| 262 | `ui/title-tag-all-types` | resized | 375x14 → 390x14 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 263 | `ui/title-tag-dingdong-pick` | resized | 375x14 → 390x14 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 264 | `ui/title-tag-frenzy` | resized | 375x14 → 390x14 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 265 | `ui/title-tag-large` | resized | 375x18 → 390x18 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 266 | `ui/title-tag-mei-qi-lin` | resized | 375x14 → 390x14 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 267 | `ui/title-tag-mom-select` | resized | 375x14 → 390x14 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 268 | `ui/title-tag-new` | resized | 375x14 → 390x14 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 269 | `ui/title-tag-presale` | resized | 375x14 → 390x14 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 270 | `ui/title-tag-trend` | resized | 375x14 → 390x14 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 271 | `ui/title-tag-with-title` | resized | 375x18 → 390x18 | 仅容器变宽 | 按内容收缩的控件，自身尺寸不变，右侧空白多 15 |
| 272 | `ui/toast-basic` | resized | 375x812 → 390x844 | 仅容器变宽 | 整屏：设备容器 375×812→390×844，轻提示尺寸不变、在新容器里居中 |

## 修复轮 1（评审 `task-T2-review.md` 的 I-1、M-7；相对 `3a59be2`，`fix1/classify.txt`、`fix1/right-margin.txt`）

- 先不带 `-u` 跑 blocks 与 biz（`fix1/6-blocks-browser-before-u.log`、`fix1/7-biz-browser-before-u.log`）。截图不一致的只有下面 9 张，其余用例全过：blocks 130 条，含本轮新增 4 条；biz 100 条。
- 然后只对这 9 张 `vitest run --project browser -t … -u`：
  - `fix1/8-blocks-update-faq-soul-recipe.log`：`-t "faq：default|soul-recipe：default"`；
  - `fix1/9-biz-update-in-page-width.log`：`-t "mind-belt：default|coupon-card：|product-card：(single-col|swimlane)"`。
- 9 张都是 repainted（尺寸不变），都用「旧图 | 新图」拼图打开看过。
- 张数不变：ui 175、biz 34、blocks 63。RED 运行留下的 3 张 `*-1.png` 已删。

| 基准 | 分类 | 尺寸 | 右留白（旧→新） | 性质 | 原因 |
|---|---|---|---|---|---|
| `blocks/faq-default` | repainted | 390x169 | 18→18 | 实现修复 | 回答折行后的末行「天。」由居中改为靠左，与 ddds `常见问题/index.tsx:41` 一致。卡片 `text-left`，页面边距挪到外层 div，`w-full`；这张示例的卡片本来就是整宽，所以宽度不变 |
| `blocks/soul-recipe-default` | repainted | 390x390 | 66→66 | 实现修复 | 菜谱名「白萝卜排骨养生汤」由在 306 宽卡片里居中改为靠左，与 ddds `灵魂菜谱/index.tsx:79` 一致。菜谱卡 `text-left` |
| `biz/coupon-card-regular-use` | repainted | 390x111 | 33→18 | 示例内容变化 | 示例容器由写死 357 改为 `layout.screen.width − 2 × space.page.gutter`（372），券卡跟着变宽 15 |
| `biz/coupon-card-regular-claim` | repainted | 390x101 | 33→18 | 示例内容变化 | 同上 |
| `biz/coupon-card-member-use` | repainted | 390x102 | 33→18 | 示例内容变化 | 同上 |
| `biz/coupon-card-member-expanded` | repainted | 390x101 | 33→18 | 示例内容变化 | 同上 |
| `biz/mind-belt-default` | repainted | 390x52 | 33→18 | 示例内容变化 | 同上：心智腰封跟着变宽 15，右侧「有机汇 >」贴新右边 |
| `biz/product-card-single-col` | repainted | 390x189 | 42→27 | 示例内容变化 | 同上：单列卡片右侧的购物车按钮跟着右移 15 |
| `biz/product-card-swimlane` | repainted | 390x195 | 39→24 | 示例内容变化 | 同上：泳道卡片右侧的购物车按钮跟着右移 15 |
