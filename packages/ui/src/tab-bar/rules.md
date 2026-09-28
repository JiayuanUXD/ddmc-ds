# 底部导航（TabBar）使用规则

> 视觉源：ddds `src/components/底部导航/`（Figma node `3908:19561`，Property 1=Default）

## 什么时候用

应用主框架的底部 Tab Bar，所有一级页面共用。

## 什么时候不用

- 二级及以下页面（商品详情、订单详情等）→ 不显示底部导航，用 `NavBar` 返回
- 页面内容区的 Tab 切换（同一页面切换不同内容分组，不是路由级导航）→ 不是这个组件，等未来的 `Tabs`/选项卡组件落地

## 变体选择

无布局变体。数据驱动：传入 `items` 列表即可，每项 `{ key, label, icon?, selectedIcon?, iconAsset?, badge?, variant? }`。

| 场景 | 用法 |
|------|------|
| 标准 tab（图标 + 文案，通用配色路径） | 每项传 `icon`（`<Icon>` 图标名）+ `label` |
| 标准 tab 且需要与 ddds 像素级一致（fix round 1） | 该项额外传 `iconAsset`（`home`/`category`/`eat`/`rank`/`cart`/`mine` 之一），忽略 `icon`/`selectedIcon`，见「决策：iconAsset」 |
| 需要角标提示（如购物车数量） | 该项传 `badge`，形状与 `Badge` 组件一致（`type`/`count`/`max`/`showZero`/`text`）；`variant:"ai"` 不适用 |
| 选中态用不同图案（而不只是变色，仅通用配色路径） | 该项额外传 `selectedIcon`（`iconAsset` 存在时不生效） |
| ddds 的"AI 广告位"（38×38 渐变圆+"Ai✦"文字，fix round 1） | 该项传 `variant: 'ai'`，不需要 `icon`，见「决策：AI 广告位」 |
| 页面外层已经有一条 Home Indicator，不想重复叠加 | `showHomeIndicator={false}` |

## 关键 Props

- `value`/`defaultValue` + `onChange?({ key })`：受控/非受控选中值，与 `SelectButton` 同一套约定；
  可选（CONVENTIONS.md §3）——不传时仍可通过 `defaultValue` 切换（非受控），只是调用方收不到通知
- `onChange`：点击/键盘 Enter/Space 激活某个 tab 时触发；**方向键移动焦点不会触发它**（见下方
  「决策：手动激活」）
- `showHomeIndicator`：默认 `true`，与 ddds 一致
- `ariaLabel`：`role="tablist"` 的无障碍名称，默认 `"主导航"`，可覆盖（CONVENTIONS.md §5）
- `items[].icon`：标准 tab 必填（`variant:"ai"` 的广告位 tab 不需要，类型上放宽为可选）
- `items[].iconAsset`：可选，见「决策：iconAsset——精确复刻 ddds 图形」
- `items[].variant`：可选，`'ai'` 对应 ddds 广告位，见「决策：AI 广告位」

## 决策：tablist 语义 + 手动激活（task-11-rulings.md 裁决 1）

`role="tablist"` 包一组 `role="tab"`（WAI-ARIA APG tabs 模式），移动端 VoiceOver 会把 Tab Bar 的每一项
朗读成"标签，第 N 项，共 M 项"，这与"点了立刻跳转到对应页面"的移动端约定一致：

- **roving tabindex**：只有"激活"的 tab（不是"选中"的 tab——见下）能被 Tab 键聚焦到，其余 `tabindex="-1"`；
- **手动激活**：`ArrowLeft`/`ArrowRight` 移动焦点并越界回绕，`Home`/`End` 跳到首/尾项，但**都不会调用
  `onChange`**——Tab 是应用级导航（点一下就跳转整页），如果方向键移动焦点也连带跳转，键盘用户想用方向键
  "看一眼"其它 tab 的名字都会被强制导航走，体验比"点了没反应"更糟。`Enter`/`Space` 才真正激活（触发
  `onChange`），这是原生 `<button>` 自带的行为，不需要在 `onKeyDown` 里手动分支处理（与
  `select-button/SelectButton.tsx` 同样的理由）；
- **没有 tab panel**：ddds 的 tab 切的是整个路由/页面，不是同一页面里的内容面板，因此不渲染
  `aria-controls`（裁决 1 第 8 条：不要指向一个不存在的面板）。

