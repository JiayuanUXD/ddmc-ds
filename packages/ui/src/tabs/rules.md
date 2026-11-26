# 选项卡（Tabs）使用规则

> 视觉源：Figma An7YbG0EWIpL2ha3r1Wd0B 8284:16424

## 什么时候用

页面内容区域的 Tab 切换：商品详情的"详情/参数/评价"，分类页的分类切换。

## 什么时候不用

- 带排序功能的筛选条 → 用 `分段筛选器`（本组件没有排序概念）
- 应用主框架的底部导航 → 用 `底部导航`（`TabBar`，那是路由级切换，手动激活，见其 rules.md）
- 互斥单选（地址、配送时段、规格） → 用 `选择按钮`（`SelectButton`，radiogroup 模式）

## 变体选择

**`orientation`（方向）：**

| 场景 | orientation |
|------|-------------|
| 页面顶部/内容区横向切换 | `horizontal`（默认） |
| 左侧固定分类导航（如分类页左栏） | `vertical` |

**横向列数：不设 `columns` prop，直接由 `items.length` 决定等分列数。**

设计稿「选项卡」用一个独立的「列数」变体（二列/三列/四列/五列/滚动），但它的取值表格是与 tab 数量
1:1 对应的（2 个→二列，3 个→三列……），从未出现"3 个 tab 却选四列"这种不匹配的真实用法。本组件
不重复发明这个冗余 prop，直接用 `items.length` 派生等分列数，`items` 是唯一的真相来源。

task-12-brief.md 明确把范围限定在"横向 2–4 等分列"，设计稿的"五列"与"滚动"（6 个及以上）不在本次
搬运范围内：当前实现对 5 个及以上 tab 的横向布局没有特殊处理（不会崩溃，但视觉/热区未验证），
不建议使用；确有需要时按设计稿的"滚动"变体单独排期。

## 关键 Props

- `items: { key, label }[]`：设计稿没有 badge，本组件也不支持——与 `TabBar`（有 `badge`）不同
- `value`/`defaultValue` + `onChange?({ key })`：受控/非受控选中值，与 `SelectButton`/`TabBar` 同一套约定；
  `onChange` 可选（CONVENTIONS.md §3）——不传时仍可通过 `defaultValue` 切换（非受控），只是调用方收不到通知
- `orientation`：默认 `horizontal`
- `'aria-label'`：**必填**，整组 tablist 的无障碍名称（如"商品详情标签"）；与 `TabBar` 不同——`TabBar`
  永远代表"主导航"可以内置固定文案，`Tabs` 出现在不同页面语境下没有统一名称，只能由调用方传入
- 只渲染标签条本身，**不渲染内容面板**：`items` 没有 `content` 字段，选中哪个 tab 之后展示什么内容
  由调用方自己组合（与 `TabBar` 不渲染路由页面是同一层次的取舍）

## 决策：自动激活（automatic activation），与 TabBar 的手动激活相反（task-12-rulings.md 裁决 2）

`role="tablist"` 包一组 `role="tab"`（WAI-ARIA APG tabs 模式），但激活方式与 `底部导航`/`TabBar`
的手动激活刻意相反：

- **自动激活**：方向键移动焦点的**同时**完成选中并调用 `onChange`——按一下方向键，页面内容立即跟着
  切换，这是"页面内容区域的 tab 切换"这个场景的标准键盘行为（与 `TabBar` 的"路由级导航，方向键只应该
  用来浏览、不该连带跳转"是不同的产品语境）；
- Home/End 同样是自动激活的一部分：跳到首/尾项的同时触发 `onChange`（`TabBar` 的 Home/End 只移动
  焦点，不触发 `onChange`）；
- 横向用 `ArrowLeft`/`ArrowRight`，竖向（`orientation="vertical"`）用 `ArrowUp`/`ArrowDown`，
  `aria-orientation="vertical"` 标记方向（横向是 WAI-ARIA 默认值，不显式设置该属性）；
- 越界回绕（`wrapIndex`，与 `TabBar`/`Menu` 同一算法，各自独立维护一份，不跨组件共享）；
- 因为自动激活时"焦点位置"与"选中值"永远是同一件事，`Tabs` 不需要像 `TabBar` 那样用一个独立的
  `activeIndex` state + `useEffect` 去追踪两者的偏离——`tabbableIndex` 直接从当前选中值算出即可，
  实现上比 `TabBar` 更简单。

## 决策：横向选中态下划线——absolute 定位而不是负 margin 重叠

视觉上 1px 绿色下划线与容器 0.5px 分隔线重叠。本组件
用 `position: absolute` + `bottom: 0`：Track B 之前，触控热区扩展是靠"padding + 负 margin"撑大
按钮自身的 padding box，下划线的 `bottom` 需要额外补偿这层扩展量；Track B 改用纯 CSS 的
`hit-area-min-y` 工具类（见下一条决策）后，热区扩展完全靠一个不参与布局的 `::before` 伪元素叠加，
按钮自身的 padding box 就是原始的 42px 内容高度，下划线的 `bottom:0` 天然落在这条线上，不需要再算
任何补偿量。

