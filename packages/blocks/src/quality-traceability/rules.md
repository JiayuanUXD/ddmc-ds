# 品控溯源（QualityTraceability）使用规则

参考：Figma AJikPirZmrpaP59L6Gqhnn 25708:142952。


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 示例与状态覆盖：需补充多步骤溯源流程与图文分支示例；
- 视觉证据：历史对照表（`docs/superpowers/reports/2026-09-29-phase4-5-evidence/`） §3.9 共 9 行，全部一致（接手整修 A 改正步骤文案行高后），`verify-table.mjs` 0 失败（证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/`）；
- 转为 stable 的条件：补齐交互与可访问性审查，归档全量测试证据。

## 什么时候用

商品详情页品控安心溯源展示楼层，位于常见问题或营养成分楼层之后，展示商品直采直达的严格品控流程，增强用户购买信任度。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `steps` 传空数组 → 不合法（至少 1 步）；`title` 默认「叮咚品控 安心溯源」
- `press` 没有载荷，没绑定时整块渲染成不可交互

## Props 与期望的 mock 路径

| Prop | 类型 | mock 路径 | 说明 |
|------|------|------|------|
| `title` | `string`（默认 `'叮咚品控 安心溯源'`） | `qualityTraceability.title` | 卡片标题艺术字 |
| `steps` | `string[]`（必填，至少 1 项） | `qualityTraceability.steps` | 流程步骤节点列表，通常为 5 步 |

## 事件

| 事件 | 载荷 | 说明 |
|------|------|------|
| `press` | 无 | 点击品控溯源卡片跳转查看品控报告或溯源详情 |

## 实现说明

| 部位 | 本仓库实现 | 说明 |
|---|---|---|
| 卡片底 | `vars.qualityTraceability.cardBgGradient1/2` | 两层渐变叠加，登记为组件值 |
| 标题渐变 | `vars.qualityTraceability.titleGradientOverlay/Base` | 登记为组件值 |
| 虚线 | `vars.qualityTraceability.timelineLineHeight/Opacity/DotColor` + `vars.space['2']/['4']` | 线高、透明度、虚线间隔都走设计变量 |
| 盾牌 | 外框尺寸 `shield-width/height`，各层位置在 `assets/layers.ts` 百分比 inset（P3-R20） | 图层坐标不登记成逐层设计变量 |
| 外卡 | `vars.size['0-5']` + `vars.space['14']` + `vars.space['9']` + `vars.space['12']` | 内阴影与内边距走空间刻度 |
| 标题字 | `vars.qualityTraceability.titleText` + `titleTextLetterSpacing` | 复合排版变量 |
| 时间轴圆点 | `vars.qualityTraceability.timelineDotSize` + `vars.qualityTraceability.timelineDotColor` | 设计变量驱动节点样式 |
| 步骤文案 | `vars.text.paragraph['12']`（12/16/400）+ `vars.color.text.secondary` | 接手整修 A 由 `text.standard.12` 的 12/14 改为 12/16（对照表 §3.9，计算样式用例 `packages/blocks/test/browser/restore.test.tsx`「建议修复 2」） |
