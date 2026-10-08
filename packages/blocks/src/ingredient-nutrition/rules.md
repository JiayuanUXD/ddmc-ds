# 配料营养（IngredientNutrition）使用规则

参考：ddds `src/blocks/配料营养/index.tsx`（Figma 25708:143034）。


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 底层组件依赖：依赖的 IngredientBadge 处于 draft 状态；
- 测试（接手 T4 修复轮 1）：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:165`–`:168`（`specChange` `{ spec: '每份' }`、`cleanBadgePress`、`infoPress`、`ingredientPress` `{ ingredient: '干酵母' }`），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约；
- 说明按钮的可访问名称（接手 T4 修复轮 1，评审 I-1）：营养特征最后一项后面的说明图标原来是只有图标的 `<span role="button">`，没有可访问名称（读屏只念「按钮」），键盘处理是手写的。现在改用 `OptionalPressable`（`index.tsx:347`）：绑定 `infoPress` 时是原生 `<button>`（Enter/空格由浏览器处理），没绑定时是不可交互的 `<span>`（G8）；`aria-label="营养特征说明"`。名称依据：ddds 这个图标发的事件叫「点击说明」（`src/blocks/配料营养/index.tsx:94`、`:128`），本楼层契约的事件中文名同（`ingredient-nutrition.contract.ts:66`）；它紧跟在营养特征列表之后，所以写成「营养特征说明」。上面 `:167` 按 role + 名称找它，点击与键盘各一条；
- 转为 stable 的条件：底层 IngredientBadge 转正后，补「切换规格后表格数值随之更换」的断言（四个事件的点击与键盘用例已由上面补上，原写的「高亮食材点击交互测试」即 `:168`），并归档证据。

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

营养特征列表末尾的「营养特征说明」按钮（`index.tsx` 里 `aria-label="营养特征说明"` 的 `OptionalPressable`，绑定 `infoPress` 时是原生 `<button>`）视觉 16×16，不是行内文本：接手整修 A 按 G8 给它挂 `hit-area-min`（加 `relative`），热区四周对称扩到 44×44，四周只有不可交互的营养特征文字（§8.3 允许探入纯展示元素）；`packages/blocks/test/browser/touch-targets.test.tsx` 末尾单独钉住（命中盒 ≥ 44×44、5 个探针都落在按钮上），不再靠本楼层的整楼层例外 `'*'` 放行。整楼层例外保留给配料表里的行内片段，原因补写了一句「不覆盖『营养特征说明』」（同步 `tools/governance/src/seeds-phase5.ts`，治理项 `rules.touchTargetExceptions` 按授权重新入账）。原来的记录：接手 T4 复审 `task-T4-rereview-1` Minor-2 指出例外理由对这个按钮不贴切，停放到整体评审。
