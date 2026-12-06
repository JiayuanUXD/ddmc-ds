# AiButlerChat AI 饮食管家对话流

## 什么时候用

AI 饮食管家页面的主体对话流，包含顶部导航栏、每日天气与健康饮食小知识卡片、用户提问气泡与 AI 推荐回复卡片。搭配 `SecondaryTemplate`（`header: "none"`，`statusBarTheme: "dark"`）使用。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `dateText`、`weatherMain`、`weatherRange`、`alertLead`、`alertBody`、`tipHeading`、`tips`、`userQuestion`、`aiReply`、`aiFollowUp` 没有默认值，是必填
- 想放多轮对话 → 只渲染一问一答（`userQuestion`、`aiReply`），没有追加消息、流式输出的参数
- `feedbackPress` 的载荷是 `{ action }`：朗读、复制、点踩、点赞分别是 `speak`、`copy`、`dislike`、`like`，底部分享是 `share`
- `back`、`cartPress` 没有载荷

## 组件状态：draft

本楼层为 App 全链路页面第 3 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25704:74493`）。待设计负责人验收后转为 `stable`。
