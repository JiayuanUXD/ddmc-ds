import { useState } from 'react'
import type { CSSProperties } from 'react'
import { Badge, Button, Icon, Input, OptionalPressable, Tag, type BadgeData } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { vars } from '@ddmc-ds/tokens'
import { searchFieldMeta } from './search-field.meta.js'
export interface SearchFieldProps {
  mode?: 'idle' | 'editing' | 'results'
  resultLayout?: 'grid' | 'list'
  value?: string
  defaultValue?: string
  placeholder?: string
  showBadge?: boolean
  badge?: BadgeData
  onChange?: (p: { value: string }) => void
  onSearch?: (p: { keyword: string }) => void
  onBackPress?: () => void
  onCartPress?: () => void
  onLayoutPress?: () => void
  onVoicePress?: () => void
  className?: string
  style?: CSSProperties
}
export function SearchField({
  mode = 'idle',
  resultLayout = 'list',
  value,
  defaultValue = '',
  placeholder = '酸奶',
  showBadge = true,
  badge,
  onChange,
  onSearch,
  onBackPress,
  onCartPress,
  onLayoutPress,
  onVoicePress,
  className,
  style,
}: SearchFieldProps) {
  const [internal, setInternal] = useState(defaultValue)
  const current = value ?? internal
  const result = mode === 'results'
  const editable = value === undefined || Boolean(onChange)
  const change = ({ value: next }: { value: string }) => {
    if (value === undefined) setInternal(next)
    onChange?.({ value: next })
  }
  const submit = onSearch && (() => onSearch({ keyword: current || placeholder }))
  return (
    <div
      {...componentMarkers(searchFieldMeta)}
      className={['flex w-full items-center gap-9 px-9', result ? 'py-3' : 'py-6', className]
        .filter(Boolean)
        .join(' ')}
      style={style}
    >
      {result && (
        <OptionalPressable
          aria-label="返回"
          onPress={onBackPress}
          className="hit-area-min-s relative inline-flex h-24 w-24 shrink-0 items-center justify-center text-primary text-center"
        >
          <Icon name="Left 2" size={24} />
        </OptionalPressable>
      )}
      <div
        className={[
          'flex h-32 min-w-0 flex-1 items-center gap-6 rounded-full pl-9 pr-3',
        ].join(' ')}
        style={{
          background: vars.searchField.inputBg,
          boxShadow: `inset 0 0 0 ${vars.size['1']} ${vars.color.brand.default}`,
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault()
            submit?.()
          }
        }}
      >
        <span className="inline-flex shrink-0 text-tertiary">
          <Icon name="Search" size={16} />
        </span>
        <div className="flex min-w-0 flex-1 items-center">
          {result && current ? (
            <OptionalPressable
              onPress={editable ? () => change({ value: '' }) : undefined}
              aria-label="清除搜索词"
              className="hit-area-min-y relative inline-flex text-center"
            >
              <Tag size="24-search" pill tone={{ bg: 'search-field.term-bg', text: 'color.text.inverse' }}>
                <span className="inline-flex items-center">
                  {current}
                  <Icon name="Close" size={12} />
                </span>
              </Tag>
            </OptionalPressable>
          ) : (
            <Input
              type="search"
              embedded
              clearIcon="circle-Close-filled"
              value={current}
              onChange={change}
              readOnly={!editable}
              contentSized={mode === 'idle' && !current}
              trailing={
                mode === 'idle' && showBadge && !current ? (
                  <Tag color="green" size="14">
                    0添加
                  </Tag>
                ) : undefined
              }
              placeholder={placeholder}
              aria-label="搜索关键词"
            />
          )}
        </div>
        {mode === 'idle' && (
          <OptionalPressable
            aria-label="语音搜索"
            onPress={onVoicePress}
            className="hit-area-min-s relative inline-flex h-16 w-16 shrink-0 items-center justify-center text-primary text-center"
          >
            <Icon name="Microphone" size={16} />
          </OptionalPressable>
        )}
        {!result && (
          <Button size="search" onPress={submit}>
            搜索
          </Button>
        )}
      </div>
      {result && (
        <div className="flex shrink-0 items-center gap-15">
          <OptionalPressable
            aria-label="购物车"
            data-part="cart"
            onPress={onCartPress}
            className="hit-area-min-s relative inline-flex h-24 w-24 shrink-0 items-center justify-center text-primary text-center"
          >
            <Icon name="Cart2" size={24} />
            {badge && <Badge {...badge} size="large" className="absolute bottom-12 left-14" />}
          </OptionalPressable>
          <OptionalPressable
            aria-label="切换列表布局"
            onPress={onLayoutPress}
            className="hit-area-min-e relative inline-flex h-24 w-24 shrink-0 items-center justify-center text-primary text-center"
          >
            <Icon name={resultLayout === 'grid' ? 'Category2' : 'Category'} size={24} />
          </OptionalPressable>
        </div>
      )}
    </div>
  )
}
