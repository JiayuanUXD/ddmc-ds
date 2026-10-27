# 底部导航（TabBar）使用规则

> 视觉源：Figma An7YbG0EWIpL2ha3r1Wd0B 3908:19561（Property 1=Default）

## 什么时候用

应用主框架的底部 Tab Bar，所有一级页面共用。

## 什么时候不用

- 二级及以下页面（商品详情、订单详情等）→ 不显示底部导航，用 `NavBar` 返回
- 页面内容区的 Tab 切换（同一页面切换不同内容分组，不是路由级导航）→ 不是这个组件，等未来的 `Tabs`/选项卡组件落地

## 变体选择

无布局变体。数据驱动：传入 `items` 列表即可，每项 `{ key, label, icon?, selectedIcon?, iconAsset?, badge?, variant? }`。

| 场景 | 用法 |
|------|------|
| **App 五个一级页（默认）**：首页、分类、吃什么、购物车、我的 | 每项传 `iconAsset`（`home`/`category`/`eat`/`cart`/`mine`），30×30 原始分层图，选中/未选中切换带过渡动画，见「决策：图标统一精确复刻」与「决策：选中/未选中切换动画」 |
| 通用配色路径（6 个标准 tab 之外的图标兜底） | 每项传 `icon`（`<Icon>` 图标名）+ `label`，选中态用颜色区分，见「决策：选中态视觉改由颜色区分」 |
| 标准 tab 且要用原始分层图形 | 该项额外传 `iconAsset`（`home`/`category`/`eat`/`rank`/`cart`/`mine` 之一），忽略 `icon`/`selectedIcon` |
| 需要角标提示（如购物车数量） | 该项传 `badge`，形状与 `Badge` 组件一致（`type`/`count`/`max`/`showZero`/`text`）；`variant:"ai"` 不适用 |
| 选中态用不同图案（而不只是变色，仅通用配色路径） | 该项额外传 `selectedIcon`（`iconAsset` 存在时不生效） |
| 设计稿的"AI 广告位"（38×38 渐变圆+"Ai✦"文字） | 该项传 `variant: 'ai'`，不需要 `icon`；这是组件保留的可选能力，**App 五个一级页不再使用**（设计负责人 2026-10-27 决定），见「决策：AI 广告位」 |
| 页面外层已经有一条 Home Indicator，不想重复叠加 | `showHomeIndicator={false}` |

## 关键 Props

- `value`/`defaultValue` + `onChange?({ key })`：受控/非受控选中值，与 `SelectButton` 同一套约定；
  可选（CONVENTIONS.md §3）——不传时仍可通过 `defaultValue` 切换（非受控），只是调用方收不到通知
- `onChange`：点击/键盘 Enter/Space 激活某个 tab 时触发；**方向键移动焦点不会触发它**（见下方
  「决策：手动激活」）
- `showHomeIndicator`：默认 `true`
- `ariaLabel`：`role="tablist"` 的无障碍名称，默认 `"主导航"`，可覆盖（CONVENTIONS.md §5）
- `items[].icon`：标准 tab 必填（`variant:"ai"` 的广告位 tab 不需要，类型上放宽为可选）；五个一级页统一用
  `iconAsset`，不传它时 `icon` 是通用配色路径的兜底
- `items[].iconAsset`：可选；App 五个一级页默认传（见「决策：图标统一精确复刻」），选中/未选中切换
  有过渡动画，见「决策：选中/未选中切换动画」
- `items[].variant`：可选，`'ai'` 对应设计稿广告位；是可选用法，App 五个一级页不再使用，见「决策：AI 广告位」

## 决策：tablist 语义 + 手动激活（task-11-rulings.md 裁决 1）

`role="tablist"` 包一组 `role="tab"`（WAI-ARIA APG tabs 模式），移动端 VoiceOver 会把 Tab Bar 的每一项
朗读成"标签，第 N 项，共 M 项"，这与"点了立刻跳转到对应页面"的移动端约定一致：

- **roving tabindex**：只有"激活"的 tab（不是"选中"的 tab——见下）能被 Tab 键聚焦到，其余 `tabindex="-1"`；
- **手动激活**：`ArrowLeft`/`ArrowRight` 移动焦点并越界回绕，`Home`/`End` 跳到首/尾项，但**都不会调用
  `onChange`**——Tab 是应用级导航（点一下就跳转整页），如果方向键移动焦点也连带跳转，键盘用户想用方向键
  "看一眼"其它 tab 的名字都会被强制导航走，体验比"点了没反应"更糟。`Enter`/`Space` 才真正激活（触发
  `onChange`），这是原生 `<button>` 自带的行为，不需要在 `onKeyDown` 里手动分支处理（与
  `select-button/SelectButton.tsx` 同样的理由）；
