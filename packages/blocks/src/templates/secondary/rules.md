# 二级页骨架（secondary）使用规则

契约名 `SecondaryTemplate`（避免与 ui 层 `NavBar`/`StatusBar` 等组件在文档站路由/清单里撞名），
注册表键与 `data-ddmc-template` 取值均为 `secondary`。参考 ddds
`src/page-engine/templates/二级页.tsx`（Figma 顶部操作 25708:142893）。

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

外层容器固定 `layout.screen.width` × `layout.screen.height`（375×812），页面底色 `bg-page`；
`HomeIndicator` 固定渲染在最底部，`footer` 插槽为空时也会显示。

## 决策：`data-ddmc-template`/`data-ddmc-version` 通过 `ctx.markers` 交给骨架自己 spread

`defineTemplate` 不会像早期实现那样外包一层 `<div data-ddmc-template=…>`：那样包住会 portal 内容的
骨架（如 `sheet`）时，外层 div 是空壳，真正的内容在 DOM 别处（见 `sheet` 骨架的同类说明）。改为把
标记算好放进 `ctx.markers`（`{ 'data-ddmc-template': string; 'data-ddmc-version': string }`），由
骨架自己的 `render` 决定 spread 到哪个节点。`secondary` 自己的返回值就是最外层元素（一个固定
375×812 的 div），直接 `<div {...ctx.markers} className="relative flex flex-col ...">` 即可——本骨架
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