## 决策：触控热区——只纵向扩展，不横向扩展（task-12-rulings.md 裁决 4；Track B 改为纯 CSS 机制）

横向 tab 内容高度 42px（`paddingTop 12 + 文字行高 16 + paddingBottom 14`，设计取值）不足 44px 触控最小值。用 `packages/ui/src/styles.css` 的 `hit-area-min-y` 工具类
（CONVENTIONS.md §8）——一个纵向对称扩展、横向保持 100%（按钮自身宽度）不变的透明 `::before`，
`max(100%, var(--size-touch-min))`——**不**横向扩展：横向 tab 彼此贴边等分列宽，扩横向会跟相邻
tab 的热区重叠——"贴边"本身就是等分列的预期效果，不是"没扩到"的缺口。竖向分类行高 48px（设计取值）已经 ≥44px，同一个工具类在这里是 `max()` 天然的 no-op；两种朝向统一套用 `hit-area-min-y`
（不像旧的 `touchTargetExpansion(HORIZONTAL_CONTENT_HEIGHT_PX)`，需要在 JS 里手动拼出"42px 内容
高度"这个字面量，也需要按朝向分支判断要不要调用）。

## 决策：二列布局左右留白复用预登记组件值，三/四列不设内边距

设计稿二列布局左右各留白 60px，三列及以上不设内边距——这个值在阶段 2
任务 5 就已经按普查证据预登记为 `tab.padding-x-two-col`，本任务落地时按弃用流程改名
`tabs.padding-x-two-col`（组名与组件目录 kebab 名一致，task-12-rulings.md 裁决 1），取值原样保留；旧名留下的弃用别名
`tab.padding-x-two-col` 没有任何引用，2026-10-09 已删除。
`items.length === 2` 时应用这个内边距，3/4 时不应用，直接对应设计稿的列数表格。

## 决策：竖向模式的新组件值——rail 宽度、行高、未选中背景

设计稿竖向模式左侧栏固定 124px 宽、每项行高 48px、未选中背景
`#F3F3F3`。三个值都不在共享的尺寸/颜色阶梯里（尺寸阶梯到 44 后跳到 72；`#F3F3F3`
不精确匹配任何中性色阶，最接近的 `neutral.50` 是 `#F5F5F5`），按规则登记为新的组件值
`tabs.vertical-rail-width`/`tabs.vertical-row-height`/`tabs.vertical-inactive-bg`。选中态背景
复用既有语义色 `color.bg.card`（与设计稿的 `light.white` 同值），不重复登记。

## 示例

```tsx
import { Tabs } from '@ddmc-ds/ui'

// 商品详情页 Tab（横向三列）
<Tabs
  items={[
    { key: 'detail', label: '详情' },
    { key: 'params', label: '参数' },
    { key: 'reviews', label: '评价' },
  ]}
  value={activeKey}
  onChange={({ key }) => setActiveKey(key)}
  aria-label="商品详情标签"
/>

// 分类页左侧竖向导航
<Tabs
  orientation="vertical"
  items={categoryList}
  value={activeCategory}
  onChange={({ key }) => setActiveCategory(key)}
  aria-label="商品分类"
/>
```

## 常见误用

- 需要排序功能时用 `Tabs`（排序语义应用 `SegmentedFilter`）
- 期待方向键只移动焦点、不切换内容：`Tabs` 是自动激活，方向键移动的同时就会调用 `onChange`
  （如果需要"只浏览、不跳转"的语义，那是 `TabBar` 的场景）
- 给 `items` 传 `content` 字段指望组件帮忙渲染面板：`Tabs` 只渲染标签条，面板内容由调用方自己组合
- 用 `Tabs` 替代应用主框架的底部 Tab 导航（`TabBar` 有专属组件，手动激活语义也不同）
- 5 个及以上横向 tab 仍然强行使用：超出本任务范围（设计稿的"五列"/"滚动"未搬运）

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 带筛选/排序的条 | `SegmentedFilter` |
| 一级页面底部导航 | `TabBar`（底部导航） |
| 互斥单选 | `SelectButton`（选择按钮） |

## 搜索页组合

appearance="search"保留原稿32px视觉高度、16/18px字、14×3px短指示器；textSize="large"为18/22px regular，选中使用Medium。原有appearance默认布局、方向键和自动激活保持原样。

条目可传 `disabled: true`：保持显示、不可点击或键盘激活；共享roving-focus跳过禁用项。搜索页面的“问AI”依用户2026-11-17指示禁用。

搜索页签组间距20px，复用space.20，对应Figma SqyZjJ4dOJ6cPnzsD5iDFP 11840:216974。
