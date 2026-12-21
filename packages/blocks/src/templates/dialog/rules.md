# 居中弹窗骨架（dialog）使用规则

契约名 `DialogTemplate`，注册表键与 `data-ddmc-template` 取值均为 `dialog`。参考设计稿「首页-弹窗」（Figma AJikPirZmrpaP59L6Gqhnn 25699:19402）、「首页-弹窗2」（25699:19417）、「首页-公告」（25704:75462）。

## 组件状态：draft

- 草稿原因：为首页居中营销弹窗、商品网格弹窗与公告通知新建的浮层骨架，尚缺逐项视觉对照表与独立键盘焦点陷阱单测。
- 转稳定条件：补齐逐项视觉对照表、焦点陷阱与 Escape 关闭交互测试，经设计负责人批准。

## 什么时候用

页面配置里需要以居中弹窗形式呈现的浮层（`overlays.<name>.template.type` 填 `dialog`），如活动弹窗、公告通知弹窗。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 把整页内容放进去 → 只给居中弹窗用（活动弹窗、公告通知弹窗），`overlays.<name>.template.type` 填 `dialog`；半屏面板用 `sheet`
- `showCloseBelow`、`maskClosable` 都默认 `true`：不想要卡片下方的关闭钮、不想点遮罩关闭，要显式写 `false`
- 插槽只有 `content`，没有 `header`、`footer`

## 插槽

| 插槽 | 说明 |
|---|---|
| `content` | 弹窗居中卡片内容 |

## Props

| Prop | 类型 | 说明 |
|---|---|---|
| `showCloseBelow` | `boolean`（默认 `true`） | 卡片正下方显示圆形关闭按钮 |
| `maskClosable` | `boolean`（默认 `true`） | 点击遮罩关闭浮层 |

`appearance: coupon` 仅用于 Figma usBvCSYldbv2uJ3lINQbgm 6233:8524 的首页券弹窗：70% 局部遮罩，内容宽 326，以内容自身中线居中，关闭按钮保持 44 热区、24 可视直径。默认弹窗外观不变。

券弹窗关闭按钮复用 Icon 的 Coupon Close 原稿素材，44px热区内保留24px名义图标框及含阴影的源画布，不再将 Sheet Close 与描边圆圈拼接。
