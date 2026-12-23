import './search-quick-filter.css'
import { useState } from 'react'
import { Tag } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { vars } from '@ddmc-ds/tokens'
import { searchQuickFilterMeta } from './search-quick-filter.meta.js'
export interface SearchQuickFilterProps {
  label?: string
  image?: string
  size?: 'default' | 'large'
  /** 长筛选词按内容扩宽；默认仍为56px。 */
  contentSized?: boolean
  collapseProgress?: number
  selected?: boolean
  defaultSelected?: boolean
  showBadge?: boolean
  badgeText?: string
  onChange?: (payload: { checked: boolean }) => void
  className?: string
}
export function SearchQuickFilter({
  label = '简爱',
  image,
  size = 'default',
  selected,
  contentSized = false,
  collapseProgress = 0,
  defaultSelected = false,
  showBadge = true,
  badgeText = '端午节',
  onChange,
  className,
}: SearchQuickFilterProps) {
  const [internal, setInternal] = useState(defaultSelected)
  const checked = selected ?? internal
  const progress = Math.max(0, Math.min(1, collapseProgress))
  const compact = progress === 1
  const imageOpacity = 1 - progress
  const border = checked ? vars.color.brand.default : vars.color.border.default
  const stroke = progress && !compact ? `color-mix(in srgb, ${border} ${imageOpacity * 100}%, transparent)` : border
  const change = (next: boolean) => {
    if (selected === undefined) setInternal(next)
    onChange?.({ checked: next })
  }
  return (
    <label
      {...componentMarkers(searchQuickFilterMeta)}
      className={[
        'ddmc-search-quick-filter relative inline-flex shrink-0 flex-col items-center gap-6 rounded-6 px-4 pb-6',
        compact ? 'pt-6' : 'pt-4 bg-card',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        width: contentSized ? undefined : vars.searchQuickFilter.width,
        minWidth: contentSized ? vars.searchQuickFilter.width : undefined,
        backgroundColor: compact ? (checked ? vars.color.bg.brandSubtle : vars.color.bg.page) : undefined,
        boxShadow: compact && !checked ? 'none' :
          `inset 0 0 0 ${checked ? vars.size['1'] : vars.size['0-5']} ${stroke}`,
      }}
    >
      <input
        disabled={selected !== undefined && !onChange}
        type="checkbox"
        checked={checked}
        onChange={(e) => change(e.target.checked)}
        aria-label={label}
        className="absolute inset-0 h-full w-full cursor-pointer"
        style={{ opacity: 0 }}
      />

      {image && !compact && (
        <img
          src={image}
          alt=""
          className="shrink-0 rounded-6 object-cover"
          style={{ width: vars.searchQuickFilter.imageSize, height: vars.searchQuickFilter.imageSize, opacity: imageOpacity }}
        />
      )}
      <span
        data-part="quick-label"
        className={[
          contentSized ? 'whitespace-nowrap' : 'max-w-full truncate',
          size === 'large'
            ? checked
              ? 'type-header-14'
              : 'type-standard-14'
            : checked
              ? 'type-header-12'
              : 'type-standard-12',
          checked ? (compact ? 'text-brand' : 'text-primary') : 'text-secondary',
        ].join(' ')}
      >
        {label}
      </span>
      {showBadge && !compact && (
        <span className="pointer-events-none absolute left-0 top-0" style={{ opacity: imageOpacity }}>
          <Tag variant="solid" color="red" size="18-compact" shape="image-corner">
            {badgeText}
          </Tag>
        </span>
      )}
    </label>
  )
}