`activeIndex`（roving tabindex 的落点）与"当前选中值"是两个分开维护的状态：选中值变化时（`commit`
触发，或受控 `value` 从外部变化），`activeIndex` 会跟着同步过去——tablist 的惯例是"当前选中的 tab
也是能被 Tab 键聚焦到的那个"；但方向键移动焦点时只更新 `activeIndex`、不触碰选中值，这正是"手动激活"
与 `SelectButton`（自动激活：方向键移动的同时就选中）的关键区别，实现上看 `TabBar.tsx` 的
`activeIndex`/`useEffect`。

## 决策：选中态视觉改由颜色区分，不复刻 ddds 的多层渐变图案

ddds 底部导航每个 tab 图标的选中/未选中态是两套完全不同的图形（如「首页」未选中是纯轮廓，选中是叠加
渐变色底的轮廓，见 `底部导航.tsx` 的 `TabIcon首页` 等）。本设计系统的 `<Icon>` 是单色线性图标库（通过
`currentColor` 换色，见 `icon/rules.md`），没有等价的"选中态专属图案"这个概念，也不应该为每个图标各
造一套渐变变体（违反"图标必须用 `<Icon>` 组件"里"需要多色/渐变效果"这条例外的适用范围——那条例外是
给福利中心这类真正复杂的插画用的，不是给每一个可能出现在 Tab Bar 上的图标都开洞）。改为纯粹用**颜色**
区分：

| 状态 | 图标颜色 | 文字颜色 | ddds 对应值（file:line） |
|------|---------|---------|--------------------------|
| 未选中 | `icon-primary`（`#1A1A1A`） | `text-secondary`（`#4D4D4D`） | 底部导航.tsx `home-default.svg` fill `#1A1A1A`；`TabItem` 未选中文字色 `dark.black70` |
| 选中 | `icon-brand`（`#00B740`） | `text-brand`（`#00B740`） | `底部导航.tsx` 第 309 行 `color: selected ? accentGreen.primary : dark.black70` |

`selectedIcon` 是可选的逃生舱：确实需要换一个不同图案（不只是换色）时才传，不传时选中态复用 `icon`。

**fix round 1（P3-R19/P3-R20）补充：`iconAsset`——精确复刻 ddds 图形，不是颜色区分的替代品，是并列的
另一条路径。** 上面这条"颜色区分"决策解决的是"`<Icon>` 这个单色线性图标库表达不了 ddds 的多层渐变
图案"这个根本限制，在这个限制仍然成立的前提下依然是本组件的**通用配色路径**（覆盖任意 `IconName`）。
但 P3-R19 的资产搬运裁决指出：ddds 实际渲染的这批分层 SVG（渐变背景层 + 轮廓层等）本身是可以按
`底部导航.tsx:51-55` 的 `LayerImg` 写法原样搬过来、绝对定位叠放的**静态图片资源**，不需要经过
`<Icon>` 的 `currentColor` 换色管线——"`<Icon>` 表达不了多色渐变"这个事实不等于"不能把整组图片按
原样导入渲染"，两者是不同的技术手段。因此新增 `iconAsset?: 'home'|'category'|'eat'|'rank'|'cart'|'mine'`
（仅覆盖 ddds 底部导航实际存在的 6 个标准 tab）：传入后忽略 `icon`/`selectedIcon`，改为 30×30 容器
（`size['30']`，与 ddds 完全一致，不再是 24px）+ 按 `tab-bar/assets/layers.ts` 里登记的层序/百分比
`inset` 叠放对应资产，选中/未选中状态对应 ddds 的两套图层组合，逐像素还原（见
`tab-bar/assets/layers.ts` 顶部注释与每个 key 的 file:line 引用）。不传 `iconAsset` 时完全不受影响，
继续走上面的颜色区分路径——这是本组件**文档化的通用兜底路径**：调用方用到 ddds 6 个标准 tab 之外的
图标（这个设计系统迟早会有的新增页面/新场景）时，`icon`/`selectedIcon` 仍然是唯一可用的方式。

