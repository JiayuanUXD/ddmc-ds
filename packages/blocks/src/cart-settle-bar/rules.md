# 购物车结算底栏（CartSettleBar）设计与实现规范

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
