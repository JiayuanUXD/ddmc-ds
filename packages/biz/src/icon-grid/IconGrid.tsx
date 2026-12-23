import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactElement } from 'react'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { OptionalPressable, type BadgeData } from '@ddmc-ds/ui'
import { vars } from '@ddmc-ds/tokens'
import { iconGridMeta } from './icon-grid.meta.js'

export interface IconGridItem {
  id: string
  label: string
  icon: string
  /** 角标数据（CONVENTIONS §7）：与 Badge 共用的数据形状；本组件按设计稿金刚位的自有变量
   * （`icon-grid.badge-*`）渲染，不复用 Badge 的视觉。 */
  badge?: BadgeData
  iconSize?: '48' | '38'
}

export interface IconGridProps {
  /** 单页导航项数据（与 pages 二选一，同时传入时优先使用 pages） */
  items: IconGridItem[]
  /** 多页导航项数据（每页一个数组，支持横向滑动翻页；第 1 屏第 3 行及第 2 屏起默认使用小图标 38px） */
  pages?: IconGridItem[][]
  /** 每行展示列数，默认 5 */
  columns?: number
  /** 底部分页指示器：当前页（0-indexed） */
  activePage?: number
  /** 底部分页指示器：总页数（≥2 时才显示） */
  totalPages?: number
  /** 选中导航项的回调（CONVENTIONS §2：一组条目里选中某一项用 onSelect({ key })） */
  onSelect?: (payload: { key: string }) => void
  className?: string
  style?: CSSProperties
}

/** 把 BadgeData 折算成本组件角标要显示的文本：`text` 类型取 text，`count` 类型取数值（0 且未声明
 * showZero 时不显示），`dot` 类型没有文字。 */
function badgeText(badge: BadgeData): string | undefined {
  if (badge.type === 'dot') return undefined
  if (badge.type === 'count' || (badge.type === undefined && badge.count !== undefined)) {
    if (badge.count === undefined) return undefined
    if (badge.count === 0 && !badge.showZero) return undefined
    return String(badge.count)
  }
  return badge.text
}

function PageIndicator({
  activePage,
  totalPages,
}: {
  activePage: number
  totalPages: number
}): ReactElement {
  const maxOffsetRatio = totalPages <= 1 ? 0 : Math.min(1, Math.max(0, activePage / (totalPages - 1)))

  return (
    <div
      data-part="分页指示器"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: vars.space['4'],
      }}
    >
      <div
        style={{
          position: 'relative',
          width: vars.iconGrid.indicatorTrackWidth,
          height: vars.iconGrid.indicatorHeight,
        }}
      >
        {/* 轨道 */}
        <div
          style={{
            position: 'absolute',
            inset: vars.size['0'],
            borderRadius: vars.radius.full,
            backgroundColor: vars.color.border.default,
          }}
        />
        {/* 滑块 */}
        <div
          style={{
            position: 'absolute',
            top: vars.size['0'],
            left: `calc((${vars.iconGrid.indicatorTrackWidth} - ${vars.iconGrid.indicatorPillWidth}) * ${maxOffsetRatio})`,
            width: vars.iconGrid.indicatorPillWidth,
            height: vars.iconGrid.indicatorHeight,
            borderRadius: vars.radius.full,
            backgroundColor: vars.color.brand.default,
            transition: 'left 0.2s ease',
          }}
        />
      </div>
    </div>
  )
}

function resolveIsSmall(item: IconGridItem, pageIdx: number, rowIdx: number): boolean {
  if (item.iconSize !== undefined) return item.iconSize === '38'
  // 首页金刚位规范：第 1 屏前两行标准大图标（48），第 3 行小图标（38）；滑动至第 2 屏及之后全部小图标（38）
  if (pageIdx >= 1) return true
  return rowIdx >= 2
}

