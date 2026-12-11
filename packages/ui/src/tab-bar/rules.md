# 底部导航（TabBar）使用规则

> 视觉源：Figma An7YbG0EWIpL2ha3r1Wd0B 3908:19561（Property 1=Default）

## 什么时候用

应用主框架的底部 Tab Bar，所有一级页面共用。

## 什么时候不用

- 二级及以下页面（商品详情、订单详情等）→ 不显示底部导航，用 `NavBar` 返回
- 页面内容区的 Tab 切换（同一页面切换不同内容分组，不是路由级导航）→ 不是这个组件，等未来的 `Tabs`/选项卡组件落地

## 变体选择

无布局变体。数据驱动：传入 `items` 列表即可，每项 `{ key, label, iconAsset?, badge?, variant? }`。

| 场景 | 用法 |
|------|------|
| **标准 tab（默认，也是唯一图标路径）**：图标 + 文案 | 每项传 `iconAsset`（`home`/`category`/`eat`/`rank`/`cart`/`mine`/`store` 之一），渲染 30×30 原始分层图，选中/未选中切换带「果冻弹跳」过渡动画，见「决策：图标统一精确复刻」与「决策：选中/未选中切换动画」 |
| App 五个一级页：首页、分类、吃什么、购物车、我的 | 同上，五项的 `iconAsset` 分别是 `home`/`category`/`eat`/`cart`/`mine`；页面骨架与组件文档默认示例都用这套 |
| 超市页中间位「叮咚便利」 | 传 `iconAsset: 'store'`：吉祥物位图 40×40、向上冒出 10；设计稿里这一项选中时文字不转品牌色（Figma AJikPirZmrpaP59L6Gqhnn 27004:55170，是否要高亮待设计负责人决定） |
| 需要角标提示（如购物车数量） | 该项传 `badge`，形状与 `Badge` 组件一致（`type`/`count`/`max`/`showZero`/`text`）；`variant:"ai"` 不适用 |
| 设计稿的"AI 广告位"（38×38 渐变圆+"Ai✦"文字） | 该项传 `variant: 'ai'`，不需要 `iconAsset`；这是组件保留的可选能力，**App 五个一级页不再使用**（设计负责人 2026-10-27 决定），见「决策：AI 广告位」 |
| 页面外层已经有一条 Home Indicator，不想重复叠加 | `showHomeIndicator={false}` |

## 关键 Props

- `value`/`defaultValue` + `onChange?({ key })`：受控/非受控选中值，与 `SelectButton` 同一套约定；
  可选（CONVENTIONS.md §3）——不传时仍可通过 `defaultValue` 切换（非受控），只是调用方收不到通知
- `onChange`：点击/键盘 Enter/Space 激活某个 tab 时触发；**方向键移动焦点不会触发它**（见下方
  「决策：手动激活」）
- `showHomeIndicator`：默认 `true`
- `ariaLabel`：`role="tablist"` 的无障碍名称，默认 `"主导航"`，可覆盖（CONVENTIONS.md §5）
- `items[].iconAsset`：标准 tab 必填（`variant:"ai"` 的广告位 tab 不传）；这是组件唯一的图标路径，
  选中/未选中切换有过渡动画，见「决策：选中/未选中切换动画」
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

## 决策：图标统一精确复刻（设计负责人 2026-10-27；2026-10-28 移除通用配色路径）

**底部导航只有一条图标路径：`iconAsset` 精确复刻。** 每个标准 tab 传 `iconAsset`
（`home`/`category`/`eat`/`rank`/`cart`/`mine`/`store` 之一），渲染 30×30 原始分层图——选中/未选中各是一套
图层组合（层序与位置见 `assets/layers.ts` 的注释），外层 30×30 容器按资产用不用裁切
（「吃什么」的 Union 轮廓略微溢出，容器不裁切，见 `assets/layers.ts` 的 `overflowHidden`）。

**历史（为什么曾经有过另一条路径，以及为什么被删掉）：** 设计稿底部导航的选中/未选中是两套不同的
多层渐变图形，而本设计系统的 `<Icon>` 是单色线性图标库（`currentColor` 换色，见 `icon/rules.md`），
表达不了这类图案。早期因此落地过两条并列路径：`iconAsset`（搬运原始分层 SVG，原样叠放渲染）和
「通用配色路径」（`icon`/`selectedIcon` 传 `<Icon>` 图标名，选中态只换颜色）。2026-10-27 设计负责人
决定五个一级页统一用 `iconAsset`；2026-10-28 进一步**直接删掉通用配色路径**（`icon`/`selectedIcon`
字段、`<Icon>` 兜底分支、对应示例与文档都不再保留）——底部导航现在只有精确复刻这一种图标，不会出现
同一屏混用 24px 单色线性图标和 30px 分层图的情况。需要新图标时，先按设计稿补 `iconAsset` 键与资产
（`assets/icon-asset-keys.ts` + `assets/layers.ts`），不是退回 `<Icon>`。

