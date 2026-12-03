# ProductComboSection（商详单品与搭配购买区）

设计来源：`Figma AJikPirZmrpaP59L6Gqhnn 25708:151903`（单品/搭配购买1）、`25708:151509`（单品/搭配购买2）。

## 组件状态：draft

- 草稿原因：为商品详情单品/搭配购买双态新建的业务楼层，尚缺逐项视觉对照表。
- 转稳定条件：补齐视觉对照表并经设计负责人确认。

## 什么时候用

商品详情的单品/搭配购买模块：`single` 是单品特征卡，`combo` 是搭配一键购齐清单，用 `mode` 切换。商详页放在 `ProductGallery` 之后、`ProductSummary` 之前，用变量 `showCombo` 控制显示。
