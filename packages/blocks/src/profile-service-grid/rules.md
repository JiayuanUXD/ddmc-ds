# 服务栏（ProfileServiceGrid）设计与实现规范

> 对应 ddds `src/dev/pages/我的.tsx` 的服务栏（第 470–488 行）：每行 5 个服务入口，两行 10 项（第 41–50 行导入的 Figma 导出素材，第 150–164 行的 svcRows）。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3 建立，接手 T9 按 ddds 重做后整段改写；只写仓库里能核实的内容）：
- (a) API：符合。参数 `items[]`：`{ id, label, image }`（`image` 在页面里用 `$asset`，原来的 `icon: IconName` 改为素材图，复验收 §3 C3、P3-R19）；事件 `itemPress`（`{ id, label }`）。ddds 没有「常用工具」标题，原 `title` 参数与 `subLabel`（「3张可用」）删除（接手 T9，提交 `435a2af`）；
- (b) 视觉证据：计算样式断言 `packages/blocks/test/browser/profile-blocks.test.tsx:269` 起 3 条（卡片内边距与圆角、两行各 5 项与行距 12、40×40 图标容器与文字宽 71），用例名写 ddds 行号；组件值 `profile-service-grid.icon-box-size`、`profile-service-grid.label-width`，描述写 ddds 行号；真实页面图片按素材原尺寸显示（收货地址 17.5×20.5）——`packages/page/test/browser/profile-page.test.tsx:30`；逐项对照见对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §4.8 共 5 行（一致 5、偏差 0），`verify-table.mjs` 0 失败、不能自动核对的行有人工结论（接手 T14，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`）；偏差逐行写在表的「结论」列；
- (c) 示例：契约变体 1 个（default），示例 1 个（`profile-service-grid.demos.tsx:22`）。契约变体与示例的图片都用占位图（接手 T9 修复轮 1：主体曾把变体图片改成裸素材路径，离线生成的页面图片会坏，已改回；系统提示词里由压缩第 ④ 步省略 data: URI）；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:112`（`itemPress` `{ id: 'address', label: '收货地址' }`），由同文件「真实点击」（`:221`）与「键盘触发」（`:231`）两组执行；
- 转为 stable 的条件：全局对照表按 ddds 逐行重做（接手 T14）。

## 什么时候用
「我的」页最下面的服务入口宫格：每行 5 个素材图标 + 文字（商品收藏、菜谱、收货地址、客服与帮助、开具发票、意见反馈、企业采购、微信公众号、人才招募、扫一扫）。

## 常见误用
- 服务图标必须是素材图（`$asset`），不要换成通用图标；
- 不要加标题行或「N张可用」小字，ddds 没有。

## 1. 结构与排版（ddds 行号均指 `src/dev/pages/我的.tsx`）
- 卡片：外边距 9 9 0、白底、圆角 12、内边距 9 1 15（`:471`）；每行 5 项等分，行距 12（`:472-473`）。
- 每项纵向居中（`:475`）；40×40 图标容器（`:476`），图片按素材原尺寸居中（ddds 写死的显示尺寸 `:152-163` 与素材原尺寸一致，如收货地址 17.5×20.5、微信公众号 20.9×19.1）；文字 12/16 主文字色、宽 71、居中（`:480-483`）。

## 2. 状态与交互
- 点服务项触发 `itemPress`（`{ id, label }`）。「我的」页绑定 `navigate 服务页`（页面配置的 navigate 目标是固定字符串，不能按点到的项分别跳转；各服务页都不存在，导出页提示「将跳转到 服务页」）。
