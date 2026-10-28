# 标题栏（NavBar）使用规则

## 什么时候用

二级及以下页面的顶部导航栏（商品详情、订单详情、设置页等）。

## 什么时候不用

- 一级页面（有底部导航的页面）→ 通常不需要标题栏，或使用页面自定义的特殊头部
- 弹窗内部标题 → 用弹窗的 `title` prop（尚未迁移）
- 首页顶部地址栏 → 用 `定位`（尚未迁移）

## 变体选择

**`leftAction`（左操作，互斥）：**

| 场景 | leftAction |
|------|--------|
| 普通返回上一页 | `back`（默认） |
| 全屏弹层/模态页关闭 | `close` |
| 首页等无需返回的页面 | `none` |

**`appearance`（外观）：**

| 场景 | appearance |
|------|------|
| 常规二级页面，白底深色图标 | `standard`（默认） |
| 叠在商品主图等大图上，透明背景+反白图标 | `immersive` |

**右侧（`rightText` 与图标入口互斥）：**

| 右侧内容 | 使用场景 |
|---------|---------|
| `rightText` | 编辑、筛选、重置等文字操作 |
| `showCart` | 商品详情页、搜索页 |
| `showShare` | 商品详情页 |
| `showService` | 订单详情页（右侧客服 Headphones 24，接手 T13） |

> `showCart`/`showShare` 可以同时存在（商详页常见）；真正互斥的是「`rightText`」与「整组图标入口」二选一。

## 决策：本阶段的取舍

- **不迁移「用户信息」左操作**：这个变体用于个人主页/用户中心头部，不属于阶段 1 商详纵向切片的范围，且它依赖的头像占位色是一个额外的 Figma 专属值。等后续有页面需要时再评估补充。
- **不迁移「图片」标题样式**（用图片替代文字标题，如品牌 Logo 头）：同样不是本阶段商详页需要的场景。
- **不迁移「小程序」入口按钮**：87×32 的整张图片资源，属于特定业务场景，不在商详纵向切片范围内。
- **沉浸式目前只有静态形态，滚动渐变仍未实现**：`appearance="immersive"` 是透明背景+反白图标，不带随滚动渐变过渡到 `standard` 的行为。阶段 1 记录里说「放到阶段 4 实现」，但阶段 4、5 都没有落地这件事，代码里也没有任何滚动监听 —— 这条待办仍然有效，不要再按「阶段 4 已做」理解。
- **沉浸式的可读性保护在骨架，不在组件**：`NavBar` 只决定文字与图标的颜色，叠在浅色主图上时由 `SecondaryTemplate` 在状态栏+标题栏外面加一层 `secondary-template.header-scrim`（顶部 60% 黑 → 透明）。状态栏在 NavBar 之外，只有骨架同时持有两者，所以 scrim 不放在组件里。这个渐变的取值没有 Figma 出处，是工程补的默认值，**待设计负责人确认**；有渐变页头（`headerBackdrop`）时不再叠。
- **触控热区**：左侧返回/关闭图标用 `hit-area-min-e`（纵向扩到 44、横向只往右扩，左边贴着组件左边缘），右侧图标与右侧文案用 `hit-area-min-y`（纵向扩到 44、横向保持自身宽度）。右侧没有用对称的 `hit-area-min`：三个图标之间只有 18px 间距，横向各扩 10px 会让相邻热区重叠 2px，违反「相邻目标不重叠」。代价是右侧图标的横向命中宽度仍是 24px —— 侧栏 125px 里放不下 3 个 44px 宽的目标（需要 132px），要改就得动间距或侧栏宽度，属于设计决定。
- **高度统一为 44px**：根节点用 `min-height` 引用组件值 `nav-bar.height`。以前高度靠内边距+图标撑出来，`leftAction="none"` 且右侧无图标时会塌到 18px。现在各种配置都是 44。内部布局没变（`py-9` + `size.24` = 42），多出的 2px 由 `min-height` 均分到上下各 1px。
- **侧栏宽度用 `min-width` 而不是 `width`**：125px 是设计值（三列 125 | flex-1 | 125）。右栏放三个图标时内容需要 108px，而 125 − 左右内边距 18 = 107px，固定宽度会溢出 1px，因此侧栏允许被内容撑开到 126px；只有三个图标同开时中间标题会右移 0.5px，肉眼不可见。
- **不再用自定义像素定位还原图标**：不再把每个图标做成手工定位在 24×24 容器内的局部 SVG 切片，统一改用 `<Icon>`（`Left 2`=返回、`Close`=关闭、`Share`=分享、`Cart`=购物车），图标自身已经是居中、自适应尺寸的 24×24 元素，不需要再手工定位。
- **左侧/分享/购物车三个图标入口用 `<Pressable>` 包裹**（而不是手写 `<span onClick>`），并各自带 `aria-label`（"返回"/"关闭"/"分享"/"购物车"）：图标本身没有可读文字，`Pressable` 是原生 `<button>`，键盘 Tab 能聚焦、Enter/Space 能触发，`aria-label` 供屏幕阅读器朗读。右侧文案（`rightText`）本身是文字，`Pressable` 不需要再传 `aria-label`。

