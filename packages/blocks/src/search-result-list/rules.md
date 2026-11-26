# 搜索结果列表（SearchResultList）使用规则

> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）搜索-结果页/双列商卡 `25708:91092` 与搜索-结果页/单列商卡 `25708:91178`。

## 组件状态：draft

本楼层为全链路页面第 1 批新建草稿楼层：
- 直接复用业务组件 `ProductCard` 的 `double-col` 与 `single-col` 两种布局，并补充了排序栏、横向品牌图文筛选条、促销活动筛选条以及穿插的人气榜卡片。
- 转为 `stable` 的条件：设计负责人完成单双列视图、品牌筛选角标与暗黑模式走查。

## 什么时候用

用于 `search` 页面的结果态（`result-double` / `result-single`），放在 `SearchHeader`（`mode: 'result'`）下方。

## 触控热区

- 排序项挂 `hit-area-min-y`，品牌卡片宽 72px、高超过 70px，均满足触控热区要求。
- 促销筛选条视觉高 28px，位于品牌筛选行下方。
- 内部 `ProductCard` 的加购按钮沿用 `ProductWaterfall` 的热区规则。
