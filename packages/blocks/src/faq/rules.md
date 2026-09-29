# 常见问题（Faq）使用规则

参考：ddds `src/blocks/常见问题/index.tsx`（Figma 25708:143133）。


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 示例与状态覆盖：需补充空态与长文本问答变体示例；
- 转为 stable 的条件：补齐展开/收起键盘与点击测试，归档全量测试证据。

## 什么时候用

商品详情页常见问题展示楼层，位于商品评价区之后，汇总展示高频咨询的问题与精选回答，整卡可点击查看问答列表。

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

## 与 ddds 实现对比表

| ddds 源码位置（src/blocks/常见问题/index.tsx） | ddds 原实现 | ddmc-ds 新实现 | 差异与决策理由 |
|---------------------------------------------|------------|----------------|--------------|
| 第 8 行 `卡底` | `dark.black4`（近似替代 #FAFAFC） | `vars.faq.cardBg`（精确值 #FAFAFC） | 恢复设计稿精确卡底色，Token 变量化 |
| 第 10 行 `答标签底` | `accentGreen2.hover`（近似替代 #2EB057） | `vars.faq.answerTagBg`（精确值 #2EB057） | 恢复设计稿专属答标绿底，Token 变量化 |
| 第 12-15 行 `小标签` | 手写 16×16、圆角 4、10/12px medium | `vars.size['16']` + `vars.radius['4']` + `vars.text.header['10']` | 零硬编码，排版 token 规范化 |
| 第 25-26 行 外卡 | 硬编码 `onClick={() => ctx.emit('点击')}` | `OptionalPressable` + `ctx.handler('press')` | 符合 P1-R11，未绑定事件时不冒充可交互按钮 |
| 第 28-33 行 标题行 | 16/18px 与 12/14px 硬编码 | `vars.text.header['16']` + `vars.text.standard['12']` | 语义化排版变量 |
| 第 37 行 问题文本 | 14/16px medium 文字 | `vars.text.header['14']` | 语义化标题排版变量 |
| 第 40-42 行 回答文本与对齐 | `padding: 3.5px 0`，14/22px 正文 | `vars.faq.answerTagPaddingY` + `vars.text.paragraph['14Loose']` | 严格消除 3.5px 裸长度，采用宽松正文变量 |
