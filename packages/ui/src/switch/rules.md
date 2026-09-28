# 开关（Switch）使用规则

> ddds Figma node：`3815:17862`

## 什么时候用

设置项的开/关二态切换（通知、免打扰、权限等）。

## 什么时候不用

- 互斥单选 → 用 `SelectButton`
- 多选 → 用普通 checkbox

## 变体选择

**`size`（尺寸）：**

| 场景 | size |
|------|------|
| 设置页主要开关项 | `large`（56×32px，默认） |
| 列表行内开关 | `medium`（48×24px） |
| 紧凑列表、卡片内嵌 | `small`（32×16px） |

## 关键 Props

- `checked`/`defaultChecked`/`onChange`：受控/非受控选中态，遵循 `component-standard.md` §6——
  受控 `checked`+`onChange`，非受控 `defaultChecked`（默认 `false`）；命名对齐原生
  `<input type="checkbox">` 的 `checked`/`defaultChecked`，不用 `value`/`defaultValue`（那是
  `SelectButton`/`Stepper` 这类"取值"控件的命名，`Switch` 是二态开关，`checked` 更直观）。
  `onChange?(payload: { checked })`：对象参数，不是位置参数（CONVENTIONS.md §1），可选
- `disabled`：原生 `disabled` 属性——不触发 `onChange`，且**无法被 Tab 聚焦**，与 `Button` 处理
  `disabled` 的方式完全一致（`button/Button.tsx`："disabled 不受这条规则影响……始终保留原生
  disabled button"）：不降级成不可交互的 `<span>`，禁用态本身仍然是一个 `<button disabled>`
- `aria-label`：**必填**——没有可见文案的开关本身没有名称，无名称的开关是可访问性缺陷（裁决 3.3）
- `role="switch"` + `aria-checked` 由组件内置，不需要调用方处理

## 决策：为什么不自己接 Space/Enter 的键盘事件

组件本身就是原生 `<button type="button">`，Enter/Space 原生就会触发它的 `onClick`——与
`pressable/rules.md`"原生按钮天生可键盘激活，不需要自己写按键处理"完全一致，`Switch` 不需要任何
额外的 `onKeyDown`。

## 决策：过渡动效用 `motion.duration.normal`/`motion.easing.standard`

ddds 的 `开关.tsx` 给轨道背景色与滑块位移都写了 `transition: '... 200ms ease'`（第 54、69 行）。
`packages/tokens/src/semantic/motion.json` 里已经预先登记了 `motion.duration.normal`（200ms）——
它的 `$description` 原文就点名引用了这两行 ddds 代码作为依据，说明这个语义变量本来就是为
`Switch` 预留的；`ease` 对应的具体贝塞尔曲线取 `motion.easing.standard`
（`cubic-bezier(0.4,0,0.2,1)`，其 `$description` 里"大多数没有明确进入/退出方向的过渡（如颜色、
宽度变化）"正好描述开关的场景——轨道变色/滑块平移都是原地切换，不是元素从屏幕外进入/退出，不适用
`decelerate`/`accelerate`）。这是仓库里第一处实际消费 `motion.*` 语义变量的组件代码。截图基准
渲染的是过渡结束后的静止态（`toMatchScreenshot` 在 React 挂载后立即截图，此时还没有状态切换、
过渡也就无从触发），不影响截图稳定性。

## 决策：滑块阴影登记为 `$type: "string"` 的原始 CSS 值，不是结构化 `shadow` 类型

ddds 的滑块阴影是两层叠加（`0px 2px 4px 0px rgba(0,0,0,0.08), 0px 4px 24px 0px
rgba(0,0,0,0.08)`，注释"2dp+24dp"），与 `packages/tokens/src/semantic/shadow.json` 已有的
`level-1`~`level-4`（都是单层）都不一致，不能用"就近取整"的方式复用（不允许就近取整代替，登记为
组件值）。没有直接把它写成结构化的 `$type: "shadow"`（DTCG 的 shadow 类型每个 token 只对应一层
阴影，这里需要两层），改用 `$type: "string"` 保存完整的原始 CSS `box-shadow` 值——与
`motion.easing.*` 用 `string` 类型保存原始 CSS 贝塞尔曲线字符串是同一种做法，不是本组件独创。

## 决策：轨道/滑块用纯 CSS 圆形，不用 `Squircle`

ddds 的轨道（`borderRadius: 100`）与滑块（`borderRadius: '50%'`）都是真正的胶囊/正圆，没有
squircle 连续圆角平滑的需求，与 `select-button/rules.md`"决策：圆点视觉用 CSS 圆形 div"同样的
理由——直接用 Tailwind `rounded-full`，不引入 `Squircle` 的测量/裁切开销。

## 决策：触控热区（Track B：CONVENTIONS.md §8）

三档尺寸里只有 `large`（56×32）宽度达标，`medium`（48×24）宽度达标但高度不够，`small`
（32×16）两个维度都不够，均小于 `size.touch.min`（44px）——final-review.md I5 点名，本轮补齐。
`<button role="switch">` 上叠加 `hit-area-min` 工具类（居中透明 `::before`，
`max(100%, var(--size-touch-min))`），两个维度分别取"实际渲染尺寸"与"44px"里更大的那个，因此
`large`/`medium` 已经达标的宽度不会被强行放大，只有不足的维度才扩展。`disabled` 时按钮本身是
`pointer-events-none`，热区伪元素随之一起失效，与禁用语义一致（不会出现"看起来禁用了，其实周围
还有一圈能点"的情况）。

## 示例

```tsx
import { Switch } from '@ddmc-ds/ui'

// 列表行内
<Switch size="small" aria-label="消息推送" checked={enabled} onChange={({ checked }) => setEnabled(checked)} />

// 设置页
<Switch size="large" aria-label="新订单通知" checked={notifyEnabled} onChange={({ checked }) => setNotifyEnabled(checked)} />
```

## 常见误用

- 用 `Switch` 表示"选中/未选中"（`SelectButton` 才是正确语义）
- 尺寸选错：列表行用 `large`，视觉过重
- 不传 `aria-label`（必填项，不是可选的锦上添花）

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 互斥单选 | `SelectButton` |
| 多选 | 原生 checkbox（设计系统未封装） |
