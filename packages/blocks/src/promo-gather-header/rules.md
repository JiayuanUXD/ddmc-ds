# PromoGatherHeader 满减凑单会场页头

## 什么时候用

满减/满折凑单会场顶部模块，支持收起态（单行分类滚动 + 综合/价格/时效筛选）与展开态（全部分类三列选择面板）两种形态切换。搭配 `SecondaryTemplate`（`header: "none"`，`statusBarTheme: "dark"`）使用。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 以为点分类、排序后列表会自己切 → 只发 `categorySelect`（`{ id }`）、`sortChange`（`{ sort }`，取值 `default`、`price`、`delivery`），选中态由页面改 `activeCategoryId`（默认 `all`）、`activeSort`（默认 `default`）
- 分类展开/收起 → 楼层只发 `expandToggle`，展开状态由页面改 `categoriesExpanded`（默认 `false`）
- 不传 `promoTag`、`promoText` → 默认显示「满折」「满3件立享8折，还差1件」，凑单进度要页面传真实文案；购物车角标用 `cartBadge`（Badge 数据形状）

## 组件状态：draft

本楼层为 App 全链路页面第 3 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25723:193261` 与 `25723:193474`）。待设计负责人验收后转为 `stable`。
