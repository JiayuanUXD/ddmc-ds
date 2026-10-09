# 人工抽查：随机 20 个改动块（共 322 块，random.seed(20261012)），旧→新逐块读过

## packages/blocks/src/promo-bar/rules.md
- 旧：| 膨胀/加价购类活动 | `surge` | 金色渐变标签；**`label` 需自带"膨胀 "前缀**（如`"膨胀 最高至8元"`），组件不再像 ddds 那样在代码里硬编码"膨胀"两个字 |
+ 新：| 膨胀/加价购类活动 | `surge` | 金色渐变标签；**`label` 需自带"膨胀 "前缀**（如`"膨胀 最高至8元"`），组件不再像设计稿那样在代码里硬编码"膨胀"两个字 |

## packages/blocks/src/bottom-action-bar/rules.md
- 旧：## 决策：不再保留 ddds 的"按钮文案"自定义参数
+ 新：## 决策：不再保留设计稿的"按钮文案"自定义参数

## packages/blocks/src/category-header/index.tsx
- 旧：          // 头部与内容之间留 9（ddds 分类页.tsx:361 间距层 height: 9，透明、露出渐变）
+ 新：          // 头部与内容之间留 9（设计稿：间距层 height: 9，透明、露出渐变）

## packages/blocks/src/ad-slot/rules.md
- 旧：- (b) 视觉证据：计算样式断言 `packages/blocks/test/browser/order-detail-blocks.test.tsx:215`（白底 r=12 裁切、高 75、页面边距、默认图加载成功），用例名写节点 id。组件值 `ad-slot.height`。逐项对照见对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §5.10 共 5 行（一致 4、偏差 1），`verify-table.mjs` 0 失败、不能自动核对的行有人工结论（接手 T14
+ 新：- (b) 视觉证据：计算样式断言 `packages/blocks/test/browser/order-detail-blocks.test.tsx:215`（白底 r=12 裁切、高 75、页面边距、默认图加载成功），用例名写节点 id。组件值 `ad-slot.height`。逐项对照见历史对照表（`docs/superpowers/reports/2026-09-29-phase4-5-evidence/`） §5.10 共 5 行（一致 4、偏差 1），`verify-table.mjs` 0 失败、不能自动核对的行有人工结论（接手 T14，证据 `docs/superpowers

## packages/blocks/src/cart-settle-bar/index.tsx
- 旧：          {/* 结算按钮（ddds 购物车.tsx:534-541）：宽 105、红色渐变 #ff5758→#ef3d3e 向右（gradient.promo-red，ΔE2000 0）、全圆角、
+ 新：          {/* 结算按钮（Figma AJikPirZmrpaP59L6Gqhnn 21895:86322）：宽 105、红色渐变 #ff5758→#ef3d3e 向右（gradient.promo-red，ΔE2000 0）、全圆角、

## packages/blocks/test/browser/profile-blocks.test.tsx
- 旧：  it('三项等分整行（flex: 1，我的.tsx:376、:387、:393）', async () => {
+ 新：  it('三项等分整行（flex: 1）', async () => {

## packages/blocks/test/browser/event-payloads.test.tsx
- 旧：  // ProfileHeader（变体 default：ddds 我的.tsx 过期会员态，接手 T9 按 ddds 重做；黑金卡、非会员态已按 Q4 删除）
+ 新：  // ProfileHeader（变体 default：设计稿「我的」页过期会员态，接手 T9 重做；黑金卡、非会员态已按 Q4 删除）

## packages/blocks/src/category-view/index.tsx
- 旧：  // 接手整修 A：二级分类侧栏按 ddds 自己实现（ui Tabs 竖排宽 124、没有选中标条），保持 tablist/tab + aria-selected 与方向键（同 ui Tabs，自动激活）
+ 新：  // 接手整修 A：二级分类侧栏按设计稿在楼层里自己实现（ui Tabs 竖排宽 124、没有选中标条），保持 tablist/tab + aria-selected 与方向键（同 ui Tabs，自动激活）

## packages/blocks/src/profile-ad-row/index.tsx
- 旧：// 接手 T9 新建：按 ddds src/dev/pages/我的.tsx 广告位（:446-467）还原。每处取值后面的「:行」都指这个文件。
+ 新：// 接手 T9 新建：按设计稿「我的」页（Figma AJikPirZmrpaP59L6Gqhnn 12321:43156）的广告位还原。

## packages/blocks/src/promo-activities/rules.md
- 旧：ddds 的 `<标签 类型="实心" 颜色="红色" 尺寸="18">` 直接对应 `@ddmc-ds/ui` 已迁移的 `Tag` 组件同一
+ 新：设计稿的 `<标签 类型="实心" 颜色="红色" 尺寸="18">` 直接对应 `@ddmc-ds/ui` 已迁移的 `Tag` 组件同一

## packages/blocks/src/price-estimate/rules.md
- 旧：无（与 ddds 一致，`events: []`）。
+ 新：无（与设计稿一致，`events: []`）。

## packages/blocks/src/profile-ad-row/profile-ad-row.contract.ts
- 旧：// 接手 T9 新建：ddds src/dev/pages/我的.tsx 广告位（:446-467）——5 个活动入口（素材图 + 文字，:35-39 导入、:167-173 的 adIcons）
- 旧：// 加下面的两段式导航点（:460-466，左半选中、右半未选中，固定装饰，不可切换）。
+ 新：// 接手 T9 新建：设计稿「我的」页的广告位（Figma AJikPirZmrpaP59L6Gqhnn 12321:43156）——5 个活动入口（素材图 + 文字）
+ 新：// 加下面的两段式导航点（左半选中、右半未选中，固定装饰，不可切换）。

## packages/blocks/test/browser/profile-blocks.test.tsx
- 旧：  it('三张子卡在卡内 top 49、左右下 9（我的.tsx:292-295），会员日子卡渐变底（:300），商品图 60×60 圆角 12（:314）', async () => {
+ 新：  it('三张子卡在卡内 top 49、左右下 9，会员日子卡渐变底，商品图 60×60 圆角 12', async () => {

## packages/blocks/test/browser/profile-blocks.test.tsx
- 旧：  it('数值 DdmcSans 20px/20px 字重 700、#1A1A1A（我的.tsx:378），标签 12px/16px（:383）', async () => {
+ 新：  it('数值 DdmcSans 20px/20px 字重 700、#1A1A1A，标签 12px/16px', async () => {

## packages/blocks/src/profile-ad-row/profile-ad-row.demos.tsx
- 旧：// 接手 T9 新建。广告图标用占位图（真实页面用 $asset content/assets/profile/ad/ 下 ddds 的 Figma 导出素材）。
+ 新：// 接手 T9 新建。广告图标用占位图（真实页面用 $asset content/assets/profile/ad/ 下设计稿的 Figma 导出素材）。

## packages/blocks/src/category-view/index.tsx
- 旧：                        // 标签高 22、左右 8、圆角 3（ddds 分类页.tsx:431）
+ 新：                        // 标签高 22、左右 8、圆角 3（Figma AJikPirZmrpaP59L6Gqhnn 19364:84030）

## packages/blocks/test/browser/restore.test.tsx
- 旧：  it('侧栏底色 #FAFAFA（:368）按 G5 归并为 color.bg.page #F5F5F5（ΔE2000 < 2，见对照表 §4.2）', async () => {
+ 新：  it('侧栏底色 #FAFAFA按 G5 归并为 color.bg.page #F5F5F5（ΔE2000 < 2，见对照表 §4.2）', async () => {

## packages/blocks/test/browser/profile-blocks.test.tsx
- 旧：  it('会员年限角标显示「18年」，DdmcSans 粗体、#808080（我的.tsx:218、:130-133）', async () => {
+ 新：  it('会员年限角标显示「18年」，DdmcSans 粗体、#808080', async () => {

## packages/blocks/src/profile-header/profile-header.contract.ts
- 旧：// 接手 T9：按 ddds src/dev/pages/我的.tsx（过期会员态，Figma AJikPirZmrpaP59L6Gqhnn 12321:43156，文件第 1–4 行）重做。
- 旧：// 楼层边界 = ddds 的顶部通栏（:179-246）+ 会员栏（:248-370）。ddds 只有过期会员态：原来的 memberType 开关、black-gold（黑金）与
- 旧：// regular（非会员）变体、「有效绿卡」写法在 ddds 里都没有，按治理项 component.profileMemberStatesWithoutSource（Q4 取 A）删除。
- 旧：// 会员卡的三张子卡（绿卡会员日、免费领菜、免配送费）是过期会员态的固定内容，文字与图片都按 ddds 原文写在楼层里，不做成参数。
+ 新：// 接手 T9：按设计稿「我的」页（Figma AJikPirZmrpaP59L6Gqhnn 12321:43156，过期会员态）重做。
+ 新：// 楼层边界 = 设计稿的顶部通栏 + 会员栏。设计稿只有过期会员态：原来的 memberType 开关、black-gold（黑金）与
+ 新：// regular（非会员）变体、「有效绿卡」写法在设计稿里都没有，按治理项 component.profileMemberStatesWithoutSource（Q4 取 A）删除。
+ 新：// 会员卡的三张子卡（绿卡会员日、免费领菜、免配送费）是过期会员态的固定内容，文字与图片都按设计稿原文写在楼层里，不做成参数。

## packages/blocks/src/quality-traceability/rules.md
- 旧：## 与 ddds 实现对比表
+ 新：## 与设计稿实现对比表

