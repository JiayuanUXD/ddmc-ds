# 提单地址与配送时效（CheckoutAddressDelivery）设计与实现规范

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；只写仓库里能核实的内容）：
- (a) API：符合。事件 `addressPress`、`deliveryTimePress`，都没有载荷；
- (b) 视觉证据：对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §3.21（第 423–424 行）2 行；复验收逐行核对（`docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt`）：2 行都没有出处（「Figma 提单页规范」没有节点 id）。ddds `src/dev/pages/` 里没有提单页；设计负责人 2026-09-30 决定 D-2 以 Figma 帧 `提单页` 25720:188895 为设计来源（接手 T12 按帧补齐）；
- (c) 示例：契约变体 2 个（default、empty-address），示例 2 个（`checkout-address-delivery.demos.tsx:7`、`:25`），一一对应；
- (d) 测试：点击——无；键盘测试：无；
- 转为 stable 的条件：按 D-2 的帧还原并做逐项对照（每行写 Figma 节点 id）；补两个事件的点击测试与键盘测试。

## 1. 结构与排版
- 白色圆角卡片，承载收货地址展示（支持标签、地址名、姓名、电话）以及配送时段与专送服务商选择。
- 当未设置收货地址时，展示「点击添加收货地址」高亮状态。

## 2. 状态与交互
- 点击地址区域触发 `addressPress`。
- 点击配送时段触发 `deliveryTimePress`。

## 3. 变量约束
- 背景使用 `vars.color.bg.card`，边框使用 `vars.color.border.subtle`。
- 文本使用 `type-header-16 text-primary`、`type-header-14 text-brand`、`type-standard-14 text-secondary`。
- 标签采用 `@ddmc-ds/ui` 的 `Tag` 组件。
- 尺寸间距统一使用 `vars.space` 变量。
