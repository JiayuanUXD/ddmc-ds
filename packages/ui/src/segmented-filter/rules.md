# 分段筛选器（SegmentedFilter）使用规则

## 搜索活动背景

appearance=search-overlay为36px搜索排序栏的透明表面；search-overlay-inverse同时反白文字和排序箭头，适配深色活动头图，交互与键盘行为不变。default与search保持原样。来源：Figma SqyZjJ4dOJ6cPnzsD5iDFP 11788:179886／11788:179817／11788:180024。

> 视觉源：设计稿组件「分段筛选器」（只有组件名，没有可对上的 Figma 节点号，契约
> 因此不填可选的 `figma` 字段——component-standard.md 规则 2，原文见历史记录）

## 什么时候用

列表页顶部的多维度筛选条（综合、价格、销量等），支持排序切换。

## 什么时候不用

- Tab 页签切换（非筛选/排序场景） → 用 `Tabs`（选项卡）
- 单一维度筛选 → 不需要此组件，直接用文字+箭头即可

## 变体选择

无布局变体。通过 `items` 配置筛选项，`sortable: true` 的项支持升序/降序切换。

## 关键 Props

- `items: { key, label, sortable? }[]`
- `value`/`defaultValue: { key, order }` + `onChange?({ key, order })`：受控/非受控，与其它
  value-holding 组件同一套约定，只是这里的值是一个对象（标识 + 排序方向），不是裸字符串；`onChange`
  可选（CONVENTIONS.md §3）——不传时仍可通过 `defaultValue` 切换（非受控），只是调用方收不到通知
- `order: 'default' | 'ascending' | 'descending'`：`default` 也是一个真实可选中的状态（对应设计稿
  的"默认"——选中但未排序，仅高亮），不是"没有值"的占位

## 决策：不是 tablist，每一项是一个真正的 button（task-12-rulings.md 裁决 3）

`分段筛选器` 与"选项卡"的使用场景是切开的（带排序功能的筛选条用分段筛选器，
纯 Tab 页签切换用选项卡），语义上更接近一排独立的工具栏按钮，不是一组互斥的内容面板切换器：

- 每一项是原生 `<button>`，激活项 `aria-pressed="true"`；
- **不用 roving tabindex**：每个按钮都在正常 Tab 顺序里（`tabIndex` 不做任何改写），与
  `Tabs`/`TabBar` 的 tablist 模式、`SelectButton` 的 radiogroup 模式都不同；
- `Enter`/`Space` 触发由原生 `<button>` 自带行为完成，不需要额外的 `onKeyDown` 分支（与
  `select-button/SelectButton.tsx`"原生按钮行为，组件不需要额外接线"同样的理由）。

## 决策：排序循环

```
if (item.key !== activeKey) { onChange(item.key, item.sortable ? '升序' : '默认'); return }
if (!item.sortable) return
const next = sortOrder === '默认' ? '升序' : sortOrder === '升序' ? '降序' : '升序'
onChange(item.key, next)
```

翻成本组件的英文标识符：

- 点击一个**不是**当前选中项的项：切到它，可排序项立即进入 `'ascending'`，普通项复位为 `'default'`；
- 点击**当前选中项**且 `sortable`：在 `'default' → 'ascending' → 'descending' → 'ascending'`
  之间循环（`nextSortOrder`）；
- 点击**当前选中项**但**不** `sortable`：不触发 `onChange`，原地不动。

## 决策：可访问名称随排序状态变化，且不能有浏览器插入的多余空格

task-12-rulings.md 裁决 3 的例子是"价格，升序"/"价格，降序"/"价格"三态（只有激活且 `sortable` 且
非 `default` 时才追加后缀）。第一版实现把可见 `{label}` 文本节点和一个 `sr-only` 的"，{orderLabel}"
span 并列放在同一个父 `<span>` 里，结果浏览器的"从内容计算无障碍名称"算法在文本节点与子元素的边界
插入了一个空格，实测名称变成 `"价格 ，升序"`（"格"和"，"之间多一个空格），不是"价格，升序"——这不是
测试断言太严格，是真的会被屏幕阅读器读出一个多余的停顿。

