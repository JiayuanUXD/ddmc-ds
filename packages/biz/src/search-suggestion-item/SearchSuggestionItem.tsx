import { Button, OptionalPressable } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { vars } from '@ddmc-ds/tokens'
import { searchSuggestionItemMeta } from './search-suggestion-item.meta.js'
export interface SearchSuggestionItemProps {
  kind?: 'query' | 'category'
  size?: 'default' | 'large'
  prefix?: string
  keyword?: string
  suffix?: string
  image?: string
  categoryTitle?: string
  description?: string
  onSelect?: (payload: { keyword: string }) => void
  className?: string
}
export function SearchSuggestionItem({
  kind = 'query',
  size = 'default',
  prefix = '高钙',
  keyword = '酸奶',
  suffix = '整箱',
  image,
  categoryTitle = '乳品烘焙',
  description = '说明文案·限制12字·运营配置',
  onSelect,
  className,
}: SearchSuggestionItemProps) {
  const category = kind === 'category'
  const text = category ? categoryTitle : prefix + keyword + suffix
  const select = onSelect && (() => onSelect({ keyword: text }))
  const content = category ? (
    <>
      <div className="flex min-w-0 flex-1 items-center gap-6">
        {image && (
          <img
            src={image}
            alt=""
            className="shrink-0 rounded-full object-cover"
            style={{
              width: vars.searchSuggestionItem.imageSize,
              height: vars.searchSuggestionItem.imageSize,
            }}
          />
        )}
        <div className="min-w-0 flex-1">
          <div className={size === 'large' ? 'type-header-16 text-primary' : 'type-header-14 text-primary'}>
            {categoryTitle}
          </div>
          <p
            className={[
              'm-0 mt-6 truncate text-secondary',
              size === 'large' ? 'type-standard-14' : 'type-standard-12',
            ].join(' ')}
          >
            {description}
          </p>
        </div>
      </div>
      <Button variant="secondary" size={size === 'large' ? 'inline-large' : 'medium'} onPress={select}>
        去逛逛
      </Button>
    </>
  ) : (
    <span className="truncate">
      {prefix}
      <span className="text-brand">{keyword}</span>
      {suffix}
    </span>
  )
  const style = {
    boxShadow: `inset 0 calc(0px - ${vars.size['0-5']}) ${vars.color.border.divider}`,
    height: category
      ? `calc(${vars.searchSuggestionItem.imageSize} + ${vars.space['9']} + ${vars.space['9']} + ${vars.size['0-5']})`
      : vars.size['42'],
  }
  // 分类行含独立 CTA；查询行作为完整点击目标，避免嵌套交互。
  const classes = [
    'relative flex w-full items-center gap-12 px-18 text-primary text-left',
    category ? 'py-9' : 'p-0 hit-area-min-y',
    size === 'large' ? 'type-standard-16' : 'type-standard-14',
    className,
  ].filter(Boolean).join(' ')
  return category ? (
    <div {...componentMarkers(searchSuggestionItemMeta)} className={classes} style={style}>
      {content}
    </div>
  ) : (
    <OptionalPressable
      {...componentMarkers(searchSuggestionItemMeta)}
      onPress={select}
      className={classes}
      style={style}
    >
      {content}
    </OptionalPressable>
  )
}
