# 消息中心头部与快捷分类（MessageCenterHeader）使用规则

> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）消息中心 `25699:25349`。

## 组件状态：draft

本楼层为全链路页面第 1 批新建草稿楼层：
- 按消息中心画板实现顶部导航、关闭/开启推送提示条、三大快捷分类入口与滚动提示条，图标与按钮全部复用 `@ddmc-ds/ui`。
- 转为 `stable` 的条件：设计负责人完成视觉与暗黑模式走查。

## 什么时候用

用于 `message-center` 页面顶部（配合 `SecondaryTemplate` 的 `header: "none"`），与 `MessageList` 组合展示。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `noticeVisible` 默认 `true` → 不想要「开启消息通知」提示条要写 `false`
- `allRead: true` → 隐藏所有分类的未读角标（不需要把每个 `unread` 改成 0）
- `categories` 默认 `[]` → 三个快捷分类整块不渲染；`tickerText` 不传不显示滚动提示
- 事件：`back`、`markAllRead`、`closeNotice`、`enableNotice`、`categoryPress`