修复：可见的 `{label}` 改成整体包一层 `aria-hidden="true"`（视觉照常显示，但从无障碍名称计算里排除），
排序后缀改成一个**单独、自包含**的 `sr-only` span，内容是`"{label}，{orderLabel}"`完整拼好的一整段
文本（内部没有元素边界，天然不会被插入分隔空格）——无障碍名称因此只来自这一个 `sr-only` 节点，
不会被朗读两遍。未激活/不可排序/`order` 为 `default` 时不这样处理，直接渲染
`{label}` 纯文本即可（这几种情况下天然不需要后缀，不存在空格问题）。

## 方向箭头图标

使用共享 Icon 的 TriangleUp/TriangleDown，各自独立换色。12px 原生画布内的紧凑三角形墨迹为 6×4.5px，容器仅裁去透明留白，保持上下可见间距为 0.75px。

## 排序图标与交互（2026-11-04）

用户确认排序图标整体为 12×12px，flex 纵向居中，上下箭头间距 0.75px。两枚紧凑三角形的可见高度各 4.5px，仅裁去原生 SVG 画布的透明留白。

首次点击可排序项进入升序，之后在升序、降序之间交替，仅对应方向箭头为绿色，另一枚为灰色。未排序时两枚均灰色，不再同时高亮；点击普通选项时 order 为 default。

## 决策：颜色复用既有语义色，不新增组件值

- 绿色（激活文字/箭头）：`text-brand`/`icon-brand`，与 `color.brand.default`（`#00B740`）同值，
  精确等于设计稿的 `accentGreen.primary`；
- 灰色（未激活箭头）：`text-disabled`，与 `color.neutral.300`（`#B3B3B3`）同值，精确等于设计稿的
  `dark.black30`——虽然语义上叫"disabled"，取值恰好与这里"未激活/未排序"箭头需要的灰度吻合，复用
  现成的语义色比新登记一个数值相同的组件值更合适；
- 未激活文字：`text-primary`（`#1A1A1A`，等于设计稿的 `dark.black90`）。

尺寸通过 segmented-filter.sort-gap（0.75px）和 segmented-filter.sort-arrow-height（4.5px）补充；外框复用 size.icon.12。

## 决策：触控热区——只纵向扩展，不横向扩展（同 Tabs，task-12-rulings.md 裁决 4）

内容高度 42px（`paddingTop 12 + 文字/箭头行高 16 + paddingBottom 14`，设计取值）
不足 44px。用 `packages/ui/src/styles.css` 的 `hit-area-min-y` 工具类（Track B：CONVENTIONS.md
§8）纵向对称扩展到 44px；横向保持宿主自身宽度不变——等宽分段贴边排列，扩横向会跟相邻分段的热区
重叠。与旧的 JS 版本（`touchTargetExpansion`）不同，这个工具类不需要在 JS 里知道"内容高度是
42px"，`max(100%, var(--size-touch-min))` 由浏览器按按钮实际渲染高度解析。

## 示例

```tsx
import { SegmentedFilter } from '@ddmc-ds/ui'

<SegmentedFilter
  items={[
    { key: 'default', label: '综合' },
    { key: 'price', label: '价格', sortable: true },
    { key: 'sales', label: '销量', sortable: true },
  ]}
  value={filterValue}
  onChange={setFilterValue} // { key, order }
/>
```

## 常见误用

- 无排序需求的纯 Tab 切换用 `SegmentedFilter`（视觉上过重，应用 `Tabs`）
- 只有一个筛选维度时使用（单维度直接用文字+箭头即可）
- 给 `value`/`defaultValue` 只传 `key` 不传 `order`：类型要求两者一起给，需要"仅选中、未排序"时显式
  传 `order: 'default'`
- 期待点击当前选中且不可排序的项也会触发 `onChange`：这里是原地不动，不发任何回调

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 纯 Tab 页签切换 | `Tabs`（选项卡） |

受控 `value` 没有 `onChange` 时只展示静态项，不留下无效按钮；非受控用法仍可通过内部状态交互。

搜索页面使用search外观36px；排序箭头同样直接复用库12×12规格，禁止通过transform缩小。页面出处Figma SqyZjJ4dOJ6cPnzsD5iDFP 11840:220099；箭头尺寸遵守本库2026-11-04确认规则。
