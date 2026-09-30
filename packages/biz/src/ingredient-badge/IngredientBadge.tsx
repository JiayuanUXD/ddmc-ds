import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { ingredientBadgeMeta } from './ingredient-badge.meta.js'
import bg from './assets/bg.svg'
import shield from './assets/shield.svg'

export interface IngredientBadgeProps {
  /** 认证文案，如 "配料干净"、"有机认证" */
  label?: string
  /** 点击回调；不传时渲染为不可交互的普通元素（P1-R11：禁止无响应的假按钮） */
  onPress?: () => void
  className?: string
  style?: CSSProperties
}

const markers = componentMarkers(ingredientBadgeMeta)

/**
 * 配料标识：商详配料表等场景的认证标识（如"配料干净"）。
 * 左侧绿色盾牌图形、右侧绿底白色文案与右箭头（见 rules.md）。
 * 高度固定 18px（`ingredient-badge.height`）。
 */
export function IngredientBadge({ label = '配料干净', onPress, className, style }: IngredientBadgeProps) {
  return (
    <span {...markers} className="inline-flex shrink-0">
      <OptionalPressable
        onPress={onPress}
        className={['hit-area-min-y relative inline-flex shrink-0 items-center overflow-visible text-center', className].filter(Boolean).join(' ')}
        style={{
          height: vars.ingredientBadge.height,
          paddingLeft: vars.ingredientBadge.contentPaddingLeft,
          paddingRight: vars.space['2'],
          paddingTop: vars.space['4'],
          ...style,
        }}
      >
        {/* 绿底背景：从 x=9.24px 起延伸到右边缘，随文案伸缩 */}
        <img
          src={bg}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0"
          style={{
            left: vars.ingredientBadge.bgOffsetLeft,
            top: vars.space['3'],
            height: vars.ingredientBadge.bgHeight,
            width: `calc(100% - ${vars.ingredientBadge.bgOffsetLeft})`,
          }}
        />
        {/* 白色认证文案 + 箭头 */}
        <span className="relative flex items-center" style={{ gap: vars.space['1'], color: vars.color.text.inverse }}>
          <span
            className="whitespace-nowrap text-center"
            style={{ font: vars.ingredientBadge.text }}
          >
            {label}
          </span>
          <span style={{ display: 'inline-flex', transform: 'scale(0.8333)' }}>
            <Icon name="Right 2" size={12} />
          </span>
        </span>
        {/* 左侧绿色盾牌 */}
        <img
          src={shield}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute"
          style={{
            left: 0,
            top: 0,
            width: vars.ingredientBadge.shieldWidth,
            height: vars.ingredientBadge.shieldHeight,
          }}
        />
      </OptionalPressable>
    </span>
  )
}
