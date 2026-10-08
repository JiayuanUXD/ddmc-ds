# HomeIconGrid 首页金刚位楼层


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 底层组件依赖：依赖的 IconGrid 处于 draft 状态；
- 转为 stable 的条件：底层 IconGrid 转正后，归档楼层全量事件与多页切换测试证据。

## 视觉与实现对照

| 属性 / 区域 | ddds 原始位置 | ddmc-ds 设计变量 / 组件 | 取值 / 还原说明 | 是否一致 |
|---|---|---|---|---|
| 楼层顶部渐变背景 | `src/blocks/金刚位区/index.tsx:24` | `vars.iconGrid.blockBgGradient` | `linear-gradient(180deg, #FFFFFF 0%, #FAFAFC 100%)` | 偏差：ddds 终点是 `dark.black4` #F5F5F5（ΔE2000 1.49），组件值描述却写来自这一行；见对照表 §3.3（接手 T14），待修复 |
| 顶部圆角 | `src/blocks/金刚位区/index.tsx:24` | `vars.radius['12']` | 顶左/顶右 12px 圆角 | 一致 |
| 顶部外边距 | `src/blocks/金刚位区/index.tsx:24` | `vars.space['9']` | `9px` 上方外边距 | 一致 |
| 金刚位核心组件 | `src/blocks/金刚位区/index.tsx:25` | `<IconGrid />` (`@ddmc-ds/biz`) | 5 列宫格、角标、大/小图标、分页指示器 | 一致 |

## 事件交互

- `itemPress`: 点击某个金刚位入口触发，携带 `{ id: string, label: string }`
