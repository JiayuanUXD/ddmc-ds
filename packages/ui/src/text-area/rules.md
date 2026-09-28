# 多行输入（TextArea）使用规则

> ddds 没有现成的 TextArea 组件（CLAUDE.md 组件索引里没有这一项）。视觉参考 Figma「备注」屏
> （UI-Kits 文件 `AJikPirZmrpaP59L6Gqhnn`，node `25720:189511`「右侧操作/国际版」容器与
> `25720:189513`/`25720:189514` 字数统计文字节点，几何来自
> `.superpowers/material/2026-09-23-figma-dumps/fig.xml` 的 `get_metadata` 结构性导出——只有
> 位置/尺寸，不含颜色/字体/圆角，见下方「决策」）。

## 什么时候用

需要收集用户多行文字输入时使用：订单备注、评价内容等；尤其是需要显示字数上限的场景。

## 什么时候不用

- 单行输入（门牌号、搜索关键词） → 用 `Input`

## 关键 Props

- `value` / `defaultValue` / `onChange?`：受控/非受控，`onChange({ value })` 对象参数，可选，与 `Input` 同一套约定（CONVENTIONS.md §1/§3）
- `placeholder`：占位文字，`text-tertiary`
- `disabled`：禁用态，原生 `disabled`，不显示清除按钮，整体 `opacity-disabled`
- `maxLength`：转发为原生 `maxlength`
- `showCount`：**必须配合 `maxLength` 才会渲染字数统计**（`n/max`）；只传 `showCount` 不传 `maxLength` 不会渲染任何东西——task-13-rulings.md 13a 裁决 4 只要求"`showCount` 配合 `maxLength` 渲染 n/max"，没有分母时没有可展示的统计
- `aria-label` / `id`：至少传一个，规则与 `Input` 相同

## 决策：内边距与最小高度

Figma「备注」屏输入框节点 `25720:189511`（354×80，占位文字容器）：
- 占位文字节点 `25720:189512` 位于 `x=9,y=9`（相对父容器）→ 左、上内边距 9px
- 字数统计行 `25720:189513`（`x=9,y=60,w=336,h=14`）内的文字节点 `25720:189514` 在 `x=301,w=35`
  → 绝对右边距 `354-(9+301+35)=9`px → 右内边距同为 9px
- 下内边距没有独立证据（字数统计行底部到容器底部的几何差是 6px，不是 9px，但这更可能是 Figma 文字
  节点包含的行距余量，不是一个独立设计的下内边距——本组件统一取 9px（`space.9`），与左/上/右三边
  一致，视觉上对称
- 容器高度 80px 不在通用尺寸阶梯（0-72px）范围内，登记为组件值 `text-area.min-height`
  （`packages/tokens/src/component/text-area.json`）

