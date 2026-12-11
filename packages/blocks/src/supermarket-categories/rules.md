# SupermarketCategories 超市分类图标

## 组件状态：draft

- 为什么是草稿：叮咚超市页首版，选中色还是组件值
- 转为 stable 的条件：设计负责人确认选中色与图标素材；由设计负责人批准。

## 什么时候用

超市页头图下面的一级分类入口，每排 5 个、最多两排。上沿叠住头图 14。

## 视觉与实现对照

| 属性 / 区域 | 设计变量 | 取值 / 还原说明 |
|---|---|---|
| 容器 | `radius.card`、白到页面底色的渐变 | 内边距 12/9/9 |
| 图标 | `supermarket-categories.icon-size`（48） | 外框 50，选中时 2px 圆环 + 1px 留白 |
| 选中色 | `supermarket-categories.selected`（#F98024） | 与 `orange.500` 很接近，是否合并待设计负责人决定 |
| 文字 | `type-standard-12`，选中 `type-header-12` | 选中是橙底白字胶囊 |

## 事件交互

- `select`：携带 `{ id }`。没绑定时图标不可交互。
- 点图标后页面平滑滚到分类吸顶的位置（页头两级分类 + 商品流）；系统开了「减弱动态效果」时直接跳过去。

## 出处

Figma AJikPirZmrpaP59L6Gqhnn 27004:54913。
