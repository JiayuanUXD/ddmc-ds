# 分段筛选器（SegmentedFilter）使用规则

> 视觉源：ddds `src/components/分段筛选器/`（源码头部只写了组件名，没有标注 Figma 节点号，契约
> 因此不填 `figma` 字段——component-standard.md 规则 2：只在 ddds 源码点名节点时才填）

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
- `order: 'default' | 'ascending' | 'descending'`：`default` 也是一个真实可选中的状态（对应 ddds
  的"默认"——选中但未排序，仅高亮），不是"没有值"的占位

## 决策：不是 tablist，每一项是一个真正的 button（task-12-rulings.md 裁决 3）

`分段筛选器` 在 ddds rules.md 里明确与"选项卡"的使用场景切割开（"带排序功能的筛选条用分段筛选器，
纯 Tab 页签切换用选项卡"），语义上更接近一排独立的工具栏按钮，不是一组互斥的内容面板切换器：

- 每一项是原生 `<button>`，激活项 `aria-pressed="true"`；
- **不用 roving tabindex**：每个按钮都在正常 Tab 顺序里（`tabIndex` 不做任何改写），与
  `Tabs`/`TabBar` 的 tablist 模式、`SelectButton` 的 radiogroup 模式都不同；
- `Enter`/`Space` 触发由原生 `<button>` 自带行为完成，不需要额外的 `onKeyDown` 分支（与
  `select-button/SelectButton.tsx`"原生按钮行为，组件不需要额外接线"同样的理由）。

## 决策：排序循环与 ddds 完全一致（分段筛选器.tsx 第 42-51 行）

```
if (item.key !== activeKey) { onChange(item.key, '默认'); return }
if (!item.sortable) return
const next = sortOrder === '默认' ? '升序' : sortOrder === '升序' ? '降序' : '默认'
onChange(item.key, next)
```

翻成本组件的英文标识符：

- 点击一个**不是**当前选中项的项：切到它，排序状态复位为 `'default'`（不管它自己是否 `sortable`）；
- 点击**当前选中项**且 `sortable`：在 `'default' → 'ascending' → 'descending' → 'default'`
  之间循环（`nextSortOrder`，第 48-49 行的三元表达式）；
- 点击**当前选中项**但**不** `sortable`：不触发 `onChange`，原地不动（第 47 行 `if (!item.sortable)
  return`）。

## 决策：可访问名称随排序状态变化，且不能有浏览器插入的多余空格

task-12-rulings.md 裁决 3 的例子是"价格，升序"/"价格，降序"/"价格"三态（只有激活且 `sortable` 且
非 `default` 时才追加后缀）。第一版实现把可见 `{label}` 文本节点和一个 `sr-only` 的"，{orderLabel}"
span 并列放在同一个父 `<span>` 里，结果浏览器的"从内容计算无障碍名称"算法在文本节点与子元素的边界
插入了一个空格，实测名称变成 `"价格 ，升序"`（"格"和"，"之间多一个空格），不是"价格，升序"——这不是
测试断言太严格，是真的会被屏幕阅读器读出一个多余的停顿。

修复：可见的 `{label}` 改成整体包一层 `aria-hidden="true"`（视觉照常显示，但从无障碍名称计算里排除），
排序后缀改成一个**单独、自包含**的 `sr-only` span，内容是`"{label}，{orderLabel}"`完整拼好的一整段
文本（内部没有元素边界，天然不会被插入分隔空格）——无障碍名称因此只来自这一个 `sr-only` 节点，精确
等于 ddds 给出的例子，不会被朗读两遍。未激活/不可排序/`order` 为 `default` 时不这样处理，直接渲染
`{label}` 纯文本即可（这几种情况下天然不需要后缀，不存在空格问题）。

## 决策：方向箭头图标——从 ddds 路径几何派生 TriangleUp/TriangleDown 裸形图标族

