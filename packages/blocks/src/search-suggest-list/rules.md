# 搜索联想列表（SearchSuggestList）使用规则

> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）搜索-联想页 `25708:91059`。

## 组件状态：draft

本楼层为全链路页面第 1 批新建草稿楼层：
- 当前按搜索联想页画板还原了「猜你想搜」快捷词行与带品牌绿高亮的联想词列表，全部使用语义变量（分割线用 `color.border.divider`）。
- 转为 `stable` 的条件：设计负责人完成视觉与暗黑模式走查。

## 什么时候用

用于 `search` 页面的联想状态（`suggest`），紧跟在 `SearchHeader`（`mode: 'entry'`）下方。

## 触控热区

- 联想词条目高度为 `size.44`，满足 44px 最小触控高度。
- 「猜你想搜」位于横向滚动容器内，胶囊视觉高度约 26px，受横向滚动裁剪约束。
