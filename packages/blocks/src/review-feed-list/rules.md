# ReviewFeedList 商品评价列表

## 什么时候用

商品评价页的评价信息流列表，完整呈现买家头像、绿卡与年限标识、星级、复购/品鉴官标签、多维满意度、三列晒图、官方回复及点赞互动。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `activeFilter` 默认 `all`；楼层只认两个内置筛选：`with-photo`（只留有晒图的）和 `good`（只留 4 星及以上），其他任何值（包括 ReviewFilterHeader 里自己加的筛选 id）都不过滤
- 页签在 ReviewFilterHeader，列表在这里，页面要把两边的 `activeFilter` 一起改；`likePress` 的载荷是 `{ id }`，点赞后的 `liked`、`likeText` 要页面自己改
- `isVip` 默认 `true`、`stars` 默认 5，不是绿卡会员、不是 5 星的评价要显式写

## 组件状态：draft

本楼层为 App 全链路页面第 2 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25708:150505`）。待设计负责人验收后转为 `stable`。
