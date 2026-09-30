# 购物车结算底栏（CartSettleBar）设计与实现规范

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；只写仓库里能核实的内容）：
- (a) API：事件载荷与命名符合——`checkAll`（`{ checked }`）、`settle`（`{ count, total }`）；禁用是独立的 `disabled: boolean`（CONVENTIONS §6）。全选用的是 SelectButtonOption（`index.tsx:30`，单选语义），多选应为 checkbox 语义（复验收 §4 次要-6）；
- (b) 视觉证据：对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §3.17（第 378–380 行）3 行；复验收逐行核对（`docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt`）：3 行都不符；全选行写「全选联动状态」，复验收实测导出页里只弹 toast（复验收 §3 C2 行）；
- (c) 示例：契约变体 2 个（default、empty），示例 2 个（`cart-settle-bar.demos.tsx:7`、`:24`），一一对应；
- (d) 测试：点击——无；键盘测试：无；
- 转为 stable 的条件：全选改为多选语义；对照表按 ddds 逐行重做；补两个事件的点击测试与键盘测试。

## 1. 结构与排版
- 常驻在购物车骨架底部的固定操作栏，集成全选勾选框、合计金额与去结算按钮。
- 高度使用 `vars.size['44']`，上边框使用 `border-t border-subtle`。

## 2. 状态与交互
- 点击全选触发 `checkAll` 事件，传递 `{ checked: boolean }`。
- 点击去结算按钮在非禁用态下触发 `settle` 事件，传递 `{ count: number, total: string }`。
- 未选中任何商品（`selectedCount === 0`）或显式 `disabled` 时，按钮处于禁用态。

## 3. 变量约束
- 背景使用 `vars.color.bg.card`，边框使用 `vars.color.border.subtle`。
- 文本使用 `type-standard-14 text-secondary`、`type-standard-12 text-primary`、`type-standard-11 text-price`。
- 金额使用 `Price` 业务组件渲染。
- 尺寸间距统一使用 `vars.space` 与 `vars.size`。