**背景色/圆角有 ddds 依据（不是 Figma；来自 `Dialog` 输入类结构切换前的实现）**：`get_metadata`
（fig.xml 的导出方式）确实只给位置/尺寸，不含填充/描边/圆角（工具能力边界，见 `Input` rules.md
同一段说明）；census/material 目录下也没有这个屏幕更丰富的 `get_design_context` 记录，本任务也
验证过 Figma 桌面应用连接不可用（"active tab 不是设计文件"）。但 ddds
`~/App/ddds/src/components/弹窗/弹窗.tsx:212-214` 的输入类结构包裹层写了
`backgroundColor: dark.black4`（第 212 行）+ `borderRadius: 6`（第 213 行）：`dark.black4`
（`~/App/ddds/src/tokens/colors.ts:24`）是 `#F5F5F5`，精确等于本仓库 `color.bg.page`（血缘见
`packages/tokens/src/primitive/color.json:4-13`，`$description` 写明"旧仓库 dark.black4
(#F5F5F5)"）；`borderRadius: 6` 精确等于 `rounded-6`。沿用 `Input`（`type="text"`）同款处理：
`bg-page`+`rounded-6`，是 ddds 这处输入类结构本身的取值，不是没有依据的临时样式（下内边距的对称
假设见上方，是另一件独立的事，不受这次修正影响）。

## 决策：清除按钮位置（右上角）

`Input` 单行场景下清除按钮天然贴右侧垂直居中；`TextArea` 多行没有这个基准位置，且右下角已经被字数
统计占用，因此固定在**右上角**（`absolute right-0 top-0`，与容器 9px 内边距对齐，不额外偏移）——
没有 ddds/Figma 证据支撑这个具体位置（ddds 没有对应组件，Figma「备注」屏的 Trash can 图标是删除
"送达时间"这个建议标签、不是清空整个输入框，语义不同，见下方「决策：备注屏的 Trash can 不是这个
清除按钮的证据」），是本组件按通用输入框惯例（清除按钮贴靠文字容器一角）做出的实现决策。为避免
遮挡长文本，`textarea` 在清除按钮出现时额外获得 `paddingRight: size.24`，让文字换行时不会跑到
图标下面。

## 决策：触控热区扩展但不改变视觉（Track B：CONVENTIONS.md §8，与 Input 同一套机制）

清除按钮视觉上是裸 16px 图标，低于 `size.touch.min`（44px）。清除按钮本身已经是
`position: absolute`（角落定位用），因此只叠加 `hit-area-min` 工具类（不额外加 `relative`——
宿主已经是定位元素，`hit-area-min` 的 `::before` 直接以它为容纳块），四周对称扩到 44×44；容器本身
没有 `overflow: hidden`，热区可以自由探出内容区一点也不会被裁切。与 `Input` 的清除按钮共用同一个
工具类，见 `input/rules.md`「触控热区」。

## 决策：备注屏的 Trash can 不是这个清除按钮的证据

Figma「备注」屏（`25720:189519` 附近）有一个 `Trash can` 图标，紧挨着"送达时间：明天21:15-21:45"
这个建议标签文字——它是删除**一条自动生成的建议标签**，不是清空整个备注输入框的内容。两者语义不同，
本组件的清除按钮（清空 `value`）没有直接对应的 Figma 节点，是 task-13-rulings.md 13a 裁决 3 的
通用要求（"appears... typically when the value is non-empty"）落地时的实现决策，不是从这个
Trash can 节点搬运视觉。

## 决策：字数统计

- 样式：`type-standard-12`（12px/14px/regular）+ `text-tertiary`，与本仓库"次要说明文字"的既有
  用法一致（如 `select-button/SelectButton.tsx` 的 `subtitle`）；ddds/Figma 都没有这个文字样式的
  颜色依据（`get_metadata` 不含颜色），选用现有语义值而不是新增组件值。
- 位置：右下角（`self-end`），与 Figma 节点 `25720:189513` 的水平右对齐（`x=301,w=35` 贴右边缘）
  一致；垂直位置因为改用 flex 布局（textarea 用 `flex-1` 撑满剩余高度，统计行紧跟其后）而不是
  Figma 原始的"固定 y=60 绝对定位"，视觉效果一致（都在容器底部），但不是逐像素复刻绝对坐标。
- 无障碍：字数统计的 `<span>` 有一个 `useId()` 生成的 id，通过 `aria-describedby` 挂到 `textarea`
  上，屏幕阅读器读输入框时会一并读出字数统计（task-13-rulings.md 13a 裁决 4）。

## 无障碍

同 `Input`：外部 `<label htmlFor={id}>` 或 `aria-label`（至少一个）；清除按钮 `aria-label="清除"`；
字数统计通过 `aria-describedby` 关联。

## 示例

```tsx
import { TextArea } from '@ddmc-ds/ui'

// 基础用法
<TextArea placeholder="可以告诉我们您的特殊需求" aria-label="备注" value={note} onChange={({ value }) => setNote(value)} />

// 带字数统计
<TextArea showCount maxLength={50} aria-label="备注" value={note} onChange={({ value }) => setNote(value)} />
```

## 常见误用

- 只传 `showCount` 不传 `maxLength`：不会渲染字数统计（没有分母），不是 bug
- 两个 `aria-label`/`id` 都不传：清除按钮和输入框都失去无障碍名称

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 单行输入 | `Input` |
