# 灵魂菜谱（SoulRecipe）使用规则

参考：ddds `src/blocks/灵魂菜谱/index.tsx`（Figma 25708:143149）。


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 示例与状态覆盖：需补充多卡片横滑与不同食材配图的截图基准；
- 视觉证据：对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §3.10 共 16 行（一致 15、偏差 1：封面字族未还原），`verify-table.mjs` 0 失败（证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/`）；
- 转为 stable 的条件：补齐菜谱点击交互测试，归档全量测试证据；封面字族偏差由设计负责人认可。

## 什么时候用

商品详情页推荐做法/灵魂菜谱楼层，位于商品评价区或品控溯源之后，展示搭配该主食材的美味菜谱列表，支持横向滑动查看多张菜谱卡片。

## Props 与期望的 mock 路径

| Prop | 类型 | mock 路径 | 说明 |
|------|------|------|------|
| `title` | `string`（默认 `'灵魂菜谱'`） | `recipe.title` | 楼层标题 |
| `recipes` | `Recipe[]`（必填，至少 1 项） | `recipe.list` | 菜谱卡片列表 |

`Recipe` 形状：
| 字段 | 类型 | 说明 |
|------|------|------|
| `cover` | `string` | 封面图片 URL |
| `coverText` | `string`（可选） | 封面艺术字文案，如 "清甜润燥" |
| `hasVideo` | `boolean`（默认 `false`） | 是否显示视频播放标识 |
| `ingredientImage` | `string`（可选） | 灵魂食材小图 URL |
| `ingredientTag` | `string`（可选） | 灵魂食材标签文案，如 "灵魂食材" |
| `quote` | `string`（可选） | 菜谱引语金句，如 "秋冬喝一碗，暖胃又润燥" |
| `title` | `string` | 菜谱标题，如 "白萝卜排骨养生汤" |
| `cookCount` | `number \| string` | 跟做人数，如 2380 |
| `duration` | `number \| string` | 烹饪时长（分钟），如 45 |
| `difficulty` | `string` | 烹饪难度，如 "简单" |
| `authorAvatar` | `string`（可选） | 创作者头像 URL |
| `authorName` | `string` | 创作者昵称 |

## 事件

| 事件 | 载荷 | 说明 |
|------|------|------|
| `recipePress` | `{ title: string, index: number }` | 点击某张菜谱卡片触发跳转 |

## 与 ddds 实现对比表

| ddds 源码位置（src/blocks/灵魂菜谱/index.tsx） | ddds 原实现 | ddmc-ds 新实现 | 差异与决策理由 |
|---------------------------------------------|------------|----------------|--------------|
| 第 11 行 `封面压暗` | 手写 linear-gradient 压暗 | `vars.soulRecipe.coverDimGradient` | Token 变量化 |
| 第 12 行 `食材条底` | 手写 80.56deg 黑色渐变 | `vars.soulRecipe.ingredientBarGradient` | Token 变量化 |
| 第 13 行 `引语阴影` | 手写 `0 0 4px rgba(0,0,0,0.3)` | `vars.soulRecipe.quoteTextShadow` | Token 变量化 |
| 第 14 行 `封面文字阴影` | 手写 `0 2px 0 rgb(193,69,0)` | `vars.soulRecipe.coverTextShadow` | Token 变量化 |
| 第 45-54 行 结构数值 | 手写 306 宽、230 高、top 98、28.5 图标 | `vars.soulRecipe.cardWidth/coverHeight/coverTextTop/playIconSize` | 结构化空间尺寸变量 |
| 第 59 行 食材图描边 | 手写 0.6px 及近似 token `accentGold.hover` | `vars.soulRecipe.imageBorderWidth` + `vars.soulRecipe.imageStroke`（精确值 #FFEAD3） | 精确还原设计稿描边色 |
| 第 63 行 芯片颜色 | 近似色 `accentOrange.opacity30` / `accentGold.brown1` | `vars.soulRecipe.chipBg`（#FFDBB4） + `vars.soulRecipe.chipLabelText`（#763900） | 精确还原设计稿芯片颜色 |
| 第 50 行 封面文字 | `fontSize: 24, fontWeight: 600`，字族 `zihunbudingti` | `vars.soulRecipe.coverText`（24/28/600，接手整修 A 新增组件值）+ 基础字族 | 字号、字重一致（接手整修 A 由 500 改为 600）；**字族未还原**：`zihunbudingti`（字魂布丁体，ddds 第 18 行注释「无该字体时回退系统字体」）在 ddds 与本仓库都没有字体文件，按约束不引入新字体，沿用基础字族——对照表 §3.10 保留这一条偏差，待设计负责人认可 |
| 第 70 行 引语颜色 | 近似色 `accentGoldMember.gold4` | `vars.soulRecipe.descriptionText`（#FFF4CB） | 精确还原设计稿文字色 |