function GridPage({
  items,
  columns,
  pageIdx,
  onSelect,
  suppressClickRef,
}: {
  items: IconGridItem[]
  columns: number
  pageIdx: number
  onSelect?: (payload: { key: string }) => void
  suppressClickRef?: { current: boolean }
}): ReactElement {
  const rows: IconGridItem[][] = []
  for (let i = 0; i < items.length; i += columns) {
    rows.push(items.slice(i, i + columns))
  }

  return (
    <div
      data-part="icon-grid-page"
      data-page-index={pageIdx}
      className="flex w-full shrink-0 flex-col gap-9"
      style={{ scrollSnapAlign: 'start' }}
    >
      {rows.map((row, rowIdx) => (
        <div
          key={rowIdx}
          style={{ display: 'flex', alignItems: 'flex-start' }}
        >
          {row.map((item) => {
            const isSmall = resolveIsSmall(item, pageIdx, rowIdx)
            const size = isSmall ? vars.iconGrid.smallIconSize : vars.iconGrid.standardIconSize
            const gap = isSmall ? vars.space['6'] : vars.space['8']
            const labelColor = isSmall ? vars.iconGrid.labelColorSmall : vars.iconGrid.labelColorStandard
            const itemBadgeText = item.badge ? badgeText(item.badge) : undefined

            return (
              <OptionalPressable
                key={item.id}
                aria-label={itemBadgeText ? `${item.label} ${itemBadgeText}` : item.label}
                onPress={
                  onSelect &&
                  (() => {
                    if (suppressClickRef?.current) return
                    onSelect({ key: item.id })
                  })
                }
                className="text-center"
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap,
                  cursor: 'pointer',
                  padding: 0,
                  border: 'none',
                  background: 'transparent',
                }}
              >
                <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
                  <img
                    src={item.icon}
                    alt=""
                    draggable={false}
                    style={{
                      width: size,
                      height: size,
                      objectFit: isSmall ? 'cover' : 'contain',
                      borderRadius: isSmall ? vars.radius.full : undefined,
                      display: 'block',
                    }}
                  />
                  {itemBadgeText && (
                    <div
                      style={{
                        position: 'absolute',
                        top: vars.size['0'],
                        right: vars.size['0'],
                        backgroundColor: vars.iconGrid.badgeBg,
                        borderTopLeftRadius: vars.iconGrid.badgeRadiusRound,
                        borderTopRightRadius: vars.iconGrid.badgeRadiusRound,
                        borderBottomRightRadius: vars.iconGrid.badgeRadiusRound,
                        borderBottomLeftRadius: vars.iconGrid.badgeRadiusSharp,
                        border: `${vars.size['0-6']} solid ${vars.color.text.inverse}`,
                        paddingTop: vars.iconGrid.badgePaddingY,
                        paddingBottom: vars.iconGrid.badgePaddingY,
                        paddingLeft: vars.iconGrid.badgePaddingX,
                        paddingRight: vars.iconGrid.badgePaddingX,
                        lineHeight: vars.size['0'],
                      }}
                    >
                      <span
                        className="type-standard-9"
                        style={{
                          lineHeight: vars.iconGrid.badgeLineHeight,
                          color: vars.color.text.inverse,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {itemBadgeText}
                      </span>
                    </div>
                  )}
                </div>

                <span
                  className="type-standard-12"
                  style={{
                    color: labelColor,
                    textAlign: 'center',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: '100%',
                  }}
                >
                  {item.label}
                </span>
              </OptionalPressable>
            )
          })}
          {row.length < columns &&
            Array.from({ length: columns - row.length }).map((_, i) => (
              <div key={`pad-${i}`} style={{ flex: 1 }} />
            ))}
        </div>
      ))}
    </div>
  )
}

