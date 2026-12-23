// 视觉源：设计稿组件「分段筛选器」（Segmented Control）。没有可对上的 Figma 节点号，可选的
// figma 字段不填（component-standard.md 规则 2）。
import { useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import './segmented-filter.css'
import { segmentedFilterMeta } from './segmented-filter.meta.js'

export type SortOrder = 'default' | 'ascending' | 'descending'

export interface SegmentedFilterItemData {
  /** 标识，传给 onChange 回调；也是 value/defaultValue.key 比对的依据 */
  key: string
  /** 文案 */
  label: string
  /** true 时，这一项被选中后再次点击会在 default→ascending→descending→ascending 之间循环切换，
   * 并显示方向箭头（可排序项才显示箭头）；
   * 不传或 false 时点击只切换选中项，不显示箭头 */
  sortable?: boolean
}

export interface SegmentedFilterValue {
  key: string
  order: SortOrder
}

export interface SegmentedFilterProps {
  items: SegmentedFilterItemData[]
  appearance?: 'default' | 'search' | 'search-overlay' | 'search-overlay-inverse'
  /** 受控当前选中值+排序方向 */
  value?: SegmentedFilterValue
  /** 非受控默认选中值+排序方向，仅用于首次渲染 */
  defaultValue?: SegmentedFilterValue
  onChange?: (payload: SegmentedFilterValue) => void
  className?: string
}

const markers = componentMarkers(segmentedFilterMeta)

/** 排序循环：
 * `sortOrder === '默认' ? '升序' : sortOrder === '升序' ? '降序' : '升序'`。导出供单测直接验证。 */
export function nextSortOrder(order: SortOrder): SortOrder {
  if (order === 'default') return 'ascending'
  if (order === 'ascending') return 'descending'
  return 'ascending'
}

const ORDER_LABEL: Record<'ascending' | 'descending', string> = { ascending: '升序', descending: '降序' }

// 内容高度 42px（paddingTop 12 + 文字/箭头行高 16 + paddingBottom 14，设计取值）不足 44px，用 `hit-area-min-y` 工具类（Track B：CONVENTIONS.md §8）纵向扩展触控热区；横向
// 不扩展（同 tabs/Tabs.tsx 的理由：等宽分段贴边排列，扩横向会跟相邻分段的热区重叠）。

/** 两枚紧凑三角形只裁掉原生画布的透明留白，整体 12×12、间距 0.75px。 */
function SortArrows({ upClassName, downClassName }: { upClassName: string; downClassName: string }) {
  const content = (
    <span
      aria-hidden
      className="ddmc-sort-arrows flex h-12 w-12 shrink-0 flex-col items-center justify-center"
    >
      <span className="ddmc-sort-arrow">
        <Icon name="TriangleUp" size={12} className={upClassName} />
      </span>
      <span className="ddmc-sort-arrow">
        <Icon name="TriangleDown" size={12} className={downClassName} />
      </span>
    </span>
  )
  return content
}

/**
 * 列表页顶部的多维度筛选/排序条。**不是 tablist**（task-12-rulings.md 裁决 3）：每一项是一个真正的
 * `<button>`，激活项 `aria-pressed="true"`；不用 roving tabindex，每个按钮都在正常 Tab 顺序里
 * （与 Tabs/TabBar 的 tablist 模式、SelectButton 的 radiogroup 模式不同——这里更接近一排独立的工具栏
 * 按钮，Enter/Space 由原生 `<button>` 自带行为触发，不需要额外的 `onKeyDown` 分支）。
 *
 * 排序循环：
 * - 点击一个不是当前选中项的项：切到它，排序项立即进入升序，普通项复位为 `'default'`；
 * - 点击当前选中项且 `sortable`：在 `default→ascending→descending→ascending` 之间循环
 *   （{@link nextSortOrder}）；
 * - 点击当前选中项但不 `sortable`：不触发 `onChange`（原地不动）。
 *
 * 可排序项的无障碍名称随排序状态变化（task-12-rulings.md 裁决 3："价格，升序"/"价格，降序"/"价格"）：
 * 激活且非 `default` 时，在可见 label 后面追加一个 `sr-only` 的"，升序"/"，降序"文字节点——
 * 无障碍名称是可见文本与 `sr-only` 文本拼接的结果（WCAG 2.5.3 label-in-name，与
 * location-bar/LocationBar.tsx 的 `sr-only` 前缀同一手法），不用 `aria-label` 整体覆盖掉可见文案。
 */
export function SegmentedFilter({
  items,
  appearance = 'default',
  value,
  defaultValue,
  onChange,
  className,
}: SegmentedFilterProps) {
  const inverse = appearance === 'search-overlay-inverse'
  const overlay = appearance === 'search-overlay' || inverse
  const search = appearance !== 'default'
  const [internal, setInternal] = useState(defaultValue)
  const isControlled = value !== undefined
  const current = isControlled ? value : internal

  function commit(item: SegmentedFilterItemData): void {
    let nextOrder: SortOrder
    if (item.key !== current?.key) {
      nextOrder = item.sortable ? 'ascending' : 'default'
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
      className={['flex w-full items-stretch', overlay ? 'bg-transparent' : 'bg-card', className].filter(Boolean).join(' ')}
      style={{
        borderBottomWidth: search ? 0 : vars.size['0-5'],
        borderBottomStyle: 'solid',
        borderBottomColor: vars.color.border.divider,
      }}
    >
      {items.map((item) => {
        const selected = item.key === current?.key
        const order: SortOrder = selected ? (current?.order ?? 'default') : 'default'
        const sortable = item.sortable === true
        const showOrderSuffix = selected && sortable && order !== 'default'
        const upClassName =
          inverse ? 'text-inverse' : order === 'ascending' ? 'icon-brand' : search ? 'text-tertiary' : 'text-disabled'
        const downClassName =
          inverse ? 'text-inverse' : order === 'descending' ? 'icon-brand' : search ? 'text-tertiary' : 'text-disabled'

        const interactive = !isControlled || Boolean(onChange)
        const Item = interactive ? 'button' : 'span'
        return (
          <Item
            key={item.key}
            type={interactive ? 'button' : undefined}
            aria-pressed={interactive ? selected : undefined}
            onClick={interactive ? () => commit(item) : undefined}
            className={[
              'hit-area-min-y relative flex min-w-0 flex-1 items-center justify-center gap-3 bg-transparent text-center',
              search ? 'h-36' : 'pt-12 pb-14',
            ].join(' ')}
          >
            <span
              className={[
                search || selected ? 'type-header-14' : 'type-standard-14',
                inverse ? 'text-inverse' : selected ? 'text-brand' : 'text-primary',
                'whitespace-nowrap',
              ].join(' ')}
            >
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
            {sortable && (
              <SortArrows upClassName={upClassName} downClassName={downClassName} />
            )}
          </Item>
        )
      })}
    </div>
  )
}

/** 搜索排序器内部视觉参考，不作为独立库组件注册。 */
export function SearchSortIndicatorVisual({ direction = 'none' }: { direction?: 'none' | 'asc' | 'desc' }) {
  return (
    <SortArrows
      upClassName={direction === 'asc' ? 'icon-brand' : 'text-tertiary'}
      downClassName={direction === 'desc' ? 'icon-brand' : 'text-tertiary'}
    />
  )
}
