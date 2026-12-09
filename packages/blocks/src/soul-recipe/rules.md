# 灵魂菜谱（SoulRecipe）使用规则

参考：Figma AJikPirZmrpaP59L6Gqhnn 25708:143149。


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 示例与状态覆盖：需补充多卡片横滑与不同食材配图的截图基准；
- 视觉证据：历史对照表（`docs/superpowers/reports/2026-09-29-phase4-5-evidence/`） §3.10 共 16 行（一致 15、偏差 1：封面字族未还原），`verify-table.mjs` 0 失败（证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/`）；
- 转为 stable 的条件：补齐菜谱点击交互测试，归档全量测试证据；封面字族偏差由设计负责人认可。

## 什么时候用

商品详情页推荐做法/灵魂菜谱楼层，位于商品评价区或品控溯源之后，展示搭配该主食材的美味菜谱列表，支持横向滑动查看多张菜谱卡片。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `recipes` 传空数组 → 不合法（至少 1 项）；`title` 默认「灵魂菜谱」
- `recipePress` 的载荷是 `{ title, index }`（菜谱名和序号），没有 id
- `cookCount`、`duration` 可传数字或字符串，`duration` 的单位是分钟，不要自己拼「分钟」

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

## 实现说明

| 部位 | 本仓库实现 | 说明 |
|---|---|---|
| 封面压暗 | `vars.soulRecipe.coverDimGradient` | 登记为组件值 |
| 食材条底 | `vars.soulRecipe.ingredientBarGradient` | 登记为组件值 |
| 引语阴影 | `vars.soulRecipe.quoteTextShadow` | 登记为组件值 |
| 封面文字阴影 | `vars.soulRecipe.coverTextShadow` | 登记为组件值 |
| 结构数值 | `vars.soulRecipe.cardWidth/coverHeight/coverTextTop/playIconSize` | 结构化尺寸变量 |
| 食材图描边 | `vars.soulRecipe.imageBorderWidth` + `vars.soulRecipe.imageStroke`（#FFEAD3） | 组件值，不用近似的 `accentGold.hover` |
| 芯片颜色 | `vars.soulRecipe.chipBg`（#FFDBB4）+ `vars.soulRecipe.chipLabelText`（#763900） | 组件值，不用近似的 `accentOrange.opacity30` / `accentGold.brown1` |
| 封面文字 | `vars.soulRecipe.coverText`（24/28/600，接手整修 A 新增组件值）+ 基础字族 | 接手整修 A 字重由 500 改为 600；**字族未还原**：`zihunbudingti`（字魂布丁体）本仓库没有字体文件，按约束不引入新字体，沿用基础字族——对照表 §3.10 保留这一条偏差，待设计负责人认可 |
| 引语颜色 | `vars.soulRecipe.descriptionText`（#FFF4CB） | 组件值，不用近似的 `accentGoldMember.gold4` |