**Track C（fix-wave.md）**：渲染这些层的 `LayerImg` 写法原来在本组件文件里单独实现了一份，`LocationBar`
的福利中心图形又实现了结构相同的另一份。两处收口到共享的 `packages/ui/src/layered-image.tsx`
（`LayerImg`/`LayeredImage`），本组件与 `LocationBar` 都改为消费它，不再各自维护拷贝。`iconAsset`
枚举的键名集合也单一来源到 `tab-bar/assets/icon-asset-keys.ts`（不含任何 `.svg` 导入），
`tab-bar.contract.ts` 的 zod enum 从那里取，不再和 `assets/layers.ts` 的 `TabBarIconAssetKey`
各自手写一份相同的 6 个键名。

## 决策：图标尺寸 24px（通用路径），或 30px（iconAsset 精确复刻路径）

ddds 底部导航图标是 30×30px（`底部导航.tsx` 第 65 行等）。`<Icon>` 组件固定只有 12/16/24/32 四档
（`icon/rules.md`），且该文档自己的「尺寸怎么选」表格明确写"导航栏、底部 Tab、主要操作图标 → `24`"——
这是 Icon 组件自己给出的官方指引，不是本组件临时拍板的估算值，选 24 而不是最接近 30 的 32，直接按这条
既有规则执行。**`iconAsset` 存在时不适用这条规则**：那条路径渲染的是搬运自 ddds 的原始资产（不经过
`<Icon>`），容器按 ddds 原尺寸 30×30（`size['30']`）精确复刻，见上一条决策。

## 决策：AI 广告位改为 `variant: 'ai'`（fix round 1，P3-R19 控制方裁决推翻原结论）

**fix round 1 之前的结论（已推翻，原文保留供参考）：** ddds 底部导航默认布局的中间一格是
`displayType: '全图片'`——38×38 渐变圆 + "Ai✦"文字，无 label，不是一个真正的"特殊中间按钮"：点击时
走的还是同一个 `onClick={() => onTabChange(tab)}`（`底部导航.tsx` 第 226-249 行），和其它 tab 共用
同一个回调，只是视觉不同。task-11-rulings.md 裁决 2 第 4 条明确"a special centre button: implement
it only if ddds 底部导航 has one, with its own callback"——ddds 这里没有自己的回调，不构成"特殊中间
按钮"，因此不实现 `onCenterPress` 这类额外 API。这个渐变圆本身也是 `<Icon>` 表达不了的多色渐变+文字
合成图（见 `icon/rules.md`"需要多色/渐变效果"的例外），而裁决给出的 `items` 数据形状
（`{ key, label, icon, selectedIcon?, badge? }`）里没有为这种"整格替换成一张自定义图片、不需要
label"的情况留字段——按字面执行，`TabBar` 只落地标准的图标+文案 tab，不实现这个广告位变体。

**fix round 1 更正：** 上面这段推理的前提本身没有变（ddds 依然没有为 AI 广告位单独发一个回调，`<Icon>`
依然表达不了这个多色渐变+文字合成图），但结论"因此不实现"是过度延伸——"`<Icon>` 表达不了"只说明不能
用图标组件这条路径表达，不代表"不能把 `ai-circle.svg`/`ai-text.svg` 这两张 ddds 实际渲染的静态图片
按原样搬运、绝对定位叠放渲染出来"（与 `iconAsset` 同一个技术手段，见上面「决策：iconAsset」）。
task-11-fix1-brief.md 的控制方裁决据此推翻了"不实现"的结论，接受 Part B §6 的方案：新增
`items[].variant?: 'ai'`——传入后：

- 渲染 `ai-circle.svg`（38×38，`tab-bar.ai-circle-size` 组件值，铺满容器，与 ddds 一致不用绝对定位）
  叠 `ai-text.svg`（换算自 `底部导航.tsx:183-194` 像素定位的百分比 `inset`，见
  `tab-bar/assets/layers.ts`），没有 label、没有 badge；
- **仍然参与和标准 tab 完全相同的 `onChange({ key })`/`aria-selected`/roving tabindex**——这正是
  ddds 本来就没有独立回调这件事的直接体现：不需要也不应该为它发明 `onCenterPress`，`commit(index)`
  对所有 `items` 一视同仁，`variant:'ai'` 只影响渲染分支，不影响交互分支；
