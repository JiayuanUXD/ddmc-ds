# 二级页骨架（secondary）使用规则

契约名 `SecondaryTemplate`（避免与 ui 层 `NavBar`/`StatusBar` 等组件在文档站路由/清单里撞名），
注册表键与 `data-ddmc-template` 取值均为 `secondary`。参考 ddds
`src/page-engine/templates/二级页.tsx`（Figma 顶部操作 25708:142893）。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；只写仓库里能核实的内容）：
- (a) API：符合。角标用 `badge` + Badge 数据形状（CONVENTIONS §7）；事件 `back`、`cart`、`share` 都没有载荷；
- (b) 视觉证据：没有逐项对照表（`docs/superpowers/reports/` 下没有本组件的「属性｜ddds 文件:行｜设计变量｜解析值｜是否一致」表）；ddds 对应 `src/page-engine/templates/二级页.tsx`；
- (c) 示例：契约变体 3 个（immersive、standard、none），示例 4 个（`secondary.demos.tsx:83`、`:90`、`:95`、`:100`）：多一个 default，内容与 immersive 相同（`:88`–`:89` 的注释）；
- (d) 测试：点击——无（`packages/blocks/test/blocks.test.tsx:247` 只断言未绑定时返回按钮不可交互）；键盘测试：无；
- 转为 stable 的条件：补逐项对照表；补 `back`、`cart`、`share` 的点击与键盘测试。

## 什么时候用

二级及以下页面（商品详情等），页面配置的 `template.type` 填 `secondary`。

## 插槽

| 插槽 | 说明 |
|------|------|
| `content` | 可滚动内容区，放 `ProductGallery`/`ProductSummary`/`PromoBar`/`ServiceBar` 等楼层 |
| `footer` | 底部固定栏，放 `BottomActionBar` |

## Props

| Prop | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `header` | `'immersive' \| 'standard'` | `'immersive'` | 见下 |
| `title` | `string`（可选） | — | 透传给内部 `NavBar` 的标题 |
| `showCart` | `boolean`（可选） | — | 透传给内部 `NavBar` |
| `badge` | Badge 数据形状（可选，`{ count?, type?, max?, showZero?, text? }`） | — | 透传给内部 `NavBar`（CONVENTIONS.md §7；原名 `cartBadge`，number） |
| `showShare` | `boolean`（可选） | — | 透传给内部 `NavBar` |

**`header`（头部样式，互斥）：**

| 场景 | header |
|------|--------|
| 商详主图等大图铺满首屏，标题栏叠在图片上、透明背景反白图标 | `immersive`（默认） |
| 常规二级页面，标题栏正常占位、白底深色图标 | `standard` |

## 决策：`content` 插槽响应设备容器的滚动锁定信号（Track C，ddmc-ds fix-wave.md）

`content` 插槽（`.overflow-x-hidden.overflow-y-auto`）是这个骨架自己的独立滚动上下文。`@ddmc-ds/ui`
的 `Dialog` 打开时只锁 `document.body`——真实浏览器视口锁住了，但这个插槽自己的滚动条是另一回事，
不受 `body.style.overflow` 影响，背后内容理论上仍能被拖动。骨架内部拆出一个 `ScrollableContent`
函数组件，用 `useDeviceScrollLocked()`（`@ddmc-ds/ui` 的 `device/DeviceProvider.tsx`）读取"当前是否
有浮层请求了滚动锁定"，读到 `true` 时把 `overflow-y` 从 `auto` 切成 `hidden`。

**为什么单独拆一个组件，不直接在 `render` 里调用这个 hook**：`render(props, slots, ctx)` 是按
`TemplateDef` 约定被当**普通函数**调用的（文档站/导出/demo 都直接
`secondaryTemplate.render(props, slots, ctx)`，不是当 JSX 组件 `<SecondaryTemplate/>` 渲染），
调用点不一定处于某个组件的渲染期间——直接在 `render` 函数体里调用 Hook 会报 "Invalid hook call"
（React 的 Hook 只能在真正被 React 当组件调用、出现在 JSX 树里被 reconcile 的函数里使用）。
`<ScrollableContent>` 作为 JSX 元素出现在 `render` 返回的树里，`slots.content` 通过 `children`
传入，这样调用就落在了 React reconcile 这棵树、真正把它当组件调用的时机，满足 Hook 规则。

## 决策：不做 ddds 的"沉浸式随滚动渐变过渡到标准态"

ddds 的二级页骨架会监听滚动位置，让沉浸式标题栏在滚动超过阈值后渐变为白底。`@ddmc-ds/ui` 的
`NavBar` 自己的 `rules.md` 已经明确把这个交互放到阶段 4（"`appearance="immersive"` 目前只做静态的
透明背景+反白图标"）。本骨架据此保持静态：`immersive` 时标题栏用绝对定位叠在内容区之上、透明背景，
不随滚动变化；`standard` 时标题栏正常占位（不叠加），白底。两种模式都不依赖滚动事件，简化了实现。

## 决策：返回按钮走浏览器原生历史返回

共享接口 C 的骨架 `render` 签名只有 `(props, slots, ctx: { closeOverlay? })`，没有给"二级页"这类
非浮层骨架传导航/返回回调（`closeOverlay` 只服务于浮层骨架）。`NavBar` 的返回按钮因此调用
`window.history.back()` 作为安全默认。页面引擎（Task 7）如果需要接管返回行为（如返回前弹确认），
需要在共享接口之外另行设计。

## 尺寸

外层容器固定 `layout.screen.width` × `layout.screen.height`（390×844，设计负责人 2026-09-30 决定 D-7），页面底色 `bg-page`；
`HomeIndicator` 固定渲染在最底部，`footer` 插槽为空时也会显示。

## 决策：`data-ddmc-template`/`data-ddmc-version` 通过 `ctx.markers` 交给骨架自己 spread

`defineTemplate` 不会像早期实现那样外包一层 `<div data-ddmc-template=…>`：那样包住会 portal 内容的
骨架（如 `sheet`）时，外层 div 是空壳，真正的内容在 DOM 别处（见 `sheet` 骨架的同类说明）。改为把
标记算好放进 `ctx.markers`（`{ 'data-ddmc-template': string; 'data-ddmc-version': string }`），由
骨架自己的 `render` 决定 spread 到哪个节点。`secondary` 自己的返回值就是最外层元素（一个固定
layout.screen 整屏尺寸的 div），直接 `<div {...ctx.markers} className="relative flex flex-col ...">` 即可——本骨架
不涉及 portal，marker 的位置不会因为这次改动而变化，截图基准保持不变。

外部调用方（页面引擎、`demos`、测试）调用 `templates.secondary.render(props, slots, ctx)` 时不需要
自己提供 `markers`：`ctx` 参数仍然只是 `{ closeOverlay? }`，`markers` 是 `defineTemplate` 内部注入
给骨架自己 `render` 用的，不是对外契约的一部分。

## 示例

```tsx
import { templates } from '@ddmc-ds/blocks'

templates.secondary.render(
  { header: 'immersive', showCart: true, badge: { count: 2 }, showShare: true },
  { content: <>...楼层...</>, footer: <>...BottomActionBar...</> },
  {},
)
```
