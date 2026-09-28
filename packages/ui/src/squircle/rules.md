# Squircle 使用规则

平滑圆角（iOS「连续圆角」/ squircle）容器：视觉上比普通 `border-radius` 更接近 iOS 图标、卡片的圆角观感——角部曲率变化更连续，不会出现普通圆角在切线处的曲率突变。

## 什么时候用

- 需要还原 Figma 里标了「圆角平滑度」的容器（卡片、按钮、图片占位等）
- 想要 iOS 原生风格的连续圆角观感

## 什么时候不用

- 只是普通直角矩形或极小的圆角（`radius="0"`/`"1"`/`"2"` 这种）——直接用 Tailwind 的 `rounded-*` 工具类即可，没必要引入测量与裁切的开销
- 已经在用 antd-mobile 组件自带的圆角（如 `Popup` 面板）时，不要再套一层 `Squircle`

## 参数

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `radius` | `RadiusToken`（`values.radius` 的阶梯名或用途名） | 必填 | 如 `"12"`、`"card"`、`"full"` |
| `smoothing` | `number`（0~1） | `values.radius.smoothing`（当前 0.6） | 0 退化为普通圆角；越大过渡越平缓 |
| `className` | `string` | — | 决定容器尺寸/布局/背景等；`Squircle` 本身不提供 `width`/`height` |
| `children` | `ReactNode` | — | 会被裁切到超椭圆形状内 |

`radius="full"` 会被裁切算法按 `min(width, height) / 2` 自动收敛，正方形容器下退化为正圆，矩形容器下退化为胶囊——不需要单独处理。

## 决策：CSS `clip-path: path()` 而不是 SVG `<clipPath>`

超椭圆的形状用一段 SVG 路径数据描述，有两种施加方式：SVG `<clipPath><path d="…"/></clipPath>` 配合 `clip-path: url(#id)`，或者直接 `style.clipPath = 'path("…")'`。本组件选了后者：

1. **基线一致**：本仓库已经选择 Tailwind v4，其官方最低浏览器基线是 Safari 16.4 / Chrome 111 / Firefox 128（2023 年起的版本）。CSS `clip-path: path()` 在这个基线里都已经稳定支持多年，不存在额外的兼容性代价。
2. **实现更简单**：不需要额外的 `<svg><defs><clipPath id="…">` 结构，也不需要 `useId()` 之类的机制去规避「同一页面多个 `Squircle` 实例共用/冲突同一个 `id`」的经典 bug（SVG `clipPath` + `url(#id)` 方案必须解决这个问题）。
3. **SSR 退化更直接**：没有测量结果时，直接不设置 `clipPath` 这一条内联样式即可（渲染成普通矩形 + `data-squircle-pending` 标记），不用处理「`<clipPath>` 元素还没 hydrate、`url(#id)` 悬空引用」这类状态。
4. **更容易测试/审查**：裁切结果就是一个可以直接断言的字符串（`style.clipPath`），不需要在渲染树里往下找嵌套的 SVG 节点。

代价：如果未来需要支持明显更旧的 WebView（比如某些国内 App 内置的旧内核浏览器），需要重新评估——那种场景下 SVG `<clipPath>` 的兼容性更好。这个代价目前认为可以接受，因为项目已经整体绑定 Tailwind v4 的现代浏览器基线。

## 尺寸从哪里来

`Squircle` 不接受 `width`/`height` prop，尺寸完全由 `className`（或父级布局）决定，组件本身用 `ResizeObserver` 测量渲染后的 `clientWidth`/`clientHeight` 来计算裁切路径。这意味着：

- 首次挂载、或者服务端渲染时，还没有测量结果，这时不裁切（普通矩形），并在根元素加 `data-squircle-pending` 属性；测量完成后自动补上裁切，不需要调用方处理这个过渡态。
- 容器尺寸变化（响应式布局、内容撑开）会通过 `ResizeObserver` 自动重新计算，不需要手动触发。

## 圆角与平滑度不能写死

`radius`/`smoothing` 的实际像素值/比例统一从 `@ddmc-ds/tokens` 的 `values.radius.*` 读取，组件内部不出现字面量圆角数值；新增圆角阶梯请去 `packages/tokens` 加，不要在业务代码里传超出 `RadiusToken` 范围的值。

## 示例

```tsx
import { Squircle } from '@ddmc-ds/ui'

<Squircle radius="card" className="h-72 w-72 bg-brand" />

// 圆形头像
<Squircle radius="full" className="h-44 w-44 bg-page">
  <img src="/avatar.png" className="h-full w-full object-cover" />
</Squircle>
```

## 可替代组件

- 普通直角或极小圆角：Tailwind `rounded-*` 工具类
- antd-mobile 组件自带的圆角容器（如 `Popup`）：不要重复包裹

## 组件状态：draft

视觉尚未与 ddds 逐项核对：本组件源自阶段 1，阶段 1 没有产出属性级对照表（见
`docs/superpowers/reports/2026-09-25-phase1-acceptance.md`），按 task-14-rulings.md 裁决 5
「absence of evidence means draft」保持 draft。`Squircle` 本身不含用户可交互元素，「交互与键盘
测试」这一项不适用。**升级为 stable 需要**：补一份各 `radius` 阶梯的 squircle 平滑度参数 vs
Figma/ddds 源值的对照表。