**渲染实现（Track C，fix-wave.md）：** 分层渲染用共享的 `packages/ui/src/layered-image.tsx`
（`LayerImg`/`LayeredImage`，与 `LocationBar` 的福利中心图形共用同一份实现），本组件不再自己维护
一份拷贝。`iconAsset` 枚举的键名集合单一来源到 `tab-bar/assets/icon-asset-keys.ts`（不含任何 `.svg`
导入），`tab-bar.contract.ts` 的 zod enum 从这里取，不各写一份相同的键名清单。

## 决策：图标尺寸固定 30px（精确复刻路径）

设计稿底部导航图标是 30×30px，`iconAsset` 路径直接按原尺寸渲染（`size['30']`）。这条路上不经过
`<Icon>`，所以不适用 `<Icon>` 的 12/16/24/32 四档；早期通用配色路径选 24px 的讨论随着 2026-10-28
移除那条路径一并作废。

## 决策：选中/未选中切换动画（设计负责人 2026-10-27；2026-10-28 调整为 70% + 果冻弹跳）

**方案：交叉淡入淡出 + 70% → 100% 的果冻回弹放大**，只作用于 `iconAsset` 图标，文字颜色同节奏过渡。

| 项 | 取值 | 依据 |
|---|---|---|
| 过渡对象 | 选中/未选中两套分层图（同时挂载、绝对定位重叠） | 两套图是不同图形组合，直接换图只能瞬切 |
| 动画范围（2026-10-28 修复） | **只有「刚被这个点击选中的那一颗图标」有果冻回弹**：从 70% 弹到 100%。上一个 tab 的未选中图标只做透明度淡入、不做缩放过渡；正在收起的两个图层（旧选中态图层、新 tab 的未选中底层）用快一档时长缩小淡出 | 设计负责人 2026-10-28：缩放 70% + 果冻弹跳；并修复「点下一个 tab 时，前一个 icon 也会弹一次」——回弹只属于被点中的那个图标 |
| 缩放比例 | 组件值 `tab-bar.icon-swap-scale`（0.7） | 动效参数不是尺寸，公共阶梯里没有对应档位，按「找不到才登记组件值」登记 |
| 缩放时长/缓动 | `motion.duration.slow`（250ms）+ 组件值 `tab-bar.icon-swap-easing`（`cubic-bezier(0.68, -0.55, 0.265, 1.55)`，easeInOutBack） | 带回弹的经典果冻曲线：先轻微回抽、再越过 100% 再回落；语义动效变量里没有带回弹的曲线，登记为组件值；慢一档时长让回弹看得清 |
| 透明度时长/缓动 | `motion.duration.normal`（200ms）+ `motion.easing.standard` | 交叉淡化比缩放跟手，避免切换瞬间两层都半透明的"糊影" |
| 文字颜色 | `text-secondary` → `text-brand`，200ms 标准缓动 | 与图标同步，避免图标动、文字瞬变 |
| 减少动效 | `prefers-reduced-motion: reduce` 时去掉过渡、直接切到最终状态 | 无障碍要求；最终视觉不变 |

实现上：`TabBarAssetIcon` 把 `spec.default`/`spec.selected` 两套图层都渲染进同一个 30×30 容器，由
`data-state`（`default`/`selected`）决定哪一套可见；过渡写在 `tab-bar-icon-swap.css`（组件目录内的
样式文件，由 `TabBar.tsx` import），时长/曲线/缩放都引用设计变量，不写字面量。按「状态 + 图层」分开
配过渡：

- `data-state="selected"` 的选中态图层（刚被点中的那一颗）：仅这一层带果冻回弹；
- `data-state="default"` 的未选中态图层（上一个 tab 恢复未选中）：只过渡透明度，缩放直接回到 100%
  （此时透明度从 0 开始，尺寸瞬变看不见）——这是 2026-10-28 修复的关键，避免"下一次点击又触发前一个
  icon 的动画"；
