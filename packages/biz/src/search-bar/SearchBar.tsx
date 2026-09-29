import type { CSSProperties, ReactElement } from 'react'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { vars } from '@ddmc-ds/tokens'
import { searchBarMeta } from './search-bar.meta.js'
import aiCircle from './assets/ai-circle.svg'
import aiGlyph from './assets/ai-glyph.svg'
import aiSpark from './assets/ai-spark.svg'

export interface SearchBarProps {
  /** 推荐搜索热词 */
  hotword?: string
  /** 是否展示左侧 AI 快捷入口，默认 true */
  showAi?: boolean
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
          className="hit-area-min"
          style={{
            display: 'block',
            position: 'relative',
            width: vars.size['32'],
            height: vars.size['32'],
            flexShrink: 0,
            cursor: 'pointer',
            padding: vars.space['0'],
            border: 'none',
            background: 'transparent',
          }}
        >
          <img
            src={aiCircle}
            alt=""
            style={{
              position: 'absolute',
              left: vars.size['1'],
              top: vars.size['1'],
              width: vars.size['30'],
              height: vars.size['30'],
            }}
          />
          <img
            src={aiGlyph}
            alt=""
            style={{
              position: 'absolute',
              left: vars.searchBar.aiGlyphLeft,
              top: vars.searchBar.aiGlyphTop,
              width: vars.searchBar.aiGlyphWidth,
              height: vars.searchBar.aiGlyphHeight,
            }}
          />
          <img
            src={aiSpark}
            alt=""
            style={{
              position: 'absolute',
              inset: '46.8% 23.5% 30.34% 24.47%',
            }}
          />
        </OptionalPressable>
      )}

      <div
        style={{
          display: 'flex',
          minWidth: vars.size['0'],
          flex: 1,
          alignItems: 'center',
          gap: vars.space['9'],
          borderRadius: vars.radius['16'],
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
          className="hit-area-min-e"
          style={{
            display: 'flex',
            position: 'relative',
            flexShrink: 0,
            cursor: 'pointer',
            padding: vars.space['0'],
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
          className="hit-area-min-y"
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
            backgroundColor: vars.searchBar.btnBg,
            color: vars.color.text.inverse,
            border: 'none',
            padding: vars.space['0'],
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
