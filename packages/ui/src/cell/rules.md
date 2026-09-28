# 列表行（Cell）使用规则

## 什么时候用

通用设置/信息列表行：地址列表、订单条目、设置项等一行内容。

## 什么时候不用

- 需要展示商品图片+价格+加购 → 用 `商品卡片`（尚未迁移）
- 页面级主操作 → 用 `Button`
- 购物车/结算页底部的满减活动提示条 → 对应 ddds「活动条」，本阶段未迁移（见下方决策）

## 变体选择

**`trailing`（右侧类型）：**

| 场景 | trailing |
|------|------|
| 仅展示信息，可点击跳转 | `default`（右侧文字+箭头，默认） |
| 行内触发操作 | `button` |
| 开关设置项 | `switch` |
| 互斥单选项（如地址列表） | `select-button` |

## 决策：Cell 交互结构（task-14-rulings.md 裁决 1，重做自 P1-R11 的旧折中）

**旧实现的问题**：`trailing="button"` 时整行外层是 `<div onClick={onPress}>`、内部又嵌套一个真正
的 `<Button>`（原生 `<button>`）——这是"鼠标能点整行，键盘只能到达内部按钮"的折中，本质上是一行
里有两个不一致的交互界面。

**新结构：任何时候这一行只有一个元素是可交互的**——

- **`trailing` 是 `switch`/`select-button` 时**：开关/单选点自己就是整行唯一的交互元素（裁决 2），
  整行永远保持 `<label>`（Track B/PARK-4，见下一条决策），`onPress` 对这两种类型完全不生效（即使
  传了也不会让整行变成 `Pressable`）。开关/单选点这类"持有值"的控件一旦被行内点击抢走焦点/交互权，
  会直接丧失可操作性，比"某个不会生效的 onPress"更糟，因此不做退让。
- **`trailing` 是 `default`/`button` 时**：`onPress` 存在就让整行变成 `<Pressable>`（原生
  `<button>`，键盘 Tab 能聚焦、Enter/Space 能触发）——`trailing="button"` 也不例外：这种组合下尾部
  按钮永远只是一个视觉标签（复用 `Button` 在没有 `onPress` 时自动降级为不可聚焦 `<span>` 的既有逻辑，
  见 `button/rules.md` 的 P1-R11(a)），绝不会是一个真正的嵌套 `<button>`，因此整行可以放心地变成
  `Pressable`，不会出现无效的嵌套 HTML。
  - `onPress` 不存在、只有 `onButtonPress` 时：尾部按钮才是真正可交互的 `<Button>`，整行保持
    普通 `<div>`（不接 `onClick`，键盘 Tab 也到不了整行）。
  - 两者都不存在时：尾部按钮同样降级为不可聚焦的视觉标签，整行也是普通 `<div>`——没有任何一处
    可交互（P1-R11：不允许"看起来能点、其实什么都不会发生"的可聚焦控件）。
- 不在按钮 `<button>` 内部包一层没有意义的 `<div>`；行内需要的容器都直接是有语义的元素。

## 决策：Cell 的开关/单选按钮类型（task-14-rulings.md 裁决 2）

阶段 1 曾经因为 `开关`/`选择按钮` 两个组件还没迁移而搁置这两种右侧类型（原决策记录已随本次改写
移除）；两个组件均已在 Task 7 落地，这里补齐：

- **`trailing="switch"`**：内部用 `<Switch size="medium" checked={switchChecked}
  onChange={onSwitchChange} aria-label={title} />`。ddds `Cell.tsx:67-73` 的「开关」分支固定用
  「中」尺寸（`<开关 尺寸="中" active={开关Active} onChange={on开关Change} />`），无障碍名称取整行
  标题（裁决 2「an accessible name taken from the row title」）——开关本身不带文字，脱离行标题就
  没有名称。