## 决策：购物车角标改用 `Badge`（阶段 3 任务 5），视觉有残留偏差

标题栏的购物车角标视觉是 14px 直径、9px/字重 600/行高 10px、始终 1px 白色描边，不匹配徽标/`Badge` 的「大」（16px/11px/500）或「小」（12px/10px/500）任何一档——阶段 1 迁移时曾按这个自绘视觉登记了专属组件值 `nav-bar.badge-text`（9px/10px/字重 semibold）。

`Badge` 组件落地后，按裁决 1 的规则：宿主自绘角标、且徽标本身没有匹配变体时，用能复用的 `Badge` 变体近似，不为了迁就一个孤立宿主去新增 `Badge` 尺寸。综合直径（14px 介于 12/16 之间，两档都差 2px）与字体（9px/600/10px 更接近「小」档的 10px/500/12px，而不是「大」档的 11px/500/14px）判断，选择 `<Badge type="count" size="small" bordered count={badge.count} />`（`bordered` 保留设计稿始终描边这一点）。`badge` prop 本身是 Badge 数据形状（`{ type?, count?, max?, showZero?, text? }`），CONVENTIONS.md §7：与 `CartButton`/`AddToCartBar`/`TabBar` 统一，原名 `cartBadge`（number）。

**这会让 `NavBar` 的角标基准图产生可见变化**（直径 14px→12px，字重 semibold→medium，字号 9px→10px、行高 10px→12px），已在 task-5-report.md 的基准图变化清单里列出；`nav-bar.badge-text` 随之标记为已弃用，组件代码不再引用它；这个弃用别名 2026-10-09 已从 `packages/tokens/src/component/nav-bar.json` 删除。

## 关键 Props 与约定

- `title`：居中、单行，超长省略号截断；左右操作区固定宽度（组件值 `nav-bar.side-width`，125px，`min-width`）
- 高度：根节点 `min-height` 引用组件值 `nav-bar.height`（44px），不再靠内边距和图标撑出；三种配置高度一致
- `onBack`：返回 / 关闭回调由调用方传（如路由返回），组件不内置路由
- 背景：`standard` 白底深色图标；`immersive` 透明背景+反白图标

## 示例

```tsx
import { NavBar } from '@ddmc-ds/ui'

// 商品详情页
<NavBar
  title="商品详情"
  showCart
  badge={{ count: cartCount }}
  onCartPress={() => navigate('/cart')}
  showShare
  onSharePress={handleShare}
/>

// 叠在主图上的沉浸式标题栏
<NavBar appearance="immersive" showCart badge={{ count: cartCount }} showShare />

// 筛选面板
<NavBar leftAction="close" title="筛选" rightText="重置" onRightTextPress={handleReset} />
```

