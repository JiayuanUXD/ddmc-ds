# 定位（LocationBar）使用规则

> 视觉源：ddds `src/components/定位/`（Figma node `22716:7743`）。**注意消歧义**：对应的是 ddds
> `src/components/定位` 这个组件，不是页面楼层 `src/blocks/定位栏`（那是包了一层业务事件的楼层，
> 阶段 3 任务 11 只迁移组件本身，见 task-11-rulings.md 裁决 3）。

## 什么时候用

首页顶部地址栏，显示收货地址 + 站点名称，含消息入口。固定叠在首页头图（深色/彩色背景）上。

## 什么时候不用

- 地址列表/编辑页 → 不用此组件，用 `Cell` + `NavBar`
- 此组件仅用于首页顶部固定位置，不要放在白色/浅色背景上（文字/图标固定反白，见「常见误用」）

## 变体选择

无布局变体，结构固定。只有 `address`/`site` 两个数据 prop，默认值取自 ddds 组件自身的示例值
（"张建创业工坊"/"唐镇站"）。

## 关键 Props

- `address`/`site`：可选，不传时使用 ddds 的示例默认值；地址超长时省略号截断（`min-w-0` +
  `overflow-hidden text-ellipsis whitespace-nowrap`，两层 flex 子元素都要 `min-w-0` 才能让截断
  真正生效）
- `onAddressClick`：点击地址区域（地址文字 + 站点胶囊 + 下拉箭头，是**同一个**点击目标，与 ddds
  一致）时触发
- `onMessageClick`：点击右侧消息图标时触发

## 决策：两个可选交互点都用 OptionalPressable，福利中心图形不是（task-11-rulings.md 裁决 3）

- **地址区域**：`onAddressClick` 缺席时渲染视觉相同但不可交互的 `<span>`（mockup 场景），不是渲染
  一个按下去没反应的假按钮（P1-R11）。
- **站点胶囊**：只是地址按钮内部的一个装饰性文字块（半透明底色 + 文字），ddds 里它和地址文字、下拉
  箭头共享同一个 `<button onClick={onAddressClick}>`（`定位.tsx` 第 30-61 行），**不是**独立的可点击
  目标——task-11-rulings.md 裁决 3"a station/site badge if ddds makes it tappable"这句话的"if"在
  ddds 里不成立，因此没有给它单独的 `onSiteClick` 之类的 API。
- **消息图标**：`onMessageClick` 缺席时同理不可交互。
- **福利中心装饰图形**（右侧带渐变底的圆形图标）：ddds 源码里这个元素是纯 `<div>`（`定位.tsx`
  第 66-94 行），从未有过 `onClick`，本组件的契约里也没有为它设计任何回调——它不是"回调恰好没传"的
  可选交互点，是**从设计上就没有交互语义**的纯装饰。因此不用 `OptionalPressable`（那是给"这个点击
  目标本来就是可选的"场景用的），直接渲染成 `aria-hidden` 的 `<div>`，不参与 Tab 顺序。

## 决策：福利中心图形简化为「渐变圆 + Icon(Gift) + 印章文字」

ddds 的福利中心图标是 3 层叠加的复杂插画（外层渐变圆 `welfare-outer1.svg` + 白色遮罩
`welfare-outer2.svg`（裁切内部插画的可见范围）+ 内部多色蔬果/丝带插画 `welfare-inner.svg`，共用了
6+ 种渐变/纯色）。本设计系统目前没有"组件自带一批多层插画资源"的先例（`packages/ui/src` 下任何组件
都没有自己的 `assets/*.svg`；`FrenzyPriceTag` 这类确实需要渐变的组件也都是用 CSS `linear-gradient`
+ 设计变量表达，不是导入图片资源），简化为两层：

1. **最外层渐变圆**：忠实还原——`welfare-outer1.svg` 的线性渐变（从上到下 `#FFF5F5` → `#FFD6D6`）
   两个色标都与 `color.red.50`/`color.red.150` 精确对应（ΔE2000=0），登记为组件值
   `location-bar.welfare-gradient`（`$type: "gradient"`，与 `frenzy-price-tag.badge-gradient`
   同样的写法）。
2. **内部插画**：简化成一个 `<Icon name="Gift" size={12} className="icon-brand">`——"福利/福利中心"
   语义上用礼物图标是合理的替代，不是从 ddds 数值推出来的，是本组件的判断（图标库里没有等价的蔬果/
   丝带插画，也不打算为一个纯装饰元素新增一整套图标）。
3. **"免费菜"印章文字**：保留（ddds 明确写了这行字，且阶段 2 census 已经为它登记了专属颜色
   `location-bar.badge-text`），字号/字重新增组件值 `location-bar.welfare-stamp-text`（6.5px、
   bold，ddds `定位.tsx` 第 88-91 行），颜色复用既有的 `badge-text`。两处未复刻的细节：
   - `letterSpacing: -0.5`——本仓库的 `$type: "typography"` 组合样式（`fontFamily`/`fontSize`/
     `lineHeight`/`fontWeight`）目前没有字间距这个字段，为一个纯装饰元素扩展 schema 不值得；
   - `fontFamily: '"Source Han Serif CN", "Noto Serif CJK SC", serif'`——ddds 这行字唯独用了衬线
     字体（配合下方丝带图形，做出"印章/证书"的质感），本仓库目前只有一套无衬线基础字族
     `font.family.base`，没有注册衬线字体，`welfare-stamp-text` 用的是 `font.family.base`，视觉上
     从"印章体"变成了普通无衬线小字。

这是一处明确的视觉简化，不是像素级 1:1 还原，已在 task-11-report.md 的对比表里逐条列出并标注差异，
供设计负责人复核。

## 决策：地址区域触控热区——扩展量只加在纵向

ddds 整条组件高度固定 24px（`定位.tsx` 第 27 行），远低于 44px 触控标准。地址区域的可点击宽度已经
足够大（`flex-1` 占满剩余空间），只在纵向用 `touchTargetExpansion(24)` 扩展（padding + 负 margin，
视觉不变），不需要横向扩展；消息图标是独立的 24×24 小图标，四边对称扩展到 44×44。两者相距足够远
（中间隔着福利中心装饰图形与 `space.12` 间距），扩展后不会互相重叠，也不会侵入福利中心的可见范围
（消息图标向左的扩展量 10px 小于两者间距 12px）。

## 示例

```tsx
<LocationBar
  address="上海市浦东新区世纪大道XX号"
  site="陆家嘴站"
  onAddressClick={() => navigate('/address')}
  onMessageClick={() => navigate('/message')}
/>
```

## 常见误用

- 在非首页顶部使用（此组件文字/图标固定反白，设计上叠于绿色/深色背景）
- 放在白色/浅色背景之外使用（文字/图标不可见）
- 用这个组件展示非地址信息
- 给福利中心装饰图形接回调（它在设计上就没有交互语义，见「决策」）

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 二级页面顶部导航 | `NavBar` |
| 地址列表行 | `Cell` |
