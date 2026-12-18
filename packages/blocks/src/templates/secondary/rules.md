# 二级页骨架（secondary）使用规则

契约名 `SecondaryTemplate`（避免与 ui 层 `NavBar`/`StatusBar` 等组件在文档站路由/清单里撞名），
注册表键与 `data-ddmc-template` 取值均为 `secondary`。参考设计稿
Figma AJikPirZmrpaP59L6Gqhnn 25708:142893（顶部操作）。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；只写仓库里能核实的内容）：
- (a) API：符合。角标用 `badge` + Badge 数据形状（CONVENTIONS §7）；事件 `back`、`cart`、`share` 都没有载荷；接手 T12 新增可选参数 `headerBackdrop`（渐变页头），默认不变；`titleSize` 已于 2026-10-27 移除（设计负责人决定：标题栏只保留 16/18/500 一档）；接手 T13 新增可选参数 `showService`（透传 NavBar 的客服图标）与事件 `service`（没有载荷），默认不变（主体提交号见本节末行）；
- (b) 视觉证据：没有逐项对照表（`docs/superpowers/reports/` 下没有本组件的「属性｜设计取值｜设计变量｜解析值｜是否一致」表）；设计稿对应「二级页」（Figma AJikPirZmrpaP59L6Gqhnn 25708:142893）。接手 T12 的渐变页头按 Figma `AJikPirZmrpaP59L6Gqhnn` 提单页帧 `25720:188895` 还原，计算样式断言 `packages/blocks/test/browser/checkout-blocks.test.tsx:45` 起 2 条（背景层 196 高、渐变、在内容区里随内容滚动；标题 16/18/500 白、返回箭头白、内容从标题栏下方开始），组件值 2 个 `secondary-template.*`（`packages/tokens/test/provenance.test.ts` 守着）；
- (c) 示例：契约变体 4 个（immersive、standard、none、immersive-backdrop），示例 5 个（`secondary.demos.tsx:87`、`:94`、`:99`、`:104`、`:110`）：多一个 default，内容与 immersive 相同（`:92`–`:93` 的注释）；
- (d) 测试：点击——无（`packages/blocks/test/blocks.test.tsx:247` 只断言未绑定时返回按钮不可交互）；键盘测试：无；
- 转为 stable 的条件：补逐项对照表；补 `back`、`cart`、`share` 的点击与键盘测试；
- 接手 T12 主体提交：`f1718a6`；接手 T13 主体提交：`ba8d630`（`showService`/`service`，事件清单的断言在 `packages/blocks/test/blocks.test.tsx:73`，真实订单详情页标题栏右侧有客服图标——`packages/page/test/browser/order-detail-page.test.tsx:65`）。

## 什么时候用

二级及以下页面（商品详情等），页面配置的 `template.type` 填 `secondary`。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 返回按钮点了没反应 → `back` 没绑定时返回按钮不可交互，页面配置里要写 `back`（如 `navigate`）；`cart`、`share`、`service` 同理
- `headerBackdrop` 配 `header: 'standard'` → 不生效，只在 `immersive` 时有渐变页头；楼层从标题栏下方开始
- `statusBarTheme` 配 `immersive`、`standard` → 不生效，只在 `header: 'none'` 时有效
- 指望沉浸式标题栏滚动后变白底 → 不做：`immersive` 始终是透明背景加反白图标
- 还写 `cartBadge`（数字）→ 已改名 `badge`，用 Badge 数据形状，透传给 NavBar
- 底部操作栏放进 `content` → 放 `footer`；`content` 放可滚动的楼层。`HomeIndicator` 骨架固定渲染，`footer` 为空也会显示

## 插槽

| 插槽 | 说明 |
|------|------|
| `content` | 可滚动内容区，放 `ProductGallery`/`ProductSummary`/`PromoBar`/`ServiceBar` 等楼层 |
| `footer` | 底部固定栏，放 `BottomActionBar` |

## Props

| Prop | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `header` | `'immersive' \| 'standard'` | `'immersive'` | 见下 |
| `showStatusBar` | `boolean`（可选） | `true` | 仅 `header=none` 生效；内容楼层自行承接状态栏时设为 false，避免两份状态栏叠加，其他页面默认不变 |
| `title` | `string`（可选） | — | 透传给内部 `NavBar` 的标题 |
| `showCart` | `boolean`（可选） | — | 透传给内部 `NavBar` |
| `badge` | Badge 数据形状（可选，`{ count?, type?, max?, showZero?, text? }`） | — | 透传给内部 `NavBar`（CONVENTIONS.md §7；原名 `cartBadge`，number） |
| `showShare` | `boolean`（可选） | — | 透传给内部 `NavBar` |
| `headerBackdrop` | `boolean`（可选） | — | 只在 `header: 'immersive'` 时生效：渐变页头，见下面的决策。接手 T12 |
| `showService` | `boolean`（可选） | — | 透传给内部 `NavBar`：右侧客服图标（订单详情标题栏 `25708:176044`），点了发 `service`。接手 T13 |

**`header`（头部样式，互斥）：**

| 场景 | header |
|------|--------|
| 商详主图等大图铺满首屏，标题栏叠在图片上、透明背景反白图标 | `immersive`（默认） |
| 常规二级页面，标题栏正常占位、白底深色图标 | `standard` |

