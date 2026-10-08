# 订单栏（ProfileOrderBelt）设计与实现规范

> 对应 ddds `src/dev/pages/我的.tsx` 的订单栏（第 406–444 行）：5 个订单入口（第 28–32 行导入的 Figma 导出素材，第 142–148 行的「订单类型」）与订单跟踪卡（第 433–443 行）。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3 建立，接手 T9 按 ddds 重做后整段改写；只写仓库里能核实的内容）：
- (a) API：符合。参数 `items[]`：`{ key, label, image, badge? }`（`image` 在页面里用 `$asset`，原来的 `icon: IconName` 改为素材图，复验收 §3 C3、P3-R19；`badge` 是 Badge 数据形状，CONVENTIONS §7）、`tracking?`：`{ image, status, text }`；事件 `orderStatusPress`（`{ key, label }`）、`trackingPress`（无载荷）。ddds 没有「我的订单 / 全部订单」标题行，原来的 `title`、`allOrdersText` 参数与 `allOrdersPress` 事件删除，第 5 个入口「我的订单」就是全部订单入口（接手 T9，提交 `435a2af`）；
- (b) 视觉证据：计算样式断言 `packages/blocks/test/browser/profile-blocks.test.tsx:182` 起 4 条（卡片与订单行内边距、40×40 图标容器与标签、角标位置与样式、订单跟踪卡），用例名写 ddds 行号；组件值 `profile-order-belt.*` 3 个，描述写 ddds 行号；真实页面图片接线 `packages/page/test/browser/profile-page.test.tsx:30`；逐项对照见对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §4.7 共 8 行（一致 8、偏差 0），`verify-table.mjs` 0 失败、不能自动核对的行有人工结论（接手 T14，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`）；偏差逐行写在表的「结论」列；
- (c) 示例：契约变体 2 个（default、empty-badge），示例 2 个（`profile-order-belt.demos.tsx:18`、`:23`），一一对应。契约变体与示例的图片都用占位图（接手 T9 修复轮 1：主体曾把变体图片改成裸素材路径，离线生成的页面图片会坏，已改回；系统提示词里由压缩第 ④ 步省略 data: URI）；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:108`、`:109`（`orderStatusPress` `{ key: 'unshipped', label: '待发货' }`、`trackingPress`），由同文件「真实点击」（`:221`）与「键盘触发」（`:231`）两组执行；角标形状——`packages/blocks/test/blocks.test.tsx:923`、`:929`；真实页面——`packages/page/test/browser/profile-page.test.tsx:54`（跟踪卡跳转 order-detail）、`:65`（状态「订单入口无角标」）；
- 转为 stable 的条件：全局对照表按 ddds 逐行重做（接手 T14）。

## 什么时候用
「我的」页的订单入口行：待支付、待发货、待评价、售后/退款、我的订单 5 个素材图标入口（可带角标），下面可选一张进行中订单的跟踪卡。

## 常见误用
- 入口图标必须是订单素材图（`$asset`），不要换成通用图标；
- 不要再加「我的订单 / 全部订单」标题行，ddds 没有，第 5 个入口就是全部订单。

## 1. 结构与排版（ddds 行号均指 `src/dev/pages/我的.tsx`）
- 卡片：外边距 9 9 0、白底、圆角 12、裁切（`:407`）；入口行上 9、下 3（`:409`）。
- 每个入口等分、纵向居中（`:411`）；40×40 图标容器（`:413`），图片按素材原尺寸居中、不超出容器（ddds 每张图的显示尺寸 `:143-147` 与素材原尺寸一致，只有「待发货」ddds 把 24×24 的素材缩到 21.5×21.5、「售后/退款」把 25×24 显示成 24.5×24，这里按素材原尺寸显示，差 2.5px / 0.5px）；文字 12/16 主文字色（`:428`）。
- 角标：图标容器 top 2 / right 2，红底 16 高、1px 白描边、11/14 字重 500（`:417-424`，用 `Badge size="large" bordered`）。
- 订单跟踪卡：外边距 0 3 3、底色 `#FAFAFC`、圆角 9、内边距 6、间距 6（`:434`）；缩略图 44×44 圆角 6（`:436`）；状态 12/14 字重 500（`:438`）；说明 11/14 次要文字（`:439-441`）。

## 2. 状态与交互
- 点入口触发 `orderStatusPress`（`{ key, label }`）；点跟踪卡触发 `trackingPress`。没有绑定的事件渲染成不可交互元素。
- 「我的」页绑定（P9）：`orderStatusPress` → `navigate 订单列表`（订单列表页不存在，导出页提示「将跳转到 订单列表」；页面配置的 navigate 目标是固定字符串，不能按入口分别跳转）；`trackingPress` → `navigate order-detail`（跟踪卡是一笔具体订单，对应仓库里的订单详情页）。

## 触控热区
入口与跟踪卡都比 44 大，不加 `hit-area-*`，探针全部命中（接手 T9 重做后删除原「全部订单」那条例外）。
