# HomeIconGrid 首页金刚位楼层


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 底层组件依赖：依赖的 IconGrid 处于 draft 状态；
- 视觉证据：历史对照表（`docs/superpowers/reports/2026-09-29-phase4-5-evidence/`） §3.3 共 6 行，全部一致（接手整修 A 改正楼层背景渐变后），`verify-table.mjs` 0 失败（证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/`）；
- 转为 stable 的条件：底层 IconGrid 转正后，归档楼层全量事件与多页切换测试证据。

## 什么时候用

首页的核心品类金刚位：5 列多行宫格，带分页指示器、大小图标和角标。放在首页 `content` 里，位于 `HomeFeatures` 之后、`HomeBanner` 之前。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `items` 传空数组 → 不合法（至少 1 项）；传入 `pages` 时支持多屏横向滑动，默认第 1 屏第 3 行及第 2 屏全部使用小图标（38px）
- 图标尺寸只有两档：`small: true` 是 38，否则是 48（多屏模式下未显式设置时按行/屏自动应用）
- `columns` 默认 5、`activePage` 默认 0、`totalPages` 默认 1，这三个原样传给底层网格；`itemPress` 的载荷由底层网格给出，原样透传

## 视觉与实现对照

| 属性 / 区域 | ddmc-ds 设计变量 / 组件 | 取值 / 还原说明 | 说明 |
|---|---|---|---|
| 楼层顶部渐变背景 | `vars.iconGrid.blockBgGradient` | `linear-gradient(180deg, #FFFFFF 0%, #F5F5F5 100%)`（`light.white` → `dark.black4`） | 接手整修 A 把组件值终点由 #FAFAFC 改为 #F5F5F5（对照表 §3.3，计算样式用例 `packages/blocks/test/browser/restore.test.tsx`「建议修复 1」） |
| 顶部圆角 | `vars.radius['12']` | 顶左/顶右 12px 圆角 |  |
| 顶部外边距 | `vars.space['9']` | `9px` 上方外边距 |  |
| 金刚位核心组件 | `<IconGrid />` (`@ddmc-ds/biz`) | 5 列宫格、角标、大/小图标、分页指示器 |  |

## 事件交互

- `itemPress`: 点击某个金刚位入口触发，携带 `{ id: string, label: string }`
