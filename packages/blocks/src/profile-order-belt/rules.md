# 订单状态金刚区（ProfileOrderBelt）设计与实现规范

## 1. 结构与排版
- 白色圆角卡片，顶部展示标题与「全部订单」入口，下方等间距排列 5 个履约状态。
- 每个状态项包含 24px 图标、可选的小红点/数字角标与描述文字。

## 2. 状态与交互
- 点击状态项触发 `orderStatusPress`，传递 `{ key, label }`。
- 点击查看全部触发 `allOrdersPress`。

## 3. 变量约束
- 背景使用 `vars.color.bg.card`。
- 图标尺寸固定使用 24px。
- 文本使用 `type-header-16 text-primary` 与 `type-standard-12 text-secondary`。
- 间距统一使用 `vars.space` 变量。

## 触控热区

「全部订单」用 `hit-area-min-y`。它右边紧挨 5 个订单状态入口，热区右下角会被相邻目标抢走（CONVENTIONS §8.3）。探针允许这 1 个落点。