- 没有可见文案，无障碍名称改用 `aria-label`（取 `label`，因此 `label` 在数据里仍然必填，即使不显示，
  见 `TabBarItemData.variant` 的类型注释）。

## 决策：Home Indicator——复用组件、始终"按需渲染"而不是"始终占位"

ddds 底部导航自己画一条硬编码的横条（`bottom:8, width:134, height:5`），容器总高固定 82px（44 tab 行 +
38），不管 `showHomeIndicator` 是否为 `false` 都不变——只是`false`时不画出那条横条，空间仍然保留。这个
82px 本身不是一个有意登记的设计变量，是"44 加上随手写的一个总高度"的副产品。

本组件改为**复用**已经落地的 `<HomeIndicator mode="light" />`（阶段 3 更早的任务已经做出这个组件，
专门用来在 mockup 场景还原这条横条，见 `home-indicator/rules.md`）：`showHomeIndicator` 为 `true`
（默认）时渲染它，为 `false` 时完全不渲染（不额外占位）。选择"不渲染就不占位"而不是"始终占位"，依据
是 ddds 自己的开发页用法——`src/dev/App.tsx`/`src/dev/component-docs/底部导航.tsx` 传
`showHomeIndicator={false}` 的场景，是因为外层的手机框 mockup 已经在别处统一放了一条 Home Indicator，
这里传 `false` 是为了不重复叠加，不是"保留一段空白"。`<HomeIndicator>` 自身的高度就是组件值
`layout.safe-area.bottom`（34px，见 `home-indicator.json`），与 ddds 的 82px 総高不完全相等（44+34=78
≠ 82），这是有意的——82 本身就不是一个该被复刻的设计意图，34px 才是真正语义化的"底部安全区"取值，
复用它而不是新造一个"TabBar 专属总高"组件值，与 `Menu.tsx` 用 `nav-bar.height` + `layout.safe-area.top`
算顶部偏移、不新造 `menu.top` 是同一个思路（见 task-10-report.md §7 的 fix round 1 说明）。

## 示例

```tsx
<TabBar
  items={[
    { key: 'home', label: '首页', icon: 'Home' },
    { key: 'category', label: '分类', icon: 'Category' },
    { key: 'cart', label: '购物车', icon: 'Cart', badge: { count: cartCount } },
    { key: 'mine', label: '我的', icon: 'User' },
  ]}
  value={currentTab}
  onChange={({ key }) => setCurrentTab(key)}
/>
```

与 ddds 像素级一致的应用主框架（`iconAsset` + `variant:'ai'`，fix round 1）：

```tsx
<TabBar
  items={[
    { key: 'home', label: '首页', icon: 'Home', iconAsset: 'home' },
    { key: 'category', label: '分类', icon: 'Category', iconAsset: 'category' },
    { key: 'ai', label: 'AI', variant: 'ai' },
    { key: 'cart', label: '购物车', icon: 'Cart', iconAsset: 'cart', badge: { count: cartCount } },
    { key: 'mine', label: '我的', icon: 'User', iconAsset: 'mine' },
  ]}
  value={currentTab}
  onChange={({ key }) => setCurrentTab(key)}
/>
```

## 常见误用

- 二级页面（商品详情、订单详情等）也显示底部导航（二级页面应隐藏，用 `NavBar` 返回）
- 方向键移动焦点时期待触发页面跳转（手动激活模式下方向键只移动焦点，Enter/Space 才激活）
- 给 `badge` 传裸数字（旧仓库 `badge?: number` 的写法）——本组件的 `badge` 是 Badge 数据形状的对象
  `{ count: n }`，不是裸数字
- 图标不用 `icon`/`selectedIcon` 传 `IconName`，改成内联 SVG 或 `<img>`（违反"图标必须用 `<Icon>`
  组件"）——`iconAsset`/`variant:'ai'` 是例外：它们渲染的是搬运自 ddds、组件内部自带的静态资产，不是
  调用方自己内联 SVG，不违反这条规则
- 给 `variant:'ai'` 的项额外传 `icon`/`iconAsset`/`badge`（没有意义，渲染分支不会用到）
- 给非 `variant:'ai'` 的标准 tab 漏传 `icon` 也不传 `iconAsset`（两者都没有时该 tab 不会渲染任何图标）

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 二级页面返回导航 | `NavBar` |
