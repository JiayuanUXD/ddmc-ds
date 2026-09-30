# 配料营养（IngredientNutrition）使用规则

参考：ddds `src/blocks/配料营养/index.tsx`（Figma 25708:143034）。


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 底层组件依赖：依赖的 IngredientBadge 处于 draft 状态；
- 转为 stable 的条件：底层 IngredientBadge 转正后，补充成分表切换与高亮食材点击交互测试并归档证据。

## 什么时候用

商品详情页核心特征楼层，展示商品配料表（支持配料干净标识及高亮食材说明点击）、多规格（每100g/每份）横滑营养成分表以及营养特征标签。

## Props 与期望的 mock 路径

| Prop | 类型 | mock 路径 | 说明 |
|------|------|------|------|
| `cleanBadge` | `string`（默认 `'配料干净'`） | `ingredient.cleanBadge` | 配料表标题右侧标识文案 |
| `ingredients` | `IngredientSegment[]`（必填，至少 1 项） | `ingredient.list` | 配料分段文字列表 |
| `tableHeader` | `string`（默认 `'项目'`） | `nutrition.header` | 营养成分表首列标题 |
| `nutrients` | `string[]`（必填，至少 1 项） | `nutrition.columns` | 营养项名称列表（支持 `\n` 换行） |
| `specs` | `NutritionSpec[]`（必填，至少 1 项） | `nutrition.specs` | 规格列表与对应行数据 |
| `currentSpec` | `string`（可选） | `nutrition.current` | 初始选中的规格名，默认首个 |
| `features` | `string[]`（默认 `[]`） | `nutrition.features` | 底部营养特征标签列表 |

`IngredientSegment` 形状：
| 字段 | 类型 | 说明 |
|------|------|------|
| `text` | `string` | 配料文字 |
| `highlight` | `boolean`（可选） | 是否高亮显示并带说明图标 |

`NutritionSpec` 形状：
| 字段 | 类型 | 说明 |
|------|------|------|
| `name` | `string` | 规格名（如 "每100g"、"每份"） |
| `rows` | `NutritionRow[]` | 表格行列表 |

`NutritionRow` 形状：
| 字段 | 类型 | 说明 |
|------|------|------|
| `name` | `string` | 行名（如 "每100g"、"NRV%"） |
| `values` | `string[]` | 与营养项一一对应的值 |

## 事件

| 事件 | 载荷 | 说明 |
|------|------|------|
| `specChange` | `{ spec: string }` | 切换营养成分表规格（如每100g/每份） |
| `cleanBadgePress` | `{}` | 点击配料干净标识 |
| `infoPress` | `{}` | 点击营养特征问号/说明图标 |
| `ingredientPress` | `{ ingredient: string }` | 点击高亮配料项 |

## 与 ddds 实现对比表

| ddds 源码位置（src/blocks/配料营养/index.tsx） | ddds 原实现 | ddmc-ds 新实现 | 差异与决策理由 |
|---------------------------------------------|------------|----------------|--------------|
| 第 11 行 `卡底` | 手写近似 token `dark.black4` | `vars.ingredientNutrition.cardBg`（#FAFAFC） | 精确还原 Figma 卡片底色 |
| 第 14 行 `切换底` | 手写近似 token `dark.black4` | `vars.ingredientNutrition.switcherBg`（#F8F8F9） | 精确还原 Figma 规格切换器底色 |
| 第 17 行 `首列分隔` | `dark.black4` | `vars.color.border.subtle` | 语义化描边变量 |
| 第 48 行 `padding: 首列 ? '0 11px 9px 10px' : ...` | 内联硬编码 `11px` | `vars.ingredientNutrition.tableFirstColPaddingRight` | 严格消除硬编码长度 |
| 第 49 行 `borderRight: 0.6px solid ...` | 内联硬编码 `0.6px` | `vars.ingredientNutrition.firstColBorderWidth` | 严格消除硬编码边框宽 |
| 第 67 行 `borderRadius: 13` | 内联硬编码 `13` | `vars.ingredientNutrition.switcherRadius` | 结构化圆角变量 |
| 第 72 行 `borderRadius: on ? 14 : 4` | 内联硬编码 `14` | `vars.ingredientNutrition.switcherActiveRadius` | 结构化圆角变量 |
| 第 85 行 渐隐遮罩 `width: 40`, `linear-gradient` | 内联渐变与 40 宽度 | `vars.ingredientNutrition.tableFadeWidth` + `vars.ingredientNutrition.rightFadeGradient` | 结构化渐变变量 |
| 第 99 行 `<配料标识 文案={...} />` | ddds 独立私有组件 | 复用 `@ddmc-ds/biz` 的 `<IngredientBadge />` | 业务组件下沉复用 |
| 第 125 行 勾图标 | `./assets/勾.svg` | `./assets/check.svg` | 英文规范化重命名 |

## 触控热区

配料表和营养成分表里的可点片段是连续文本中的行内目标（含行内放大镜），高度受行高约束。这是 WCAG 2.5.5 的 Inline 例外，不挂 `hit-area-*`。
