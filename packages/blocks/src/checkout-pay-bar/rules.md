# 提单支付底栏（CheckoutPayBar）设计与实现规范

## 1. 结构与排版
- 结算提单页底部固定吸底栏，高度固定为 `vars.size['44']`，上边框为 `border-t border-subtle`。
- 左侧展示实付金额与优惠省钱明细入口，右侧为大号 Primary 主操作支付按钮。

## 2. 状态与交互
- 点击立即支付触发 `payPress`，传递 `{ amount }`。
- 点击明细触发 `detailPress`。
- `disabled` 状态下按钮禁用。

## 3. 变量约束
- 背景使用 `vars.color.bg.card`，边框使用 `vars.color.border.subtle`。
- 文本使用 `type-standard-12 text-primary`、`type-standard-11 text-price`、`type-standard-11 text-secondary`。
- 金额使用 `Price` 业务组件。
- 按钮采用 `@ddmc-ds/ui` 的 `Button` 组件。

## 触控热区

「明细」视觉约 34×14。它左边贴着优惠文案，所以用 `hit-area-min-e` 只往右扩，命中盒宽高都到 44px。支付按钮走 `Button` 的 `hit-area-min`。
