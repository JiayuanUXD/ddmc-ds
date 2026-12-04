# QualityChannelHeader 品质之爱频道页头

## 什么时候用

品质之爱频道顶部标题栏与横向图文主题选择条（推荐 / 寻味中国 / 有机汇 / 低GI / 配料干净 / 减脂）。搭配 `SecondaryTemplate`（`header: "none"`，`statusBarTheme: "light"`）使用。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 以为点主题后选中态会自己切换 → 只发 `topicSelect`（`{ id }`），选中态由页面改 `activeTopicId`（默认 `organic`）
- `title` 不传默认「叮咚买菜 品质之爱」；`back`、`sharePress`、`cartPress` 没有载荷

## 组件状态：draft

本楼层为 App 全链路页面第 3 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25699:23339`）。待设计负责人验收后转为 `stable`。