## 常见误用

- 一级页面（有底部导航）也加标题栏，造成双重导航
- 弹窗内部放标题栏（弹窗有自己的 `title` prop）
- 右侧同时传 `rightText` 和图标入口（两者不可共存）

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 首页顶部地址栏 | `定位`（尚未迁移） |
| 弹窗标题 | `弹窗` 的 `title` prop（尚未迁移） |

## 组件状态：draft

仍未满足**属性级对照**这一条：本组件源自阶段 1，阶段 1 没有产出属性级对照表
（见 `docs/superpowers/reports/2026-09-25-phase1-acceptance.md`）。

**交互与键盘测试已在 2026-10-27 补齐**：`test/browser/components.test.tsx` 的「NavBar 交互、触控热区与高度」
一组用例在真实浏览器里派发了点击与键盘事件，断言 `onBack`/`onCartPress`/`onSharePress`/`onServicePress`/`onRightTextPress`
真的被调用，并用 `elementFromPoint` 探针验证了 44px 热区、相邻热区不重叠、各种配置高度都等于组件值 `nav-bar.height`（44）。
此前只有 `renderToStaticMarkup`（SSR）的静态结构检查。

**升级为 stable 需要**：补设计稿「标题栏」（Figma An7YbG0EWIpL2ha3r1Wd0B 4030:60946）的属性级对照表。

接手 T12：给 `nav-bar` 组三条旧描述补上可复核的出处（现为 Figma 节点；`packages/tokens/test/provenance.test.ts`
从本任务起检查 `nav-bar` 组）。提单页帧的标题行高 44（`25720:188900`），当时按 Q10 取 A 让本组件保持 42
（治理项 `rules.navBarHeightConflict`）；2026-10-28 已改为 44，见下。

2026-10-27 移除 `titleSize`（设计负责人决定）：标题栏只保留 16/18/500 一档，`large`（18/22/600、组件值 `nav-bar.title-large`）与示例 `large-title` 一并删除，提单页标题回落 16/18/500。同日起高度统一为 42（`min-height` 引用 `nav-bar.height`），上面 Q10 的高度冲突随之只剩「设计稿 44 / 组件 42」这一个待定项。

2026-10-28 设计负责人决定把 `nav-bar.height` 由 42 改为 44，Q10 结案（治理项 `rules.navBarHeightConflict`）：取提单页帧标题行 `25720:188900` 的 44（返回区 pad 10/0/10/9 + 24 图标），原先的 42 来自订单详情帧 `25708:176038` 与更早一版的实现。改 44 后两种页面的偏差方向互换：提单页头部 59 + 44 = 103 与帧一致；订单详情页（帧标题栏 42）比自己的帧高 2px，偏差记录在 `packages/blocks/src/templates/secondary/rules.md`（订单详情页与提单页共用这个骨架）。内部布局没有跟着改（仍是 `py-9` + `size.24` = 42），多出的 2px 由 `min-height` 均分到上下。

接手 T13：新增可选参数 `showService` 与回调 `onServicePress`（Figma `AJikPirZmrpaP59L6Gqhnn` 订单详情标题栏 `25708:176038` 右侧 `Headphones` 24，`25708:176044`），图标与购物车、分享同样排在右侧区里（gap 18、pad 9），颜色随 `appearance`；没有回调时图标仍画出但不可交互（`OptionalPressable`，元素带 `data-part="service"` 便于定位）。默认不变；示例 `service`，计算样式与可交互形态测试在 `packages/ui/test/browser/components.test.tsx` 末尾「NavBar showService」。同一标题栏右侧的红包（`25708:176045`）本任务没有做：它是帧里可见、没有还原的元素，不属于治理项 `rules.orderPagesStatesSource`（Q7 只管状态与去向），已单列在对照表 §6，交 T16 待设计负责人认可（接手 T14）。
