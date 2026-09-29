# HomeBanner 首页横幅广告


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 示例与状态覆盖：需补充多种尺寸与宽高比下的示例与截图基准；
- 转为 stable 的条件：归档阶段性任务测试证据，并通过全量视觉回归审查。

## 视觉与实现对照

| 属性 / 区域 | ddds 原始位置 | ddmc-ds 设计变量 / 组件 | 取值 / 还原说明 | 是否一致 |
|---|---|---|---|---|
| 横向边距 | `src/blocks/Banner/index.tsx:9` | `vars.space['9']` | `9px` 左右留白 | 一致 |
| 顶部间距 | `src/blocks/Banner/index.tsx:9` | `vars.space['12']` | `12px` 上方外边距 | 一致 |
| 圆角 | `src/blocks/Banner/index.tsx:10` | `vars.radius['9']` | `9px` 圆角 | 一致 |
| 点击容器 | `src/blocks/Banner/index.tsx:10` | `<OptionalPressable />` | 规范化可交互目标，防假交互 | 一致 |

## 事件交互

- `bannerPress`: 点击 Banner 触发，携带 `{ index: number }`