- 正在收起的两个图层：快一档（`motion.duration.fast`）+ 标准缓动缩小淡出，避免它们从透明度 1 时
  尺寸瞬跳。

两套图层始终 `aria-hidden`（图标是装饰，无障碍名称来自 tab 文案与 `aria-label`），动画不产生额外
读屏内容。

**为什么用 transition 而不是 keyframes 动画：** keyframes 会在组件首次挂载（打开页面）时也播放一次，
截图与首屏都多一次无意义动画；transition 只在 `data-state` 真正变化时触发，首屏直接是最终状态，
截图基准与首屏都稳定。状态切换是「两态互切」，transition 足够表达回弹（曲线本身可以过冲）。

**UI 走查要点**：切换时图标不能有位移（容器尺寸/位置不变）、不能遮挡相邻 tab、回弹过冲不能顶出 30×30
容器（`overflow:hidden` 的图标最多短暂放大到约 107%）；点击下一个 tab 时，上一个 tab 的未选中图标
只淡入、不能出现放大/弹跳（回归用例见 `components.test.tsx`「只有被点中的图标有 70% + 果冻弹跳」）；
减少动效开启时不得有任何过渡时间。

## 决策：AI 广告位改为 `variant: 'ai'`（fix round 1，P3-R19 控制方裁决推翻原结论）

> **2026-10-27 更新**：设计负责人决定五个一级页的底部导航统一为五个精确复刻标准 tab，中间一格是
> 「吃什么」而不是 AI 广告位，页面默认不再使用 `variant:'ai'`。本节保留的 `variant:'ai'` 仍是组件的
> 可用能力（有需要时显式传即可），但不再是页面默认样式。

**fix round 1 之前的结论（已推翻；原文见历史记录，这里只转述）：** 中间一格（38×38 渐变圆 + "Ai✦"
文字，无 label）点击时与其它 tab 共用同一个切换回调，只是视觉不同；task-11-rulings.md 裁决 2 第 4 条只在
中间按钮有自己的回调时才要求实现特殊中间按钮，所以当时不实现 `onCenterPress` 这类额外 API。这个渐变圆
本身也是 `<Icon>` 表达不了的多色渐变+文字合成图（见 `icon/rules.md`"需要多色/渐变效果"的例外），而裁决
给出的 `items` 数据形状里没有为这种"整格替换成一张自定义图片、不需要 label"的情况留字段——按字面执行，
`TabBar` 当时只落地标准的图标+文案 tab，不实现这个广告位变体。

**fix round 1 更正：** 上面这段推理的前提本身没有变（AI 广告位依然没有单独的回调，`<Icon>`
依然表达不了这个多色渐变+文字合成图），但结论"因此不实现"是过度延伸——"`<Icon>` 表达不了"只说明不能
用图标组件这条路径表达，不代表"不能把 `ai-circle.svg`/`ai-text.svg` 这两张静态图片
按原样搬运、绝对定位叠放渲染出来"（与 `iconAsset` 同一个技术手段，见上面「决策：图标统一精确复刻」）。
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

6-tab 版（含榜单）：

```tsx
<TabBar
  items={[
    { key: 'home', label: '首页', iconAsset: 'home' },
    { key: 'category', label: '分类', iconAsset: 'category' },
    { key: 'eat', label: '吃什么', iconAsset: 'eat' },
    { key: 'rank', label: '榜单', iconAsset: 'rank' },
    { key: 'cart', label: '购物车', iconAsset: 'cart', badge: { count: cartCount } },
    { key: 'mine', label: '我的', iconAsset: 'mine' },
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
- **给标准 tab 漏传 `iconAsset`**：这是唯一的图标路径，不传该 tab 不渲染图标（类型上仍是可选字段，
  因为 `variant:'ai'` 不需要它，属于文档层面的约定）
- **把 AI 广告位当成页面默认用法**：`variant:'ai'` 是保留的可选能力，五个一级页默认是五个标准 tab
- 图标不用 `iconAsset`、改成内联 SVG 或 `<img>`：`iconAsset` 是组件内部自带的静态资产，不是调用方
  自己内联；需要新图标时补资产键（见「决策：图标统一精确复刻」），不要绕开组件
- 给 `variant:'ai'` 的项额外传 `iconAsset`/`badge`（没有意义，渲染分支不会用到）
- 自己写动画/过渡去改 `iconAsset` 图标：切换动画由组件统一提供（见「决策：选中/未选中切换动画」），
  页面不要给 tab 图标再叠 `transition`

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 二级页面返回导航 | `NavBar` |