ddds `SortArrows`（分段筛选器.tsx 第 10-32 行）是两个可以独立换色的三角形（`upColor`/`downColor`
分别控制），堆叠在一个 16×16 的容器里，中间留 1px 间隙。图标库里唯一形状相近的是 `Sorter`：
12/16px 是描边空心三角，24/32px 才是实心三角（同一个图标内部尺寸之间的画法都不统一），且**整份图标
只有一个 `currentColor`**，没法让上下两个三角形分别显示绿色/灰色——不满足"可独立换色"这个核心需求
（P3-R10/P3-R12 先例：不满足需求的临近图标不算"有匹配的库图标"）。

因此从 ddds 的路径几何（`M2 0L4 3H0L2 0Z` 上三角 / `M2 3L0 0H4L2 3Z` 下三角）派生出
`TriangleUp`/`TriangleDown` 两个裸形图标族，各自可以单独传 `className` 换色，4 档尺寸（12/16/24/32）
都按 12px 基准等比缩放（与 `Checks`/`Pluses`/`Minuses` 的既有派生手法一致）。

**堆叠细节**：两个 12px 图标各自画布内的可见墨迹都在 y=[3,9]（居中留白 3px），直接用 `gap` 堆叠会让
整体高度膨胀到 24px+，比 ddds 的 16×16 框高不少，连带把整行内容高度从 42px 撑到 50px+。改成让第二个
图标的容器 `marginTop: -spaceToPx('5')`，把它的墨迹"借位"上移到 y=[10,16]（相对整体），与第一个
图标墨迹 y=[3,9] 之间刚好留出 1px 间隙——与 ddds 的 `gap:1` 数值吻合，两个图标各自的透明留白部分
互相借位，整体仍然是标准的 12px `<Icon>` 尺寸，不是裁切或缩放。外层固定 16×16（`size['16']`），与
ddds 的 `SortArrows` 外框完全一致，行高节奏不受影响。

## 决策：箭头配色——选中且 sortable 且 order 为 default 时两个箭头都是绿色，不是灰色

容易看漏的一个细节（ddds 分段筛选器.tsx 第 67-78 行）：

| 状态 | 上箭头 | 下箭头 |
|------|--------|--------|
| 未选中，或选中但不可排序 | 灰（`text-disabled`） | 灰（`text-disabled`） |
| 选中 + 可排序 + `order='default'` | **绿**（`icon-brand`） | **绿**（`icon-brand`） |
| 选中 + 可排序 + `order='ascending'` | 绿 | 灰 |
| 选中 + 可排序 + `order='descending'` | 灰 | 绿 |

"选中但还没排序"这一档两个箭头都会先整体高亮成绿色（提示"这一项可以点击排序"），只有真正点进
升序/降序之后，才只有对应方向的那一个箭头保持绿色、另一个回落灰色。不是"未激活时才双灰、激活后
一律按方向单绿"这么简单，实现时容易漏掉"激活+default"这一档。

## 决策：颜色复用既有语义色，不新增组件值

- 绿色（激活文字/箭头）：`text-brand`/`icon-brand`，与 `color.brand.default`（`#00B740`）同值，
  精确等于 ddds 的 `accentGreen.primary`；
- 灰色（未激活箭头）：`text-disabled`，与 `color.neutral.300`（`#B3B3B3`）同值，精确等于 ddds 的
  `dark.black30`——虽然语义上叫"disabled"，取值恰好与这里"未激活/未排序"箭头需要的灰度吻合，复用
  现成的语义色比新登记一个数值相同的组件值更合适；
- 未激活文字：`text-primary`（`#1A1A1A`，等于 ddds `dark.black90`）。

因此本组件**没有新增 `segmented-filter.json` 组件值文件**——尺寸（12/14 padding、3 间距、16 箭头框、
5 堆叠偏移、0.5 分隔线）与颜色全部能从既有的 size/space/color 语义阶梯精确取到，不需要登记任何
组件专属的新值。

## 决策：触控热区——只纵向扩展，不横向扩展（同 Tabs，task-12-rulings.md 裁决 4）

内容高度 42px（`paddingTop 12 + 文字/箭头行高 16 + paddingBottom 14`，分段筛选器.tsx 第 90-91 行）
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
- 期待点击当前选中且不可排序的项也会触发 `onChange`：ddds 这里是原地不动，不发任何回调

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 纯 Tab 页签切换 | `Tabs`（选项卡） |
