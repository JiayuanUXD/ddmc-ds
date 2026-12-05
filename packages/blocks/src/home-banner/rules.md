# HomeBanner 首页横幅广告


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 示例与状态覆盖：需补充多种尺寸与宽高比下的示例与截图基准；
- 转为 stable 的条件：归档阶段性任务测试证据，并通过全量视觉回归审查。

## 什么时候用

首页的横幅广告：一张图片（`image` 加 `alt`），点击跳转营销活动（`bannerPress`）。放在首页 `content` 里，位于 `HomeIconGrid` 之后、`HomeTodayFrenzy` 之前。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 想放多张轮播图 → 只有一张 `image`，不是轮播；`bannerPress` 的载荷固定是 `{ index: 0 }`
- `alt` 不传默认「活动 Banner」，建议按图的内容写；没绑定 `bannerPress` 时渲染成不可交互

## 视觉与实现对照

| 属性 / 区域 | ddmc-ds 设计变量 / 组件 | 取值 / 还原说明 |
|---|---|---|
| 横向边距 | `vars.space['9']` | `9px` 左右留白 |
| 顶部间距 | `vars.space['12']` | `12px` 上方外边距 |
| 圆角 | `vars.radius['9']` | `9px` 圆角 |
| 点击容器 | `<OptionalPressable />` | 规范化可交互目标，防假交互 |

## 事件交互

- `bannerPress`: 点击 Banner 触发，携带 `{ index: number }`
