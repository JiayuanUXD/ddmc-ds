# 可按压容器（Pressable）使用规则

## 什么时候用

需要一小块内容（图标、一段文字、一组图标+文字）本身就是一个点击目标，而 `Button` 的胶囊形状/固定
尺寸阶梯/图标自动定尺寸这些视觉规则又不适用时——典型场景：标题栏里的返回/购物车/分享图标、加购栏
里的图标入口、列表行/卡片里的某一整行/某一小节可点击。

**背景（为什么需要这个组件）：** 项目里过去出现过不少 `<span role="button" onClick={...}>`／
`<div role="button" onClick={...}>` 的手写写法——鼠标点击没问题，但 `span`/`div` 默认不在 Tab 顺序
里、`tabindex`/键盘事件也没有人补，键盘用户完全够不到，等于这些交互对键盘/屏幕阅读器用户不存在。
`Pressable` 内部就是原生 `<button type="button">`：可聚焦、Enter/Space 原生就会触发点击，不需要
自己写 `onKeyDown` 判断按键。

## 什么时候不用

- 页面/弹窗的主次操作按钮、有明确的"主要/次要"视觉、需要固定尺寸阶梯 → 用 `Button`
- 只是想要一个不可交互的容器 → 普通 `div`/`span`，不要为了"看起来统一"而套一层 `Pressable`

## 关键 Props

- `onPress`：点击或键盘激活（Enter/Space）时触发；原生按钮行为，组件不需要额外接线
- `disabled`：原生 `disabled` 属性——不触发 `onPress`，且**无法被 Tab 聚焦**（这是原生 `<button
  disabled>` 的标准行为，不是本组件额外做的限制）
- **`aria-label`：内容只有图标（没有可读文字）时必须传**，否则屏幕阅读器读不出这个按钮是做什么的；
  内容本身就是文字（比如按钮文案就是"去看看"）时，可以不传——按钮的无障碍名称会自动取自内部文字
- `className`/`style`：决定全部视觉，本组件不内置任何间距/颜色/形状。Tailwind preflight 已经把
  原生 `<button>` 的默认边框/背景/内边距重置掉了，不用自己再清一遍
- 其余原生 `<button>` 属性（`id`/`tabIndex`/`name`/`data-*` 等）会原样转发到底层 `<button>` 上

## OptionalPressable 不可交互时去掉手形光标

`OptionalPressable` 没有 `onPress` 时渲染成 `<span>`，并从 `className` 里去掉 `cursor-pointer`（其余类名原样保留）：调用方常把
`cursor-pointer` 写在两种形态共用的类名里，留着它会让这段文字「看起来能点、其实什么都不会发生」（P1-R11）。接手 T16 逐页点击时
在购物车「去凑单」、订单详情「分享 / 催单 / 更多」等未绑定的控件上发现，用例 `packages/ui/test/components.test.tsx`
「onPress 缺席时去掉 cursor-pointer」。

## 作为其他组件的根元素时，传入该组件自己的观测标记

`Pressable` 自己会带 `data-ddmc-component="Pressable"` 的观测标记。当另一个组件把 `Pressable` 当
**根元素**用（比如 `Cell` 整行可点击时），必须显式传入调用方自己的标记覆盖掉，否则渲染出来的根节点
会变成 `data-ddmc-component="Pressable"`，而不是那个组件自己的名字——违反"组件最外层元素带自己的
观测标记"这条全局约定。写法和普通组件内部用 `componentMarkers` 完全一样，只是要在 JSX 里显式展开：

```tsx
// packages/ui/src/cell/Cell.tsx（节选）
const markers = componentMarkers(cellContract)
// ...
<Pressable {...markers} onPress={onPress} className={rowClassName} style={dividerStyle}>
  {content}
</Pressable>
```

`Pressable` 内部按 `{...markers}`（自己的默认标记）在前、`{...rest}`（转发的其余原生属性，包含调用方
传入的 `data-ddmc-component`/`data-ddmc-version`）在后的顺序展开，后展开的会覆盖前面的同名属性。
只是把 `Pressable` 当**普通子节点**用（不是根元素）时不需要做这件事，用默认的 `Pressable` 标记即可。

## 常见误用

- **不要嵌套**：`Pressable` 内部套 `Pressable`/`Button`/`<a>`/`<input>` 等其他可交互元素——嵌套的
  可交互元素在原生 `<button>` 里是无效 HTML，浏览器行为不可预期（这也是为什么 `Cell` 的
  `trailing="button"` 场景没有把整行也包成 `Pressable`，见 `packages/ui/src/cell/rules.md`）
