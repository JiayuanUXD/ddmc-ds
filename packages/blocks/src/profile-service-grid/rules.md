# 常用服务网格（ProfileServiceGrid）设计与实现规范

## 1. 结构与排版
- 白色圆角卡片，内部以 4 列网格（九宫格形式）排列常用工具与服务入口。
- 每个网格项居中对齐，展示 24px 图标、服务标题与可选的提示小标签（如优惠券张数）。

## 2. 状态与交互
- 点击服务项触发 `itemPress` 事件，传递 `{ id, label }`。

## 3. 变量约束
- 背景使用 `vars.color.bg.card`。
- 图标尺寸固定使用 24px。
- 文本使用 `type-header-16 text-primary`、`type-standard-12 text-secondary`、`type-standard-10 text-price`。
- 尺寸间距统一使用 `vars.space` 变量。
