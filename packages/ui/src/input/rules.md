# 输入框（Input）使用规则

> ddds 没有现成的 Input 组件（CLAUDE.md 组件索引里没有这一项），本组件的视觉是"参考"而不是"搬运"：
> `type="search"` 参考 ddds `搜索栏`（`~/App/ddds/src/components/搜索栏/搜索栏.tsx`，Figma 参考实例
> `25699:17908`）的白色圆角输入区；`type="text"`（默认）参考 Figma「备注」屏
> （UI-Kits 文件 `AJikPirZmrpaP59L6Gqhnn`，node `25720:189503`／`25720:189511`，几何来自
> `.superpowers/material/2026-09-23-figma-dumps/fig.xml` 的 `get_metadata` 结构性导出，
> 不含颜色/字体——只对内边距等布局数值有约束力，见下方「决策」）。详细取舍见下方各节。

## 什么时候用

需要收集用户单行文字输入时使用：门牌号、备注、搜索关键词等。

## 什么时候不用

- 多行文字输入（备注、评价） → 用 `TextArea`
- 只是展示不可编辑的文字/热词（如首页头图上的搜索入口熱词） → 用更高层的「搜索栏」业务组件（尚未落地），不要直接拿 `Input` 拼

## 变体选择

| 场景 | type |
|------|------|
| 弹窗输入类结构、表单字段 | `text`（默认，矩形样式） |
| 首页头图等深色/图片背景上的搜索入口 | `search`（白色圆角胶囊样式） |

**`type="search"` 不等于 ddds 的「搜索栏」业务组件**：本组件只提供白色圆角输入区这一段视觉（背景、形状、内边距、字号），不包含 AI 入口、扫码图标、右侧"搜索"按钮——那些是更高层业务组件的组合职责，`Input` 是通用的单行文本输入原语。

## 关键 Props

- `value` / `defaultValue` / `onChange?`：受控/非受控，`onChange({ value })` 对象参数（变化后的新值；点击清除按钮时为空字符串），可选（CONVENTIONS.md §1/§3）
- `placeholder`：占位文字，颜色固定为 `text-tertiary`（与输入值 `text-primary` 区分）
- `disabled`：禁用态，原生 `disabled` 属性，不显示清除按钮，整体降低不透明度（`opacity-disabled`）
- `maxLength`：转发为原生 `maxlength`，浏览器原生截断
- `aria-label` / `id`：**至少传一个**——没有外部 `<label htmlFor>` 关联时必须传 `aria-label`；需要外部可见 `<label>` 时传 `id` 供 `htmlFor` 关联（示例见下）。两者都不传是可访问性缺陷。

## 决策：清除按钮

- **出现条件**：未禁用且当前值非空（`current.length > 0`）时出现，不需要单独的 prop 控制——task-13-rulings.md 13a 裁决 3「appears... typically when the value is non-empty」。
- **是什么**：真正的 `Pressable`（不是假图标），`aria-label="清除"`；点击时清空值（受控模式下只调用 `onChange({ value: '' })`，不受控模式下同时更新内部状态）、把焦点还给输入框（`inputRef.current.focus()`）。
- **图标**：`<Icon name="circle-Close" size={16}>`，颜色 `icon-tertiary`（与输入框整体的弱化基调一致，不用强调色）。
- **触控热区**（Track B：CONVENTIONS.md §8）：视觉 16px，靠 `hit-area-min` 工具类（`packages/ui/src/styles.css` 的透明 `::before`，`max(100%, var(--size-touch-min))`）扩到 `size.touch.min`（44px），不影响布局、不需要 JS 知道图标是 16px。
- **原生 `<input>` 始终是 `type="text"`**：不随本组件的 `type` prop 切到 HTML `type="search"`。原因：WebKit 对 `<input type="search">` 会自带一个原生的圆圈叉号清除按钮，与本组件自己实现的清除按钮会重复出现两个视觉不同的"叉号"，保持 HTML `type="text"` 从根源上避免这个冲突。

## 决策：type="text" 与 type="search" 的取值来源

**`type="search"`**（ddds 搜索栏.tsx 第 25 行白色输入区）：
- 背景：`bg-card`（`color.bg.card`，精确等于 ddds `light.white` #FFFFFF）
- 形状：`rounded-16`（`radius.16`，精确等于 ddds `rounded-[16px]`）
- 高度：`size.32`（ddds 该行内边距 `py-2` + 最高子元素"搜索"按钮 `h-28` = 32，第 25/34 行）
- 水平内边距：`px-9`（`space.9`，取自 ddds 左侧内边距 `pl-[9px]`，第 25 行）。ddds 右侧只有 `pr-[2px]`——那是因为"搜索"按钮贴着圆角右边缘；本组件没有这个按钮（AI 入口/扫码/搜索按钮都是更高层业务组件的组合职责，见上方"什么时候用"），两侧统一改用左侧这个 9px，视觉上对称、也不依赖一个本组件根本没有的按钮才成立的数值。
- 文字：`type-standard-14`（14px/16px/regular），精确等于 ddds `text-[14px] leading-[16px]`（第 30 行热词文案）。

