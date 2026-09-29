import type { CSSProperties, ReactElement } from 'react'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { Icon } from '@ddmc-ds/ui'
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
  /** 搜索按钮点击回调 */
  onSearch?: (payload: { keyword: string }) => void
  /** 扫码按钮点击回调 */
  onScan?: (payload: Record<string, never>) => void
  /** AI 入口点击回调 */
  onAiPress?: (payload: Record<string, never>) => void
  className?: string
  style?: CSSProperties
}

export function SearchBar({
  hotword = '有机鸡蛋',
  showAi = true,
  onSearch,
  onScan,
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
        <button
          type="button"
          aria-label="AI助手"
          onClick={() => onAiPress?.({})}
          style={{
            position: 'relative',
            width: vars.size['32'],
            height: vars.size['32'],
            flexShrink: 0,
            cursor: 'pointer',
            padding: vars.space['0'],
            border: 'none',
            background: 'transparent',
            outline: 'none',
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
        </button>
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
        <button
          type="button"
          aria-label="扫码"
          onClick={() => onScan?.({})}
          style={{
            display: 'flex',
            flexShrink: 0,
            cursor: 'pointer',
            padding: vars.space['0'],
            border: 'none',
            background: 'transparent',
            color: vars.color.text.primary,
          }}
        >
          <Icon name="Scanner" size={16} />
        </button>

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

        <button
          type="button"
          aria-label="搜索"
          onClick={() => onSearch?.({ keyword: hotword })}
          style={{
            display: 'flex',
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
        </button>
      </div>
    </div>
  )
}
