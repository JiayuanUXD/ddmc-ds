# 消息频道列表（MessageList）使用规则

> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）消息中心 `25699:25349`。

## 组件状态：draft

本楼层为全链路页面第 1 批新建草稿楼层：
- 还原消息中心的 6 条消息频道行，分割线用 `color.border.divider`，未读气泡用 `color.status.error`。
- 订阅消息与叮咚农场的淡紫底色暂复用 `color.status.info`，待设计负责人确认是否需要登记频道专属紫渐变变量。
- 转为 `stable` 的条件：设计负责人完成视觉与暗黑模式走查。

## 什么时候用

用于 `message-center` 页面主体，放在 `MessageCenterHeader` 下方。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `allRead: true` → 隐藏所有未读红点，不用逐条把 `unread` 改成 0
- `items` 默认 `[]`；列表只发 `itemPress`，没绑定时渲染成不可交互