## 决策：渐变页头 `headerBackdrop`（接手 T12，提单页帧 `25720:188895`）

- 背景：Figma「提单页背景」实例 `25720:188896`（组件 `21814:32819`「常规」）390×196，渐变 `#00B740 → #F5F5F5`（把手 0.62→0.98，竖直向下）→ 组件值 `secondary-template.header-backdrop-height`（196）与 `secondary-template.header-backdrop`（180°，色标 62% / 98%）。组件集另一个变体「大促」是远程库组件、按 key 查不到（inventory §2.5），不做。
- 做法与一级页 `heroImage` 的头图层相同：背景层绝对定位在可滚动内容区最上方（不接收指针、`aria-hidden`），头部与楼层用 `relative` 包住画在它上面，背景随内容滚动。
- 帧里头部（`25720:188898`：灰岛状态栏 `25720:188899` + 标题行 `25720:188900`）是内容列 Frame 59 的第一项、和卡片一起排版，所以 `headerBackdrop` 时状态栏（浅色）与标题栏（沉浸式白色图标与标题）放进内容流最上方，随内容滚动，楼层从标题栏下方开始；帧里没有滚动后的吸顶设计。
- 标题栏高度：帧里标题行 44，组件值 `nav-bar.height` 2026-10-28 起也是 44（治理项 `rules.navBarHeightConflict` 结案）：头部 59 + 44 = 103，与帧一致，下面楼层的排布不再需要补偿 2px。同一份骨架下订单详情页（帧 `25708:175995` 的标题栏 `25708:176038` 是 42）因此比自己的帧高 2px——这是把高度统一到 44 的已知代价，也是 Q10 两种取法之间必然留下的那 2px。
- 页面用法（提单页）：`{ "header": "immersive", "title": "确认订单", "headerBackdrop": true }`。

## 暗黑模式（组件暗黑模式 D3）

- 整屏 16% 黑蒙层：根节点最后放 `NightDim`，做法与一级页骨架相同（设备容器统一画一层，示例单独渲染时就地画），浅色下不渲染。
- 渐变页头是「背景图」：`header-backdrop` 的渐变上再叠一层纯色压暗（`withImageDim`，`color.overlay.image-dim`：浅色全透明、夜间 60% 黑），不加元素、不改层叠。
  渐变本身的夜间取值是品牌绿 → 夜间页面底（D2 改引用语义颜色），夜间稿提单页渐变页头上叠的是 54% 黑，按对照表规则统一取 60%。
- 标准页头的状态栏（深色字）暗黑模式下自动变浅色字；沉浸式与渐变页头的白色状态栏两种模式都是白色。横条不传 `mode`，跟随页面主题。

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

## 决策：不做"沉浸式随滚动渐变过渡到标准态"

「沉浸式标题栏滚动超过阈值后渐变为白底」这种随滚动变化的交互，本骨架不做。`@ddmc-ds/ui` 的
`NavBar` 自己的 `rules.md` 已经明确把这个交互放到阶段 4（"`appearance="immersive"` 目前只做静态的
透明背景+反白图标"）。本骨架据此保持静态：`immersive` 时标题栏用绝对定位叠在内容区之上、透明背景，
不随滚动变化；`standard` 时标题栏正常占位（不叠加），白底。两种模式都不依赖滚动事件，简化了实现。

## 决策：返回按钮由页面配置的 `back` 事件接线，不写死浏览器历史返回

骨架从 `ctx.handler('back')` 取页面绑定的 `back` 事件，传给 `NavBar` 的 `onBack`；`cart`、`share`、`service`
同理。没绑定 `back` 时返回按钮渲染成不可交互的元素（`packages/blocks/test/blocks.test.tsx:247` 守着），
骨架不给它接任何写死的副作用（如 `window.history.back()`，原因见 `packages/blocks/README.md` 与 `packages/ui/src/pressable/rules.md` 的规则 (a)）。
页面配置里 `back` 都写成 `navigate` 等真实操作；要在返回前弹确认等，改页面配置里 `back` 绑的操作即可。
设计负责人 2026-12-05 决定：把原先「返回按钮走浏览器原生历史返回」的旧决策改成现状。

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

## 2026-12-15 固定会场导航与透明底部

header=none时可使用header插槽，放在滚动容器外，供会场固定标题栏与翻牌。homeIndicatorOverlay=true时横条透明悬浮，内容从下方经过；滚动区保留底部安全区，最后一件商品可完整滚出。未传该配置的现有页面保持原布局。

## 固定页头与吸底操作

header插槽承载自定义页头，与footer同在滚动内容区外。优惠券页与凑单页复用已有页头楼层放在header；内容独立滚动。渐变页头可由pinHeader开启导航吸顶，默认行为保留。footer始终在屏幕底部安全区上方，内容区min-height为0。

存在footer时，HomeIndicator安全区与底部操作容器同用bg-card，浅深色均连续衔接；安全区不压缩，横条颜色继续跟随主题。

`statusBarDensity="compact"` 复用库内44px状态栏，供2026优惠券及凑单页参考稿使用；默认仍用59px，避免影响其他页面。