**`type="text"`**（默认，Figma「备注」屏参考）：
- 内边距：`px-9 py-9`（`space.9`）。取自 fig.xml 对备注屏输入框的几何测量：占位文字节点 `25720:189512`（"可以告诉我们您的特殊需求"）位于父容器 `25720:189511`（354×80）内的 `x=9,y=9`；字数行 `25720:189514` 右边距 `354-(9+301+35)=9`——左、上、右三边一致测得 9px，下边同取 9px（对称假设，理由见 `TextArea` rules.md「决策：内边距」）。
- 文字：`type-standard-14`，与 `search` 类型同一档——依据是 fig.xml 测得占位文字节点高度 16px，与 `text.standard.14`（14/16）的行高精确吻合，和 ddds 搜索栏的独立来源互相印证。
- **背景/圆角有 ddds 依据（不是 Figma，来自 `Dialog` 输入类结构切换前的实现）**：`.superpowers/material/2026-09-23-figma-dumps/fig.xml` 是 `get_metadata` 的结构性导出，只有位置/尺寸，确实不含填充色/圆角/描边（工具本身的能力边界，见工具说明"只包含 node IDs、layer types、names、positions and sizes"）；census/material 目录下也没有这个屏幕更丰富的 `get_design_context` 记录（尝试过 Figma 桌面应用连接，`get_metadata`/`get_design_context` 均返回"active tab 不是设计文件"，见 task-13a-report.md）。但 ddds `~/App/ddds/src/components/弹窗/弹窗.tsx:212-214` 的输入类结构包裹层写了 `backgroundColor: dark.black4`（第 212 行）+ `borderRadius: 6`（第 213 行）：`dark.black4`（`~/App/ddds/src/tokens/colors.ts:24`）是 `#F5F5F5`，精确等于本仓库 `color.bg.page`（血缘见 `packages/tokens/src/primitive/color.json:4-13`，`$description` 写明"旧仓库 dark.black4 (#F5F5F5)"）；`borderRadius: 6` 精确等于 `rounded-6`。延续 `Dialog` 输入类结构切换前的这两个取值（`bg-page` + `rounded-6`，均为既有语义值，非新增 token）不是"没有依据的临时样式"，是 ddds 这处输入类结构本身的取值（padding 12px→9px 的差异已经单独用 Figma「备注」屏证据说明，见上方，这里不重复）。

## 决策：禁用态

`disabled` 时原生 `<input disabled>`（不可聚焦、不触发 `onChange`）+ 整个容器 `opacity-disabled`（0.4，与 Button/Switch 同一语义值）+ `cursor-not-allowed`；清除按钮直接不渲染（禁用态下不应该还能清空内容）。

## 无障碍

- 名称来源二选一：外部 `<label htmlFor={id}>` 或 `aria-label`（至少一个），示例见下。
- 清除按钮 `aria-label="清除"`，是真正可 Tab 到、可 Enter/Space 激活的 `Pressable`。
- 值变化通过原生 `<input>` 的 `onChange`，屏幕阅读器读值变化走浏览器原生机制，不需要额外的 `aria-live`。

## 示例

```tsx
import { Input } from '@ddmc-ds/ui'

// aria-label（没有可见 label 时）
<Input placeholder="请输入门牌号" aria-label="门牌号" value={note} onChange={({ value }) => setNote(value)} />

// 外部可见 label（htmlFor 关联）
<label htmlFor="delivery-note">配送备注</label>
<Input id="delivery-note" value={note} onChange={({ value }) => setNote(value)} />

// search 类型：深色/图片背景上的搜索入口
<div className="bg-brand p-9">
  <Input type="search" placeholder="搜索商品" aria-label="搜索" value={q} onChange={({ value }) => setQ(value)} />
</div>

// 非受控 + maxLength
<Input defaultValue="" maxLength={20} aria-label="昵称" onChange={handleChange} />
```

## 常见误用

- 两个 `aria-label`/`id` 都不传：清除按钮和输入框都失去无障碍名称
- `type="search"` 时还想让本组件画出 AI 入口/扫码/搜索按钮：这些不属于 `Input`，应该在更高层的「搜索栏」业务组件里组合
- 依赖清除按钮之外的方式清空值后忘记同步内部状态（受控模式下调用方必须自己把 `value` 置空，`Input` 不会替调用方决定）

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 多行文字输入 | `TextArea` |
| 首页头图搜索入口（含 AI 入口） | 「搜索栏」业务组件（尚未落地） |