- **没有 tab panel**：底部导航的 tab 切的是整个路由/页面，不是同一页面里的内容面板，因此不渲染
  `aria-controls`（裁决 1 第 8 条：不要指向一个不存在的面板）。

`activeIndex`（roving tabindex 的落点）与"当前选中值"是两个分开维护的状态：选中值变化时（`commit`
触发，或受控 `value` 从外部变化），`activeIndex` 会跟着同步过去——tablist 的惯例是"当前选中的 tab
也是能被 Tab 键聚焦到的那个"；但方向键移动焦点时只更新 `activeIndex`、不触碰选中值，这正是"手动激活"
与 `SelectButton`（自动激活：方向键移动的同时就选中）的关键区别，实现上看 `TabBar.tsx` 的
`activeIndex`/`useEffect`。

## 决策：选中态视觉改由颜色区分，不复刻设计稿的多层渐变图案

> **2026-10-27 更新**：设计负责人决定 App 五个一级页（首页、分类、吃什么、购物车、我的）统一走
> `iconAsset` 精确复刻（见下面「决策：图标统一精确复刻」），本章的「颜色区分」降级为**通用兜底路径**：
> 只用在 6 个标准 tab 之外的图标/场景，不再是页面底部导航的默认样式。本章的推理（`<Icon>` 表达不了
> 多层渐变）仍然成立，只是页面已经改用 `<Icon>` 之外的静态资产路径。

设计稿底部导航每个 tab 图标的选中/未选中态是两套完全不同的图形（如「首页」未选中是纯轮廓，选中是叠加
渐变色底的轮廓）。本设计系统的 `<Icon>` 是单色线性图标库（通过
`currentColor` 换色，见 `icon/rules.md`），没有等价的"选中态专属图案"这个概念，也不应该为每个图标各
造一套渐变变体（违反"图标必须用 `<Icon>` 组件"里"需要多色/渐变效果"这条例外的适用范围——那条例外是
给福利中心这类真正复杂的插画用的，不是给每一个可能出现在 Tab Bar 上的图标都开洞）。改为纯粹用**颜色**
区分：

| 状态 | 图标颜色 | 文字颜色 | 设计取值 |
|------|---------|---------|--------------------------|
| 未选中 | `icon-primary`（`#1A1A1A`） | `text-secondary`（`#4D4D4D`） | 图标 `#1A1A1A`；未选中文字色 `dark.black70` |
| 选中 | `icon-brand`（`#00B740`） | `text-brand`（`#00B740`） | 选中文字色 `accentGreen.primary`（未选中 `dark.black70`） |

`selectedIcon` 是可选的逃生舱：确实需要换一个不同图案（不只是换色）时才传，不传时选中态复用 `icon`。

**fix round 1（P3-R19/P3-R20）补充：`iconAsset`——原始分层图形，不是颜色区分的替代品，是并列的
另一条路径。** 上面这条"颜色区分"决策解决的是"`<Icon>` 这个单色线性图标库表达不了设计稿的多层渐变
图案"这个根本限制，在这个限制仍然成立的前提下依然是本组件的**通用配色路径**（覆盖任意 `IconName`）。
但 P3-R19 的资产搬运裁决指出：底部导航用到的这批分层 SVG（渐变背景层 + 轮廓层等）本身是可以
原样搬过来、绝对定位叠放的**静态图片资源**，不需要经过
`<Icon>` 的 `currentColor` 换色管线——"`<Icon>` 表达不了多色渐变"这个事实不等于"不能把整组图片按
原样导入渲染"，两者是不同的技术手段。因此新增 `iconAsset?: 'home'|'category'|'eat'|'rank'|'cart'|'mine'`
（仅覆盖底部导航的 6 个标准 tab）：传入后忽略 `icon`/`selectedIcon`，改为 30×30 容器
（`size['30']`，不再是 24px）+ 按 `tab-bar/assets/layers.ts` 里登记的层序/百分比
`inset` 叠放对应资产，选中/未选中状态对应两套图层组合（层序与位置的换算见
`tab-bar/assets/layers.ts` 顶部注释与各 key 的注释）。不传 `iconAsset` 时完全不受影响，
继续走上面的颜色区分路径——这是本组件**文档化的通用兜底路径**：调用方用到这 6 个标准 tab 之外的
图标（这个设计系统迟早会有的新增页面/新场景）时，`icon`/`selectedIcon` 仍然是唯一可用的方式。

