# 搜索页头部（SearchHeader）使用规则

> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）搜索-浮层页 `25708:91243`、搜索-联想页 `25708:91059`、搜索-结果页/双列商卡 `25708:91092`。

## 组件状态：draft

本楼层为全链路页面第 1 批新建草稿楼层：
- 当前按实时 Figma 画板结构与语义变量实现，复用了 `Icon`、`Badge`、`OptionalPressable` 与 `gradient.brand` 等已有设计变量。
- 「问AI」右侧「一问即答」角标暂复用 `color.status.info`，待设计负责人确认是否需要单独登记 AI 专属紫色渐变变量。
- 转为 `stable` 的条件：设计负责人完成视觉走查、确认 AI 角标色值与暗黑模式表现，并补充交互回归测试。

## 什么时候用

用于 `search` 页面顶部（配合 `SecondaryTemplate` 的 `header: "none"`），通过 `mode` 在「搜索入口/联想态（`entry`）」与「搜索结果态（`result`）」之间切换。

## 事件

- `back`：返回上一页
- `tabChange({ tab })`：切换「搜商品」与「问AI」
- `cartPress`：点击右上角购物车
- `search({ keyword })`：点击绿色「搜索」按钮
- `inputPress`：点击搜索输入区
- `clear`：点击清空按钮或结果态关键词胶囊
- `layoutToggle({ layout })`：结果态切换单双列视图
