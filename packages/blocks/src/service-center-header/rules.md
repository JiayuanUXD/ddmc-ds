# ServiceCenterHeader 客服中心页头与快捷服务

## 什么时候用

联系客服页顶部的个性化问候区、客服卡通形象插画及 4×2 快捷自助工具入口，支持普通用户（清新绿）与绿卡会员（暖金色）两套主题。搭配 `SecondaryTemplate`（`header: "none"`）使用。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `greeting`、`mascotImage` 没有默认值，是必填；`subtitle` 默认「叮咚客服为您服务」
- `theme` 默认 `regular`，要和 ServiceCenterBody、ServiceCenterFooter 的 `theme` 一致
- `toolPress` 的载荷是 `{ id }`；`back` 没有载荷

## 组件状态：draft

本楼层为 App 全链路页面第 2 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25708:163111` 与 `25708:163275`）。待设计负责人验收后转为 `stable`。
