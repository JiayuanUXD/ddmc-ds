# ReviewFilterHeader 商品评价页头与筛选

## 什么时候用

商品评价页顶部标题栏与多行筛选标签条，用于按「综合 / 有图 / 最新 / 好评 / 高频评价词」筛选下方评价列表。配合 `SecondaryTemplate`（`header: "none"`）使用。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 以为点标签后评价列表会自己切 → 这里只发 `filterChange`（`{ id }`），选中态由页面改 `activeFilter`（默认 `all`）；列表在 ReviewFeedList，两边的 `activeFilter` 要一起改
- `count` 是字符串（如 `200`、`5000+`），不传就不显示数量；`back` 没有载荷

## 组件状态：draft

本楼层为 App 全链路页面第 2 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25708:150505`）。待设计负责人验收后转为 `stable`。