**Track C（fix-wave.md）**：渲染这些层的 `LayerImg` 写法原来在本组件文件里单独实现了一份，`LocationBar`
的福利中心图形又实现了结构相同的另一份。两处收口到共享的 `packages/ui/src/layered-image.tsx`
（`LayerImg`/`LayeredImage`），本组件与 `LocationBar` 都改为消费它，不再各自维护拷贝。`iconAsset`
枚举的键名集合也单一来源到 `tab-bar/assets/icon-asset-keys.ts`（不含任何 `.svg` 导入），
`tab-bar.contract.ts` 的 zod enum 从那里取，不再和 `assets/layers.ts` 的 `TabBarIconAssetKey`
各自手写一份相同的 6 个键名。

## 决策：图标尺寸 24px（通用路径），或 30px（iconAsset 精确复刻路径）

设计稿底部导航图标是 30×30px。`<Icon>` 组件固定只有 12/16/24/32 四档
（`icon/rules.md`），且该文档自己的「尺寸怎么选」表格明确写"导航栏、底部 Tab、主要操作图标 → `24`"——
这是 Icon 组件自己给出的官方指引，不是本组件临时拍板的估算值，选 24 而不是最接近 30 的 32，直接按这条
既有规则执行。**`iconAsset` 存在时不适用这条规则**：那条路径渲染的是搬运来的原始资产（不经过
`<Icon>`），容器按原尺寸 30×30（`size['30']`），见上一条决策。

## 决策：图标统一精确复刻（设计负责人 2026-10-27）

**底部导航的五个 tab（首页、分类、吃什么、购物车、我的）统一用 `iconAsset` 精确复刻路径的样式**，
不再用通用配色路径的 24px 单色线性图标；页面骨架（`PrimaryTemplate`）与组件文档的默认示例都用同一套
数据，避免"文档里的默认样式"和页面不一致。具体：

- 五个 tab 各自传 `iconAsset`：`home`/`category`/`eat`/`cart`/`mine`，渲染 30×30 原始分层图
  （选中/未选中两套图层组合，见 `assets/layers.ts`）；
- 中间的「吃什么」是标准 tab（图标 + 文案），**不再是 AI 广告位**：之前 `PrimaryTemplate` 把中间一格
  渲染成 `variant:'ai'` 的渐变圆 + "Ai✦"，这次统一后五个一级页的底部导航是五个标准 tab。组件的
  `variant:'ai'` 能力保留（仍可显式使用，见「决策：AI 广告位」），只是页面默认不再用它；
- 「吃什么」页还没有落地页面配置，点击该 tab 的跳转载荷仍是中文页名「吃什么」（与之前一致，见
  `PrimaryTemplate` 的 `TAB_PAGES`）；
- 组件文档的默认示例同步换成精确复刻五 tab；通用配色路径单独留一个 `generic-icons` 示例，说明
  6 个标准 tab 之外的图标仍可用 `icon`/`selectedIcon` 兜底。

**为什么不再两套并存**：同一屏底部导航里混用 24px 单色图标和 30px 分层图，选中态一个变色、一个换图，
视觉上不统一；精确复刻资产本来就是按设计稿 1:1 搬过来的，页面用它是更诚实的还原方式。

## 决策：选中/未选中切换动画（设计负责人 2026-10-27）

**方案：交叉淡入淡出 + 轻微缩放（crossfade + pop）**，只作用于 `iconAsset` 路径的图标，文字颜色同节奏过渡。

| 项 | 取值 | 依据 |
|---|---|---|
| 过渡对象 | 选中/未选中两套分层图（同时挂载、绝对定位重叠） | 两套图是不同图形组合，直接换图只能瞬切 |
| 过渡方式 | 旧图层淡出并缩到 88%，新图层从 88% 放大到 100% 并淡入；方向反过来时对称 | 轻微"弹一下"给出选中反馈，不改变布局尺寸、不引起相邻 tab 跳动 |
| 时长 | `motion.duration.normal`（200ms） | 沿用既有语义动效值（与 Switch 的过渡同一档），不新增 token |
| 缓动 | `motion.easing.standard`（`cubic-bezier(0.4, 0, 0.2, 1)`） | 无明确"进入/退出"方向的状态切换用标准曲线 |
| 文字颜色 | `text-secondary` → `text-brand`，同时长过渡 | 与图标同步，避免图标动、文字瞬变 |
| 减少动效 | `prefers-reduced-motion: reduce` 时去掉过渡、直接切到最终状态 | 无障碍要求；最终视觉不变 |

