# ServiceCenterFooter 客服中心底部栏

## 什么时候用

放置在 `SecondaryTemplate` 的 `footer` 插槽中，作为联系客服页底部固定的「热线 + 在线客服」入口，支持普通用户（品牌绿 + 未读角标）与绿卡会员（暖金渐变专属客服）两种样式。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `theme` 默认 `regular`；ServiceCenterHeader、ServiceCenterBody、ServiceCenterFooter 各有一个 `theme`（`regular`、`member`），要传一致
- `unreadText` 不传 → 不显示未读气泡；`hotlinePress`、`chatPress` 没有载荷

## 组件状态：draft

本楼层为 App 全链路页面第 2 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25708:163111` 与 `25708:163275`）。待设计负责人验收后转为 `stable`。