export function IconGrid({
  items,
  pages,
  columns = 5,
  activePage,
  totalPages,
  onSelect,
  className,
  style,
}: IconGridProps): ReactElement {
  const markers = componentMarkers(iconGridMeta)
  const hasMultiplePages = Boolean(pages && pages.length >= 2)
  const effectiveTotalPages = hasMultiplePages ? pages!.length : totalPages
  const initialPage = activePage ?? 0
  const [currentPage, setCurrentPage] = useState(initialPage)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ active: boolean; startX: number; startLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    startLeft: 0,
    moved: false,
  })
  const suppressClickRef = useRef(false)

  // 外部受控 activePage 变化（例如页面状态切换到「金刚位左滑后」）时，同步定位到目标页
  useLayoutEffect(() => {
    if (!hasMultiplePages) return
    const target = activePage ?? 0
    setCurrentPage(target)
    const el = scrollerRef.current
    if (el && el.clientWidth > 0) {
      el.scrollLeft = target * el.clientWidth
    }
  }, [activePage, hasMultiplePages])

  // 支持桌面端鼠标按住左右拖动翻页
  useEffect(() => {
    if (!hasMultiplePages) return
    const handleMouseMove = (e: globalThis.MouseEvent) => {
      const drag = dragRef.current
      const el = scrollerRef.current
      if (!drag.active || !el) return
      const dx = e.clientX - drag.startX
      if (Math.abs(dx) > 4) drag.moved = true
      if (drag.moved) el.scrollLeft = drag.startLeft - dx
    }
    const handleMouseUp = () => {
      const drag = dragRef.current
      const el = scrollerRef.current
      if (!drag.active) return
      drag.active = false
      if (drag.moved && el && el.clientWidth > 0) {
        const nextPage = Math.max(0, Math.min(pages!.length - 1, Math.round(el.scrollLeft / el.clientWidth)))
        el.scrollTo({ left: nextPage * el.clientWidth, behavior: 'smooth' })
        setCurrentPage(nextPage)
        suppressClickRef.current = true
        requestAnimationFrame(() => {
          suppressClickRef.current = false
        })
      }
    }
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [hasMultiplePages, pages])

  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    if (!hasMultiplePages || !scrollerRef.current) return
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startLeft: scrollerRef.current.scrollLeft,
      moved: false,
    }
  }

  const handleScroll = () => {
    const el = scrollerRef.current
    if (!el || !hasMultiplePages || el.clientWidth <= 0) return
    const next = Math.max(0, Math.min(pages!.length - 1, Math.round(el.scrollLeft / el.clientWidth)))
    setCurrentPage((prev) => (prev === next ? prev : next))
  }

  const displayedActivePage = hasMultiplePages ? currentPage : activePage
  const showIndicator =
    displayedActivePage !== undefined && effectiveTotalPages !== undefined && effectiveTotalPages >= 2

  return (
    <div
      {...markers}
      className={className}
      style={{
        backgroundColor: vars.iconGrid.cardBg,
        borderRadius: vars.radius['12'],
        paddingTop: vars.space['12'],
        paddingBottom: vars.space['12'],
        paddingLeft: vars.space['9'],
        paddingRight: vars.space['9'],
        display: 'flex',
        flexDirection: 'column',
        gap: vars.space['9'],
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {hasMultiplePages ? (
        <div
          ref={scrollerRef}
          data-part="icon-grid-scroller"
          onScroll={handleScroll}
          onMouseDown={handleMouseDown}
          className="flex w-full overflow-x-auto select-none"
          style={{ scrollSnapType: 'x mandatory', scrollbarWidth: 'none' }}
        >
          {pages!.map((pageItems, pageIdx) => (
            <GridPage
              key={pageIdx}
              items={pageItems}
              columns={columns}
              pageIdx={pageIdx}
              onSelect={onSelect}
              suppressClickRef={suppressClickRef}
            />
          ))}
        </div>
      ) : (
        <GridPage items={items} columns={columns} pageIdx={0} onSelect={onSelect} />
      )}

      {showIndicator && (
        <PageIndicator activePage={displayedActivePage!} totalPages={effectiveTotalPages!} />
      )}
    </div>
  )
}