- 内容只有图标却不传 `aria-label`：视觉上看起来没问题，但屏幕阅读器用户完全不知道这个按钮是干什么的
- 用 `Pressable` 代替 `Button`：`Pressable` 没有 `Button` 的尺寸阶梯、渐变、图标自动定尺寸这些视觉
  规则，页面主操作还是应该用 `Button`

## 示例

```tsx
import { Icon, Pressable } from '@ddmc-ds/ui'

// 纯图标：必须传 aria-label
<Pressable aria-label="购物车" onPress={openCart} className="relative flex">
  <Icon name="Cart" size={24} className="icon-primary" />
</Pressable>

// 带文字内容：可以不传 aria-label
<Pressable onPress={showDetail} className="flex items-center gap-3 text-tertiary">
  查看详情
  <Icon name="Down 2" size={12} />
</Pressable>
```

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 页面/弹窗主次操作按钮 | `Button` |

## 规则：不允许出现"看起来能点、其实是空操作"的可聚焦控件（P1-R11）

这条规则分两半，分别管两类代码：

**(a) ui/biz 组件**：当一个点击回调是可选的（`onPress?: () => void` 这类），组件必须在回调缺席时
渲染一个**视觉完全相同、但不可交互**的元素（普通 `<span>`，没有 `<button>`、没有 `role="button"`、
不进 Tab 顺序），而不是渲染一个 `onClick={undefined}` 的 `Pressable`——后者鼠标点没反应、键盘 Tab
还能聚焦到它、Enter/Space 按下去也没反应，对键盘/屏幕阅读器用户来说是一个"存在但失灵"的控件，比
完全不存在更让人困惑。

标准写法是用 `OptionalPressable` 代替裸的 `Pressable`：

```tsx
import { Icon, OptionalPressable } from '@ddmc-ds/ui'

// onBack 有值时是一个可聚焦、Enter/Space 可激活的按钮；undefined 时是一个视觉相同的 <span>，
// 图标还在原地，只是不可交互——不要因为"回调是可选的"就干脆不渲染图标，那样布局会跳
<OptionalPressable aria-label="返回" onPress={onBack} className="flex">
  <Icon name="Left 2" size={24} />
</OptionalPressable>
```

不适用的情况：如果这个点击目标的**存在与否**（不是"是否可点"）本身就是可选的——比如 `NavBar` 的
分享入口只在 `showShare` 为真时才出现——那个"是否渲染"的开关应该由专门的 prop（`showShare`）控制，
和 `OptionalPressable` 处理"渲染出来了但没有回调"是两件事，两者可以叠加使用（先判断
`showShare`，渲染出来的那个元素再交给 `OptionalPressable` 处理有没有 `onSharePress`）。

**(b) 楼层（blocks）**：楼层渲染的每一个交互元素，都要接一个契约里声明过的 `ctx.emit` 事件（payload
在楼层自己的 `rules.md` 写清楚），让页面配置总能绑上真正的动作——不能渲染一个"看起来能点，但楼层
自己什么都不做、也没给页面机会接管"的控件。这条规则记在
`packages/blocks/README.md`。例外：骨架（`secondary`/`sheet`）没有 `ctx.emit`（`TemplateDef` 的类型
就没有 `events` 字段），骨架自己内置、且页面配置目前没有对应动作可挂的交互元素（比如 `secondary`
骨架的标题栏返回按钮——阶段 1 没有"返回"这个页面动作），按 (a) 处理成不可交互，而不是塞一个
写死的副作用（如直接调 `window.history.back()`）冒充"这是一个真正接了线的按钮"。

## 可替代组件（续）

| 场景 | 用 `OptionalPressable` 而不是 `Pressable` |
|------|------|
| 点击回调本身是可选 prop（`onPress?`），没传时应该视觉不变但不可交互 | 是 |
| 点击回调是必填的（比如 `Sheet` 的 `onClose`），调用方总会提供 | 不需要，直接用 `Pressable` |

## 组件状态：draft

`Pressable`/`OptionalPressable` 没有对应的 ddds 组件——它是阶段 1 新引入的抽象（替代项目里过去
常见的 `<span role="button" onClick={...}>` 写法），样式完全空白、由调用方决定，因此"视觉与 ddds
对照过"这一项天然没有可比较的对象。即便如此，task-14-rulings.md 裁决 5 是按契约统一套用
「absence of evidence means draft」，不为"视觉无 ddds 源"这种情况单独开例外，因此仍然保持 draft——
交互与键盘测试（`test/browser/components.test.tsx` 的「Pressable 交互」）、示例覆盖两项都已满足。
**升级为 stable 需要**：设计负责人明确"没有 ddds 视觉源的基础工具组件"是否可以豁免属性级对照表
这一项要求；若可以豁免，本组件在满足这个豁免条件后即可标 stable。
