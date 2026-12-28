import type { CSSProperties, ReactElement } from 'react'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { Icon, LayeredImage, OptionalPressable } from '@ddmc-ds/ui'
import { vars } from '@ddmc-ds/tokens'
import { searchBarMeta } from './search-bar.meta.js'
import { SEARCH_AI_LAYERS, SEARCH_AI_SPARK } from './assets/layers.js'

export interface SearchBarProps {
  /** 推荐搜索热词 */
  hotword?: string
  /** 是否展示左侧 AI 快捷入口，默认 true */
  showAi?: boolean
  /** 搜索按钮底色：default=深色（旧版首页默认）；brand=品牌绿（首页改版） */
  buttonTone?: 'default' | 'brand'
  /** 搜索按钮点击回调；载荷是提交的关键词 */
  onSearch?: (payload: { keyword: string }) => void
  /** 扫码按钮点击回调（无载荷，见 CONVENTIONS §1） */
  onScanPress?: () => void
  /** AI 入口点击回调（无载荷） */
  onAiPress?: () => void
  className?: string
  style?: CSSProperties
}

export function SearchBar({
  hotword = '有机鸡蛋',
  showAi = true,
  buttonTone = 'default',
  onSearch,
  onScanPress,
  onAiPress,
  className,
  style,
}: SearchBarProps): ReactElement {
  const markers = componentMarkers(searchBarMeta)

  return (
    <div
      {...markers}
      className={className}
      style={{
        display: 'flex',
        width: '100%',
        alignItems: 'center',
        gap: vars.space['9'],
        paddingLeft: vars.space['9'],
        paddingRight: vars.space['9'],
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {showAi && (
        <OptionalPressable
          aria-label="AI助手"
          onPress={onAiPress}
          className="hit-area-min text-center"
          style={{
            display: 'block',
            position: 'relative',
            width: vars.size['32'],
            height: vars.size['32'],
            flexShrink: 0,
            cursor: 'pointer',
            padding: 0,
            border: 'none',
            background: 'transparent',
          }}
        >
          <LayeredImage layers={SEARCH_AI_LAYERS} />
          <img src={SEARCH_AI_SPARK.src} alt="" aria-hidden style={{ position: 'absolute', inset: SEARCH_AI_SPARK.inset }} />
        </OptionalPressable>
      )}

      <div
        style={{
          display: 'flex',
          minWidth: vars.size['0'],
          flex: 1,
          alignItems: 'center',
          gap: vars.space['9'],
          borderRadius: vars.radius.full,
          backgroundColor: vars.color.bg.card,
          paddingTop: vars.space['2'],
          paddingBottom: vars.space['2'],
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['2'],
          height: vars.searchBar.inputHeight,
          boxSizing: 'border-box',
        }}
      >
        <OptionalPressable
          aria-label="扫码"
          onPress={onScanPress}
          className="hit-area-min-e text-center"
          style={{
            display: 'flex',
            position: 'relative',
            flexShrink: 0,
            cursor: 'pointer',
            padding: 0,
            border: 'none',
            background: 'transparent',
            color: vars.color.text.primary,
          }}
        >
          <Icon name="Scanner" size={16} />
        </OptionalPressable>

        <span
          data-part="分隔线"
          style={{
            height: vars.searchBar.dividerHeight,
            width: vars.size['1'],
            flexShrink: 0,
            backgroundColor: vars.searchBar.dividerBg,
          }}
        />

        <span
          className="type-standard-14"
          style={{
            minWidth: vars.size['0'],
            flex: 1,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            color: vars.color.text.secondary,
          }}
        >
          {hotword}
        </span>

        <OptionalPressable
          aria-label="搜索"
          onPress={onSearch && (() => onSearch({ keyword: hotword }))}
          className="hit-area-min-y text-center"
          style={{
            display: 'flex',
            position: 'relative',
            width: vars.searchBar.btnWidth,
            height: vars.searchBar.btnHeight,
            flexShrink: 0,
            cursor: 'pointer',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: vars.searchBar.btnRadius,
            backgroundColor: buttonTone === 'brand' ? vars.color.brand.default : vars.searchBar.btnBg,
            color: vars.color.text.inverse,
            border: 'none',
            padding: 0,
          }}
        >
          <span className="type-standard-14" style={{ color: vars.color.text.inverse }}>
            搜索
          </span>
        </OptionalPressable>
      </div>
    </div>
  )
}
