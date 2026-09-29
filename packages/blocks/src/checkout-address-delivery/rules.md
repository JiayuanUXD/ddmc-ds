# 提单地址与配送时效（CheckoutAddressDelivery）设计与实现规范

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
