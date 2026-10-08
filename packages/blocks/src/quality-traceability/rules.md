# 品控溯源（QualityTraceability）使用规则

参考：ddds `src/blocks/品控溯源/index.tsx`（Figma 25708:142952）。


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 示例与状态覆盖：需补充多步骤溯源流程与图文分支示例；
- 视觉证据：对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §3.9 共 9 行，全部一致（接手整修 A 改正步骤文案行高后），`verify-table.mjs` 0 失败（证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/`）；
- 转为 stable 的条件：补齐交互与可访问性审查，归档全量测试证据。

## 什么时候用

商品详情页品控安心溯源展示楼层，位于常见问题或营养成分楼层之后，展示商品直采直达的严格品控流程，增强用户购买信任度。

## Props 与期望的 mock 路径

| Prop | 类型 | mock 路径 | 说明 |
|------|------|------|------|
| `title` | `string`（默认 `'叮咚品控 安心溯源'`） | `qualityTraceability.title` | 卡片标题艺术字 |
| `steps` | `string[]`（必填，至少 1 项） | `qualityTraceability.steps` | 流程步骤节点列表，通常为 5 步 |

## 事件

| 事件 | 载荷 | 说明 |
|------|------|------|
| `press` | 无 | 点击品控溯源卡片跳转查看品控报告或溯源详情 |

## 与 ddds 实现对比表

| ddds 源码位置（src/blocks/品控溯源/index.tsx） | ddds 原实现 | ddmc-ds 新实现 | 差异与决策理由 |
|---------------------------------------------|------------|----------------|--------------|
| 第 16 行 `卡片底` | 手写两层 linear-gradient 叠加（rgba(255,255,255,0.4) + -88.62deg 浅绿） | `vars.qualityTraceability.cardBgGradient1/2` | Token 变量化 |
| 第 19 行 `标题渐变` | 手写黑 60% 叠加深绿渐变（rgba(0,0,0,0.6) + 90deg 深绿） | `vars.qualityTraceability.titleGradientOverlay/Base` | Token 变量化 |
| 第 24 行 `虚线` | 手写 `0.5px`、`0.6` 透明度、`2px/4px` 虚线渐变 | `vars.qualityTraceability.timelineLineHeight/Opacity/DotColor` + `vars.space['2']/['4']` | 零硬编码，严格遵循 Token 规范 |
| 第 35-50 行 `盾牌` | 手写 1.13、13.5、15.75、8.682 等数十处数值 | 外框尺寸 `shield-width/height`，各层位置在 `assets/layers.ts` 百分比 inset（P3-R20） | 图层坐标不登记成逐层设计变量 |
| 第 60-63 行 外卡 | 硬编码内阴影 0.5px 与 padding 14px 9px 12px | `vars.size['0-5']` + `vars.space['14']` + `vars.space.card.padding` + `vars.space['12']` | 结构化空间尺度 |
| 第 67-68 行 标题字 | 13/18px bold 字间距 0.6px | `vars.qualityTraceability.titleText` + `titleTextLetterSpacing` | 复合排版变量完整还原 |
| 第 79 行 时间轴圆点 | 5×5 圆点、accentGreen.hover 色 | `vars.qualityTraceability.timelineDotSize` + `vars.qualityTraceability.timelineDotColor` | 设计变量驱动节点样式 |
| 第 82 行 步骤文案 | 12/16px 居中文字 | `vars.text.paragraph['12']`（12/16/400）+ `vars.color.text.secondary` | 一致（接手整修 A 由 `text.standard.12` 的 12/14 改为 12/16；对照表 §3.9，计算样式用例 `packages/blocks/test/browser/ddds-restore.test.tsx`「建议修复 2」） |