实现上：`TabBarAssetIcon` 把 `spec.default`/`spec.selected` 两套图层都渲染进同一个 30×30 容器，由
`data-state`（`default`/`selected`）决定哪一套可见；过渡写在 `tab-bar-icon-swap.css`（组件目录内的
样式文件，由 `TabBar.tsx` import），时长/曲线用 `--motion-duration-normal`/`--motion-easing-standard`
两个设计变量，不写字面量。两套图层始终 `aria-hidden`（图标是装饰，无障碍名称来自 tab 文案与
`aria-label`），动画不产生额外读屏内容。

**动画不适用于通用配色路径**：那条路径是 `<Icon>` 换颜色/换图案，没有两套图层可交叉淡化；它只作为
兜底，见上一条决策。

**UI 走查要点**：切换时图标不能有位移（容器尺寸/位置不变）、不能遮挡相邻 tab、不能因缩放被 30×30 容器
裁掉（缩放只往小走，`overflow:hidden` 的容器也不会裁）；减少动效开启时不得有任何过渡时间。

## 决策：AI 广告位改为 `variant: 'ai'`（fix round 1，P3-R19 控制方裁决推翻原结论）

> **2026-10-27 更新**：设计负责人决定五个一级页的底部导航统一为五个精确复刻标准 tab，中间一格是
> 「吃什么」而不是 AI 广告位，页面默认不再使用 `variant:'ai'`。本节保留的 `variant:'ai'` 仍是组件的
> 可用能力（有需要时显式传即可），但不再是页面默认样式。

**fix round 1 之前的结论（已推翻；原文见历史记录，这里只转述）：** 中间一格（38×38 渐变圆 + "Ai✦"
文字，无 label）点击时与其它 tab 共用同一个切换回调，只是视觉不同；task-11-rulings.md 裁决 2 第 4 条只在
中间按钮有自己的回调时才要求实现特殊中间按钮，所以当时不实现 `onCenterPress` 这类额外 API。这个渐变圆
本身也是 `<Icon>` 表达不了的多色渐变+文字合成图（见 `icon/rules.md`"需要多色/渐变效果"的例外），而裁决
给出的 `items` 数据形状（`{ key, label, icon, selectedIcon?, badge? }`）里没有为这种"整格替换成一张
自定义图片、不需要 label"的情况留字段——按字面执行，`TabBar` 当时只落地标准的图标+文案 tab，不实现
这个广告位变体。

**fix round 1 更正：** 上面这段推理的前提本身没有变（AI 广告位依然没有单独的回调，`<Icon>`
依然表达不了这个多色渐变+文字合成图），但结论"因此不实现"是过度延伸——"`<Icon>` 表达不了"只说明不能
用图标组件这条路径表达，不代表"不能把 `ai-circle.svg`/`ai-text.svg` 这两张静态图片
按原样搬运、绝对定位叠放渲染出来"（与 `iconAsset` 同一个技术手段，见上面「决策：iconAsset」）。
task-11-fix1-brief.md 的控制方裁决据此推翻了"不实现"的结论，接受 Part B §6 的方案：新增
`items[].variant?: 'ai'`——传入后：

- 渲染 `ai-circle.svg`（38×38，`tab-bar.ai-circle-size` 组件值，铺满容器，不用绝对定位）
  叠 `ai-text.svg`（像素位置换算成百分比 `inset`，见
  `tab-bar/assets/layers.ts`），没有 label、没有 badge；
- **仍然参与和标准 tab 完全相同的 `onChange({ key })`/`aria-selected`/roving tabindex**——AI 广告位
  本来就没有独立回调：不需要也不应该为它发明 `onCenterPress`，`commit(index)`
  对所有 `items` 一视同仁，`variant:'ai'` 只影响渲染分支，不影响交互分支；
- 没有可见文案，无障碍名称改用 `aria-label`（取 `label`，因此 `label` 在数据里仍然必填，即使不显示，
  见 `TabBarItemData.variant` 的类型注释）。

## 决策：Home Indicator——复用组件、始终"按需渲染"而不是"始终占位"

