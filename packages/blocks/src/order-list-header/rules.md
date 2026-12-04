# 订单列表头部（OrderListHeader）使用规则

> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）待支付/待分拣/分拣中订单列表 `25708:176170`。

## 组件状态：draft

本楼层为全链路页面第 1 批新建草稿楼层：
- 复用了基础组件 `Tabs`（四列状态页签）与 `Button`（常购清单按钮），并按设计稿还原返回、标题、购物车、搜索入口。
- 转为 `stable` 的条件：设计负责人完成视觉与暗黑模式走查。

## 什么时候用

用于 `order-list` 页面顶部（配合 `SecondaryTemplate` 的 `header: "none"`），与 `OrderCardList` 组合展示。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 以为点页签后订单列表会自己切 → 这里只发 `tabChange`（`{ key }`，取值 `all`、`pending-pay`、`pending-receive`、`pending-review`），列表在 OrderCardList，页面要把两边的 `activeTab` 一起改
- 不传文案 → 默认「我的订单」「最近常买的商品」「常购清单」
- `back`、`cartPress`、`searchPress`、`frequentPress` 没有载荷
