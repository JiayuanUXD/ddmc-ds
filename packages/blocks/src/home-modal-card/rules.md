# HomeModalCard（首页弹窗卡片）

设计来源：`Figma AJikPirZmrpaP59L6Gqhnn 25699:19402`（首页-弹窗）、`25699:19417`（首页-弹窗2）、`25704:75462`（首页-公告）。

## 组件状态：draft

- 草稿原因：为首页三种居中弹窗新建的业务楼层，尚缺逐项视觉对照表。
- 转稳定条件：补齐视觉对照表并经设计负责人确认。

## 什么时候用

首页居中弹窗的内容，作为 `dialog` 浮层的 `content`，有 `campaign`（大促）、`grid`（网格）、`notice`（公告）三种形态。首页配了 `promoModal`、`springGridModal`、`noticeModal` 三个弹窗浮层，各用一个实例。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `variant` 默认 `campaign`；`products` 传多了 → `grid` 形态只显示前 4 个，其他形态只显示前 3 个
- `variant: 'notice'` 不显示 `products`，只显示标题、副标题、`paragraphs` 和按钮；`ctaText` 不传默认「点击查看」
- `ctaPress` 没有载荷，`productPress` 的载荷是 `{ id }`；没绑定时按钮和商品渲染成不可交互