本组件**复用**已经落地的 `<HomeIndicator mode="light" />`（阶段 3 更早的任务已经做出这个组件，
专门用来在 mockup 场景还原这条横条，见 `home-indicator/rules.md`）：`showHomeIndicator` 为 `true`
（默认）时渲染它，为 `false` 时完全不渲染（不额外占位）。传 `false` 的场景是外层的手机框 mockup 已经
在别处统一放了一条 Home Indicator，这里传 `false` 是为了不重复叠加，不需要保留一段空白。
`<HomeIndicator>` 自身的高度就是组件值 `layout.safe-area.bottom`（34px，见 `home-indicator.json`），
TabBar 的总高因此是 44 + 34 = 78；不另造一个"TabBar 专属总高"组件值，与 `Menu.tsx` 用 `nav-bar.height`
+ `layout.safe-area.top` 算顶部偏移、不新造 `menu.top` 是同一个思路（见 task-10-report.md §7 的 fix round 1 说明）。

## 示例

App 默认（五个一级页：精确复刻 tab + 购物车角标）：

```tsx
<TabBar
  items={[
    { key: 'home', label: '首页', iconAsset: 'home' },
    { key: 'category', label: '分类', iconAsset: 'category' },
    { key: 'eat', label: '吃什么', iconAsset: 'eat' },
    { key: 'cart', label: '购物车', iconAsset: 'cart', badge: { count: cartCount } },
    { key: 'mine', label: '我的', iconAsset: 'mine' },
  ]}
  value={currentTab}
  onChange={({ key }) => setCurrentTab(key)}
/>
```

通用配色路径（6 个标准 tab 之外的图标兜底，如新增的一级页面）：

```tsx
<TabBar
  items={[
    { key: 'home', label: '首页', icon: 'Home' },
    { key: 'category', label: '分类', icon: 'Category' },
    { key: 'newPage', label: '新页面', icon: 'NewPageIcon' },
    { key: 'cart', label: '购物车', icon: 'Cart', badge: { count: cartCount } },
    { key: 'mine', label: '我的', icon: 'User' },
  ]}
  value={currentTab}
  onChange={({ key }) => setCurrentTab(key)}
/>
```

AI 广告位（可选能力，五个一级页不再使用）：

```tsx
<TabBar
  items={[
    { key: 'home', label: '首页', iconAsset: 'home' },
    { key: 'category', label: '分类', iconAsset: 'category' },
    { key: 'ai', label: 'AI', variant: 'ai' },
    { key: 'cart', label: '购物车', iconAsset: 'cart', badge: { count: cartCount } },
    { key: 'mine', label: '我的', iconAsset: 'mine' },
  ]}
  value={currentTab}
  onChange={({ key }) => setCurrentTab(key)}
/>
```

## 常见误用

- 二级页面（商品详情、订单详情等）也显示底部导航（二级页面应隐藏，用 `NavBar` 返回）
- 方向键移动焦点时期待页面跳转（手动激活模式下方向键只移动焦点，Enter/Space 才激活）
- 给 `badge` 传裸数字（早期 `badge?: number` 的写法）——本组件的 `badge` 是 Badge 数据形状的对象
  `{ count: n }`，不是裸数字
- **五个一级页的底部导航又用回 `icon` 的 24px 单色线性图标**：这五个 tab 统一用 `iconAsset` 精确复刻
  （设计负责人 2026-10-27）；`icon` 只是 6 个标准 tab 之外的兜底
- **把 AI 广告位当成页面默认用法**：`variant:'ai'` 是保留的可选能力，五个一级页默认是五个标准 tab
- 图标不用 `icon`/`selectedIcon` 传 `IconName`，改成内联 SVG 或 `<img>`（违反"图标必须用 `<Icon>`
  组件"）——`iconAsset`/`variant:'ai'` 是例外：它们渲染的是搬运来的、组件内部自带的静态资产，不是
  调用方自己内联 SVG，不违反这条规则
- 给 `variant:'ai'` 的项额外传 `icon`/`iconAsset`/`badge`（没有意义，渲染分支不会用到）
- 给非 `variant:'ai'` 的标准 tab 漏传 `icon` 也不传 `iconAsset`（两者都没有时该 tab 不会渲染任何图标）
- 自己写动画/过渡去改 `iconAsset` 图标：切换动画由组件统一提供（见「决策：选中/未选中切换动画」），
  页面不要给 tab 图标再叠 `transition`

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 二级页面返回导航 | `NavBar` |
