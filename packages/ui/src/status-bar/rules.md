# 状态栏（StatusBar）使用规则

## 什么时候用

页面顶部 iOS 状态栏（时间 + 电量/信号图标），用于 mockup 还原真实手机页面效果（文档站示例、页面导出预览的手机框顶部）。

## 什么时候不用

- 生产环境页面：状态栏由系统提供，不需要此组件
- 仅在设计稿还原/文档站示例时使用

## 变体选择

| 背景色 | theme |
|--------|-------|
| 深色/彩色背景（如首页顶部渐变） | `light`（白色图标，默认） |
| 白色/浅色背景 | `dark`（深色图标） |

## 暗黑模式

不需要额外参数（组件暗黑模式 D3）：

- `theme="dark"`（浅色页面用的深色字与图标）取 `color.text.primary`，暗黑模式下跟着变成浅色字 `#F9F9F9`——与夜间稿里状态栏的时间、信号、电池同色；
  所以「页面没有主动指定」的状态栏（一级页骨架的 `statusBarTheme` 默认、二级页标准页头）在暗黑模式下自动是浅色字。
- `theme="light"`（深色、彩色背景上的白字，也是不传时的默认）取 `color.text.inverse`，两种模式都是白色——首页头部这类叠在头图、品牌色上的状态栏保持原样。
- 灵动岛是硬件区域，两种模式都是纯黑（`status-bar.pill-bg`）。

## 决策：信号/WiFi/电池图标不使用 `<Icon>`

`<Icon>` 组件收录的是应用界面图标，不包含 iOS 系统状态栏这类操作系统级图形（信号格数、WiFi、电池）。这三个图标继续用内联 SVG，属于「仅用于 mockup」组件模拟系统外观的例外，不违反「图标必须用 `<Icon>` 组件」的规则（该规则针对应用界面图标）。Dynamic Island 胶囊、时间文字字体（`SF Pro Text`，区别于本设计系统的 `font.family.base`）等也是同样性质的系统外观模拟，相关像素值登记在 `packages/tokens/src/component/status-bar.json`。

## 示例

```tsx
// 深色背景页面（首页）
<StatusBar theme="light" time="9:41" />

// 白色背景页面（详情页）
<StatusBar theme="dark" time="9:41" />
```

## 常见误用

- 在真实 App 代码中渲染状态栏（系统级组件，App 内由 iOS/Android 系统自动渲染）
- 用于非 mockup 的功能性页面（此组件仅用于设计稿/文档站展示）

## 可替代组件

无。状态栏仅用于 mockup 展示，无业务替代场景。

## 组件状态：draft

视觉尚未与设计稿逐项核对：本组件源自阶段 1，阶段 1 没有产出属性级对照表（见
`docs/superpowers/reports/2026-09-25-phase1-acceptance.md`），按 task-14-rulings.md 裁决 5
「absence of evidence means draft」保持 draft。本组件不含用户可交互元素（仅用于 mockup 展示），
不适用「交互与键盘测试」这一项。**升级为 stable 需要**：补一份 `StatusBar` vs 设计稿状态栏（Figma AJikPirZmrpaP59L6Gqhnn 19359:28308）
视觉（图标位置、时间文字样式、深浅两色）的属性级对照表。
