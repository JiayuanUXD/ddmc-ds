# 广告位（ProfileAdRow）设计与实现规范

> 对应 ddds `src/dev/pages/我的.tsx` 的广告位（第 446–467 行）：一行 5 个活动入口（第 35–39 行导入的 Figma 导出素材，第 167–173 行的 adIcons）加两段式导航点（接手 T9 新建）。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T9 新建；只写仓库里能核实的内容）：
- (a) API：符合。参数 `items[]`：`{ key, label, image }`（`image` 在页面里用 `$asset`）；事件 `itemPress`（`{ key, label }`）（接手 T9，提交 `435a2af`）；
- (b) 视觉证据：计算样式断言 `packages/blocks/test/browser/profile-blocks.test.tsx:232` 起 3 条（卡片、40×40 图标容器里 120×120 的素材缩到 40×40、导航点），用例名写 ddds 行号；组件值 `profile-ad-row.icon-box-size`、`profile-ad-row.indicator-track`，描述写 ddds 行号；真实页面图片接线 `packages/page/test/browser/profile-page.test.tsx:30`（福利中心 png 120×120 缩到 40×40）；逐项对照见对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §5.2 共 7 行（一致 7、偏差 0），`verify-table.mjs` 0 失败、不能自动核对的行有人工结论（接手 T14，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`）；偏差逐行写在表的「结论」列；
- (c) 示例：契约变体 1 个（default），示例 1 个（`profile-ad-row.demos.tsx:9`）。契约变体与示例的图片都用占位图（接手 T9 修复轮 1：主体曾把变体图片改成裸素材路径，离线生成的页面图片会坏，已改回；系统提示词里由压缩第 ④ 步省略 data: URI）；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:111`（`itemPress` `{ key: 'welfare', label: '福利中心' }`），由同文件「真实点击」（`:221`）与「键盘触发」（`:231`）两组执行；
- 转为 stable 的条件：全局对照表按 ddds 逐行重做（接手 T14）；导航点是否要做成可翻页由设计负责人决定（ddds 是静态的）。

## 什么时候用
「我的」页订单栏下面的活动入口行：5 个带插画图标的活动（叮咚鱼塘、福利中心、免费领绿卡、邀友领红包、叮咚果园），等分一行，下方有两段式导航点。

## 常见误用
- 图标必须是活动素材图（`$asset`），不要换成通用图标（P3-R19）；
- 导航点是固定装饰（左半选中、右半未选中），不会随滑动变化。

## 1. 结构与排版（ddds 行号均指 `src/dev/pages/我的.tsx`）
- 卡片：外边距 9 9 0、白底、圆角 12、上内边距 9（`:447`）。
- 每项等分、纵向居中（`:450`）；40×40 图标容器（`:452`），图片按素材原尺寸居中、不超出容器（ddds 写死每张图的显示尺寸 `:168-172`，与素材原尺寸一致：鱼塘 svg 42×33.4 缩到 40×31.8，福利中心与邀友 png 120×120 缩到 40×40，绿卡 29.8×22，果园 36.1×39.8）；文字 12/16 主文字色（`:456`）。
- 导航点：上下 8（`:461`）；18×3、圆角 1.5（`:462`），左半 9 品牌绿（`:463`）、右半 9 `#E8F9EE`（`:464`）。

## 2. 状态与交互
- 点广告项触发 `itemPress`（`{ key, label }`）。「我的」页绑定 `navigate 活动页`（页面配置的 navigate 目标是固定字符串，不能按点到的项分别跳转；各活动页都不存在，导出页提示「将跳转到 活动页」）。
