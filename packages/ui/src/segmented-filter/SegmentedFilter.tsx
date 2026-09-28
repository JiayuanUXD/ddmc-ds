// 视觉源：ddds `src/components/分段筛选器/分段筛选器.tsx`。没有 Figma node 注释（源码头部只写
// "Figma component: 分段筛选器 (Segmented Control)"，没给节点号），契约按 component-standard.md
// 规则 2 不填 figma 字段。
import { useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import { spaceToPx, touchTargetExpansion } from '../token-values.js'
import { segmentedFilterContract } from './segmented-filter.contract.js'

export type SortOrder = 'default' | 'ascending' | 'descending'

export interface SegmentedFilterItemData {
  /** 标识，传给 onChange 回调；也是 value/defaultValue.key 比对的依据 */
  key: string
  /** 文案 */
  label: string
  /** true 时，这一项被选中后再次点击会在 default→ascending→descending→default 之间循环切换，
   * 并显示方向箭头（ddds 分段筛选器.tsx 第 107 行 `item.sortable && <SortArrows .../>`）；
   * 不传或 false 时点击只切换选中项，不显示箭头 */
  sortable?: boolean
}

export interface SegmentedFilterValue {
  key: string
  order: SortOrder
}

export interface SegmentedFilterProps {
  items: SegmentedFilterItemData[]
  /** 受控当前选中值+排序方向 */
  value?: SegmentedFilterValue
  /** 非受控默认选中值+排序方向，仅用于首次渲染 */
  defaultValue?: SegmentedFilterValue
  onChange?: (payload: SegmentedFilterValue) => void
  className?: string
}

const markers = componentMarkers(segmentedFilterContract)

/** ddds 分段筛选器.tsx 第 48-49 行的排序循环：
 * `sortOrder === '默认' ? '升序' : sortOrder === '升序' ? '降序' : '默认'`。导出供单测直接验证。 */
export function nextSortOrder(order: SortOrder): SortOrder {
  if (order === 'default') return 'ascending'
  if (order === 'ascending') return 'descending'
  return 'default'
}

const ORDER_LABEL: Record<'ascending' | 'descending', string> = { ascending: '升序', descending: '降序' }

// 内容高度 42px（paddingTop 12 + 文字/箭头行高 16 + paddingBottom 14，ddds 分段筛选器.tsx 第 90-91
// 行）不足 44px，纵向扩展触控热区；横向不扩展（同 tabs/Tabs.tsx 的理由：等宽分段贴边排列，扩横向
// 会跟相邻分段的热区重叠）。
const CONTENT_HEIGHT_PX = spaceToPx('12') + spaceToPx('16') + spaceToPx('14')
const verticalExpand = touchTargetExpansion(CONTENT_HEIGHT_PX)

/** 方向箭头（ddds 分段筛选器.tsx 第 10-32 行 SortArrows）：两个可独立换色的三角形图标堆叠。
 * 图标库没有"可独立换色的上下箭头对"这个图形（唯一的候选 Sorter 图标在 12/16px 是描边空心三角、
 * 24/32px 才是实心三角，且始终整份一个 currentColor，没法让上下两个箭头分别显示绿色/灰色——见
 * rules.md「决策：方向箭头图标」），因此从 ddds 的三角形路径几何派生出 TriangleUp/TriangleDown
 * 两个裸形图标族（P3-R10/P3-R12 先例），各自可以单独传 className 换色。
 *
 * 两个 12px 图标的可见墨迹在各自 12×12 画布内都是 y=[3,9]（居中留白，见图标 svg 源码），直接堆叠
 * `gap` 会让方向箭头这个整体（24px+）比 ddds 的 16×16 框高不少；这里让第二个图标的容器
 * `marginTop: -spaceToPx('5')`，把它的墨迹上移到 y=[10,16]（相对整体），与第一个图标的墨迹
 * y=[3,9] 之间留出 1px 间隙——与 ddds 的 `gap:1` 数值吻合，两个图标各自的透明留白部分互相"借位"，
 * 整体仍然是标准的 12px Icon 尺寸，不是裁切或缩放。外层固定 16×16（`size['16']`），与 ddds 的
 * SortArrows 外框完全一致，行高节奏（42px）因此不受影响。 */
function SortArrows({ upClassName, downClassName }: { upClassName: string; downClassName: string }) {
  return (
    <span aria-hidden className="flex h-16 w-16 shrink-0 flex-col items-center justify-center">
      <Icon name="TriangleUp" size={12} className={upClassName} />
      <span style={{ marginTop: -spaceToPx('5') }}>
        <Icon name="TriangleDown" size={12} className={downClassName} />
      </span>
    </span>
  )
}

/**
 * 列表页顶部的多维度筛选/排序条。**不是 tablist**（task-12-rulings.md 裁决 3）：每一项是一个真正的
 * `<button>`，激活项 `aria-pressed="true"`；不用 roving tabindex，每个按钮都在正常 Tab 顺序里
 * （与 Tabs/TabBar 的 tablist 模式、SelectButton 的 radiogroup 模式不同——这里更接近一排独立的工具栏
 * 按钮，Enter/Space 由原生 `<button>` 自带行为触发，不需要额外的 `onKeyDown` 分支）。
 *
 * 排序循环与 ddds 完全一致（分段筛选器.tsx 第 42-51 行 `handleClick`）：
 * - 点击一个不是当前选中项的项：切到它，排序状态复位为 `'default'`；
 * - 点击当前选中项且 `sortable`：在 `default→ascending→descending→default` 之间循环
 *   （{@link nextSortOrder}）；
 * - 点击当前选中项但不 `sortable`：不触发 `onChange`（原地不动，ddds 第 47 行 `if (!item.sortable)
 *   return`）。
 *
 * 可排序项的无障碍名称随排序状态变化（task-12-rulings.md 裁决 3："价格，升序"/"价格，降序"/"价格"）：
 * 激活且非 `default` 时，在可见 label 后面追加一个 `sr-only` 的"，升序"/"，降序"文字节点——
 * 无障碍名称是可见文本与 `sr-only` 文本拼接的结果（WCAG 2.5.3 label-in-name，与
 * location-bar/LocationBar.tsx 的 `sr-only` 前缀同一手法），不用 `aria-label` 整体覆盖掉可见文案。
 */
export function SegmentedFilter({ items, value, defaultValue, onChange, className }: SegmentedFilterProps) {
  const [internal, setInternal] = useState(defaultValue)
  const isControlled = value !== undefined
  const current = isControlled ? value : internal

  function commit(item: SegmentedFilterItemData): void {
    let nextOrder: SortOrder
    if (item.key !== current?.key) {
      nextOrder = 'default'
    } else if (!item.sortable) {
      return
    } else {
      nextOrder = nextSortOrder(current?.order ?? 'default')
    }
    const next: SegmentedFilterValue = { key: item.key, order: nextOrder }
    if (!isControlled) setInternal(next)
    onChange?.(next)
  }

  return (
    <div
      {...markers}
      className={['flex w-full items-stretch bg-card', className].filter(Boolean).join(' ')}
      style={{ borderBottomWidth: vars.size['0-5'], borderBottomStyle: 'solid', borderBottomColor: vars.color.border.default }}
    >
      {items.map((item) => {
        const selected = item.key === current?.key
        const order: SortOrder = selected ? (current?.order ?? 'default') : 'default'
        const sortable = item.sortable === true
        const showOrderSuffix = selected && sortable && order !== 'default'
        // ddds 分段筛选器.tsx 第 69-78 行：选中且 sortable 且 order 为默认时，上下箭头都是绿色
        // （不是灰色）；只有真正处于升序/降序时，才只有对应方向那一个箭头变绿，另一个回到灰色。
        const bothGreen = selected && sortable && order === 'default'
        const upClassName = bothGreen || order === 'ascending' ? 'icon-brand' : 'text-disabled'
        const downClassName = bothGreen || order === 'descending' ? 'icon-brand' : 'text-disabled'

        return (
          <button
            key={item.key}
            type="button"
            aria-pressed={selected}
            onClick={() => commit(item)}
            className="relative flex min-w-0 flex-1 items-center justify-center gap-3 bg-transparent"
            style={{
              paddingTop: spaceToPx('12') + verticalExpand,
              paddingBottom: spaceToPx('14') + verticalExpand,
              marginTop: -verticalExpand,
              marginBottom: -verticalExpand,
            }}
          >
            <span className={selected ? 'type-header-14 text-brand whitespace-nowrap' : 'type-standard-14 text-primary whitespace-nowrap'}>
              {showOrderSuffix ? (
                // 浏览器的"从内容计算无障碍名称"算法会在拼接兄弟节点/元素边界的文本时插入一个空格
                // （即使源码里两段文本之间没有任何空白），实测 "{label}" + "<span class='sr-only'>，
                // {orderLabel}</span>" 会得到 "价格 ，升序"（"格"与"，"之间多一个空格），不是
                // "价格，升序"。改成整段可访问名称只来自唯一一个 sr-only 文本节点（内部没有元素
                // 边界，天然不会被插入分隔空格），可见的"{label}"另外用 aria-hidden 渲染，从无障碍
                // 名称计算里排除，不会造成重复朗读。
                <>
                  <span aria-hidden="true">{item.label}</span>
                  <span className="sr-only">
                    {item.label}，{ORDER_LABEL[order as 'ascending' | 'descending']}
                  </span>
                </>
              ) : (
                item.label
              )}
            </span>
            {sortable && <SortArrows upClassName={upClassName} downClassName={downClassName} />}
          </button>
        )
      })}
    </div>
  )
}
