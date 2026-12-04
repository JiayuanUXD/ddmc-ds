# RecommendMatchGrid（推荐搭配三列网格）

设计来源：`Figma AJikPirZmrpaP59L6Gqhnn 25708:152376`（最佳搭配弹窗）、`25708:150943`（商详加购成功弹窗）。

## 组件状态：draft

- 草稿原因：为分类推荐搭配弹窗与商详加购成功弹窗新建的业务楼层，尚缺逐项视觉对照表。
- 转稳定条件：补齐视觉对照表并经设计负责人确认。

## 什么时候用

3 列商品推荐弹窗的内容，作为 `sheet` 浮层的 `content`，`variant` 有 `match`（分类页最佳搭配）和 `addSuccess`（商详页加购成功）两种。分类页的 `bestMatch`、商详页的 `addSuccess` 浮层各用一个。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `variant: 'match'` 下传 `successTitle`、`successSubtitle`、`backText`、`checkoutText` → 不显示：这些只在 `addSuccess` 下渲染（顶部成功标题区和底部两个按钮）
- `tags` 想按文案配色 → 按位置配色：第 1 个浅绿底，第 2 个起一律红色小标，和内容无关
- `price` 里带 `¥` → 楼层自己加 `¥`，只写数字；`unit` 不传默认 `/份`
- `subText` 和 `tags` 都传 → 两个都会显示（副文案在上、标签在下）
- 以为加购按钮会改购物车 → 只发 `productAdd`（`{ id }`），数量与角标要页面自己处理
- 放进 `sheet` 以外的骨架 → 只放 `sheet` 浮层的 `content`
