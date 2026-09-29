import type { CSSProperties, ReactElement } from 'react'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { vars } from '@ddmc-ds/tokens'
import { iconGridMeta } from './icon-grid.meta.js'

export interface IconGridItem {
  id: string
  label: string
  icon: string
  badge?: string
  iconSize?: '48' | '38'
}

export interface IconGridProps {
  /** 导航项数据 */
  items: IconGridItem[]
  /** 每行展示列数，默认 5 */
  columns?: number
  /** 底部分页指示器：当前页（0-indexed） */
  activePage?: number
  /** 底部分页指示器：总页数（≥2 时才显示） */
  totalPages?: number
  /** 导航项点击回调 */
  onItemPress?: (payload: { id: string; label: string }) => void
  className?: string
  style?: CSSProperties
}

function PageIndicator({
  activePage,
  totalPages,
}: {
  activePage: number
  totalPages: number
}): ReactElement {
  const maxOffsetRatio = totalPages <= 1 ? 0 : activePage / (totalPages - 1)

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

export function IconGrid({
  items,
  columns = 5,
  activePage,
  totalPages,
  onItemPress,
  className,
  style,
}: IconGridProps): ReactElement {
  const markers = componentMarkers(iconGridMeta)

  const rows: IconGridItem[][] = []
  for (let i = 0; i < items.length; i += columns) {
    rows.push(items.slice(i, i + columns))
  }

  const showIndicator =
    activePage !== undefined && totalPages !== undefined && totalPages >= 2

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
      {rows.map((row, rowIdx) => (
        <div
          key={rowIdx}
          style={{ display: 'flex', alignItems: 'flex-start' }}
        >
          {row.map((item) => {
            const isSmall = item.iconSize === '38'
            const size = isSmall ? vars.iconGrid.smallIconSize : vars.iconGrid.standardIconSize
            const gap = isSmall ? vars.space['6'] : vars.space['8']
            const labelColor = isSmall ? vars.iconGrid.labelColorSmall : vars.iconGrid.labelColorStandard

            return (
              <button
                type="button"
                key={item.id}
                aria-label={item.badge ? `${item.label} ${item.badge}` : item.label}
                onClick={() => onItemPress?.({ id: item.id, label: item.label })}
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap,
                  cursor: 'pointer',
                  padding: vars.space['0'],
                  border: 'none',
                  background: 'transparent',
                  outline: 'none',
                }}
              >
                <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
                  <img
                    src={item.icon}
                    alt=""
                    style={{
                      width: size,
                      height: size,
                      objectFit: 'contain',
                      display: 'block',
                    }}
                  />
                  {item.badge && (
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
                        {item.badge}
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
              </button>
            )
          })}
          {row.length < columns &&
            Array.from({ length: columns - row.length }).map((_, i) => (
              <div key={`pad-${i}`} style={{ flex: 1 }} />
            ))}
        </div>
      ))}

      {showIndicator && (
        <PageIndicator activePage={activePage!} totalPages={totalPages!} />
      )}
    </div>
  )
}