- **`trailing="select-button"`**：内部用 `<SelectButtonOption state={radioState} type={radioTheme}
  onPress={onRadioPress} aria-label={title} />`，复用 `select-button/SelectButtonOption.tsx` 这个
  "预留给 Cell 的原子"（其 rules.md「组 API 决策」早就点名 Cell 是它的第一个真实消费方）。ddds
  `Cell.tsx:74-80` 的「单选按钮」分支：`<选择按钮 状态={单选状态} 类型={单选类型} />`，默认值分别是
  `Cell.tsx:53` 的「未选中」（`radioState` 默认 `unselected`）与 `Cell.tsx:54` 的「默认」
  （`radioTheme` 默认 `default`）。无障碍名称同样取整行标题；`SelectButtonOption` 因此新增了一个
  可选的 `aria-label` prop（原来没有，因为在这之前没有真实消费方，见其 rules.md）。
- ddds 源码里这两个分支各自在外面包一层 `<div onClick={e => e.stopPropagation()}>` 防止事件冒泡到
  整行的 `onClick`；新结构不需要这个技巧——`switch`/`select-button` 类型下整行永远不接 `onClick`，
  没有可以冒泡到的目标，因此不复刻这层 `stopPropagation` div。
- ddds `GroupedRow` 同一份源码里的「活动条」（购物车/结算页满减提示条）视觉结构与 `GroupedRow`
  差异较大，且阶段 1 的促销栏/服务栏/优惠活动楼层（Task 8+）经核实并不直接复用它，仍然不在本次
  迁移范围内（与开关/单选按钮两种右侧类型无关，是完全不同的 ddds 导出）；后续如果有页面需要，
  再单独评估。

## 决策：`switch`/`select-button` 整行包一层 `<label>`（Track B：final-review.md PARK-4）

**问题**：`trailing="switch"`/`"select-button"` 时，可点击/可聚焦范围只有控件本身（`Switch`
48×24 或 `SelectButtonOption` 24×24，均小于 `size.touch.min`），而整行的可见点击提示（标题文字、
描述文案）比控件大得多——用户很自然地会想点标题文字来切换开关，这在旧结构里完全没有反应。

**修复**：把整行的根元素从 `<div>` 改成 `<label>`（`Cell.tsx` 的 `isValueRow` 分支）。HTML 原生
语义：`<label>` 内如果有一个"labelable"元素（`<button>`/`<input>`/… 都算，`Switch`/
`SelectButtonOption` 内部渲染的都是原生 `<button>`），点击 `<label>` 范围内任意位置（包括标题、
描述这些纯文本节点，不止是控件本身）会由浏览器自动把点击转发给这个控件——不需要任何 JS 事件转发/
`ref` 转发代码。这正好同时满足 PARK-4 的三个要求：

- **整行成为点击目标**：`<label>` 自身的可点击范围就是整行（`rowClassName` 决定的可见盒子）；
- **控件仍是唯一可聚焦元素**：`<label>` 本身没有 `tabIndex`，不参与 Tab 顺序，键盘用户仍然直接
  Tab 到 `Switch`/`SelectButtonOption`；
- **无障碍名称来自行文本**：继续沿用已有的 `aria-label={title}`（见上一条决策）——显式
  `aria-label` 在无障碍名称计算顺序里优先于"从包裹的 `<label>` 内容算名称"这条原生规则，因此名称
  精确等于 `title`，不会因为整行同时包含副标题/说明文案而被拼接进更长的字符串；`<label>`
  贡献的只是"点击转发"这一层行为，与无障碍名称的来源是两件独立的事。

**验证**：`packages/ui/test/browser/components.test.tsx`「Cell trailing="switch"/"select-button"」
新增用例——点击标题文字（不直接点控件）也能触发 `onSwitchChange`/`onRadioPress`；已有的
`row.tagName` 断言从 `'DIV'` 改成 `'LABEL'`。

## 关键 Props 与约定

