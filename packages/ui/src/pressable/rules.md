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
