# 购物车商品分组（CartItemGroup）设计与实现规范

## 1. 结构与排版
- 分组卡片包裹在售商品列表，支持勾选单选按钮 `SelectButtonOption`、商品图片、标题规格及 `QuantityControl` 步进器。
- 支持可选的失效商品区，支持一键清空失效商品。

## 2. 状态与交互
- 勾选变化触发 `itemCheck` 事件。
- 数量变化触发 `itemQuantityChange` 事件。
- 商品点击触发 `itemPress` 事件。
- 清空失效商品触发 `clearExpired` 事件。

## 3. 变量约束
- 使用 `vars.color.bg.card`、`vars.color.bg.page` 与 `vars.color.border.subtle`。
- 文本使用 `type-header-16`、`type-header-14`、`type-standard-12`、`type-standard-11`、`type-strike-10`。
- 尺寸使用 `vars.size['72']`、`vars.size['44']`、`vars.size['18']`，禁止任何数字硬编码。
