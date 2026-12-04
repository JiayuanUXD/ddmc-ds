# 常见问题（Faq）使用规则

参考：Figma AJikPirZmrpaP59L6Gqhnn 25708:143133。


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 示例与状态覆盖：需补充空态与长文本问答变体示例；
- 转为 stable 的条件：补齐展开/收起键盘与点击测试，归档全量测试证据。

## 什么时候用

商品详情页常见问题展示楼层，位于商品评价区之后，汇总展示高频咨询的问题与精选回答，整卡可点击查看问答列表。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 以为 `totalCount` 是楼层统计出来的 → 它只是显示用的总数（显示成「(N)」），楼层只展示一条精选问答（`faq`，含 `question`、`answer`）
- `press` 点的是整张卡片，没有载荷；没绑定时整卡不可交互

## Props 与期望的 mock 路径

| Prop | 类型 | mock 路径 | 说明 |
|------|------|------|------|
| `totalCount` | `number`（必填） | `faq.totalCount` | 问题总数，如 6 |
| `faq` | `FaqItem`（必填） | `faq.item` | 精选问答内容 |

`FaqItem` 形状：
| 字段 | 类型 | 说明 |
|------|------|------|
| `question` | `string` | 问题文案 |
| `answer` | `string` | 回答文案 |

## 事件

| 事件 | 载荷 | 说明 |
|------|------|------|
| `press` | 无 | 点击整卡跳转查看更多常见问题 |

## 实现说明

| 部位 | 本仓库实现 | 说明 |
|---|---|---|
| 卡底 | `vars.faq.cardBg`（#FAFAFC） | 组件值，不用近似的 `dark.black4` |
| 「答」标签底 | `vars.faq.answerTagBg`（#2EB057） | 组件值，不用近似的 `accentGreen2.hover` |
| 小标签 | `vars.size['16']` + `vars.radius['4']` + `vars.text.header['10']` | 尺寸、圆角、排版都走设计变量 |
| 外卡 | `OptionalPressable` + `ctx.handler('press')` | 符合 P1-R11，未绑定事件时不冒充可交互按钮 |
| 标题行 | `vars.text.header['16']` + `vars.text.standard['12']` | 语义化排版变量 |
| 问题文本 | `vars.text.header['14']` | 语义化标题排版变量 |
| 回答文本与对齐 | `vars.faq.answerTagPaddingY` + `vars.text.paragraph['14Loose']` | 3.5px 内边距登记为组件值，正文用宽松段落变量 |
