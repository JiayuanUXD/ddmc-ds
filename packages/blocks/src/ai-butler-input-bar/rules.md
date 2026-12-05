# AiButlerInputBar AI 饮食管家底部输入栏

## 什么时候用

放置在 `SecondaryTemplate` 的 `footer` 插槽中，为 AI 饮食管家提供快捷提问胶囊（今天吃什么 / 今日开运菜 / 商品pk 等）与拍照、语音、更多工具输入栏。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 以为能输入文字 → 楼层里没有输入框元素，只把 `placeholder`（默认「可以问我问题哦~」）渲染成文案，也没有输入事件
- `promptPress` 的载荷是 `{ id, label }`；`cameraPress`、`voicePress`、`morePress` 没有载荷
- 没绑定的事件对应位置渲染成不可交互

## 组件状态：draft

本楼层为 App 全链路页面第 3 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25704:74493`）。待设计负责人验收后转为 `stable`。