- 左侧头像：用 `avatar` + `avatarSrc`；不传 `avatarSrc` 时显示灰色占位圆；**无独立通用 icon 字段**，需要图标入口时放头像位
- 文字溢出：本阶段未加 `line-clamp`/省略号处理，超长文本按需由调用方控制容器宽度
- 分割线：行间 0.5px 描边，颜色与主标题左边界对齐（不通栏）；分组首尾不画线由外层容器控制
- 分组圆角：由外层容器统一处理，`Cell` 自身直角
- 右侧「按钮」型：用 `buttonText` + `onButtonPress`，内部固定用 `Button` 的 `medium`/`primary`
- 右侧「开关」型：用 `switchChecked`（受控，默认 `false`）+ `onSwitchChange?({ checked })`（对象参数，CONVENTIONS.md §1），内部固定用 `Switch` 的 `medium` 尺寸
- 右侧「单选按钮」型：用 `radioState`（默认 `unselected`）+ `radioTheme`（默认 `default`）+ `onRadioPress`；`radioState="disabled"` 时原生 `disabled`，不触发 `onRadioPress`
- 行高/内边距：内容驱动（左右 9px、上下 12px），不强制固定行高

## 示例

```tsx
import { Cell } from '@ddmc-ds/ui'

// 地址列表行
<Cell
  title="家"
  subtitle="上海市浦东新区XX路XX号"
  showArrow
  onPress={() => navigate('/address/edit')}
/>

// 右侧按钮
<Cell
  title="联系不上时允许放门口"
  trailing="button"
  buttonText="设置"
  onButtonPress={handleSetting}
/>

// 右侧开关
<Cell
  title="联系不上时允许放门口"
  trailing="switch"
  switchChecked={enabled}
  onSwitchChange={({ checked }) => setEnabled(checked)}
/>

// 右侧单选按钮（地址列表，选中态由页面/业务层各自传入，见 select-button/rules.md「组 API 决策」）
<Cell
  title="家"
  subtitle="上海市浦东新区XX路XX号"
  trailing="select-button"
  radioState={selectedId === 'home' ? 'selected' : 'unselected'}
  onRadioPress={() => setSelectedId('home')}
/>
```

## 常见误用

- 用 `Cell` 展示商品（有图片+价格+加购的场景应用 `商品卡片`，尚未迁移）
- 手写列表行而不用 `Cell`，丢失统一的右侧交互模式与分割线样式
- `trailing="switch"`/`"select-button"` 时还指望整行的 `onPress` 生效——这两种类型下开关/单选点自己是唯一的交互元素，整行的 `onPress` 不会被使用（见「Cell 交互结构」）

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 可购买商品展示 | `商品卡片`（尚未迁移） |
| 页面主操作 | `Button` |

## 组件状态：draft

视觉尚未与 ddds 逐项核对：本组件源自阶段 1（`GroupedRow` 的 `default`/`button`/`avatar` 三种既有
形态），阶段 1 没有产出逐项对照表这类记录（`docs/superpowers/reports/2026-09-25-phase1-acceptance.md`
只记录验收命令输出与代为决定清单，不含属性级 ddds 对照），按 task-14-rulings.md 裁决 5「absence of
evidence means draft」保持 draft。本次任务新增的部分已有对照证据：交互结构重做（P1-R11/裁决 1）与
新增的 `switch`/`select-button` 两种右侧类型均引用了 ddds 具体行号（见上面两节「决策」），并补齐了
浏览器交互/键盘测试（`test/browser/components.test.tsx` 的「Cell 交互」「Cell trailing=…」两个
describe 块）。**升级为 stable 需要**：为 `default`/`button`/`avatar` 三种既有形态（含头像占位色、
分割线、间距、字号字重等属性）补一份完整的 ddds vs 新实现属性级对照表，格式同
`component-standard.md` 规则 5（属性 → ddds 取值/行号 → 新变量 → 解析值 → 是否吻合）。
