import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { dividerTitleMeta } from './divider-title.meta.js'

export interface DividerTitleProps {
  /** 居中标题文字，默认 "猜你喜欢" */
  text?: string
  /** 尺寸：default 整行高 36（商品详情等）；compact 整行高 18（购物车猜你喜欢），菱形、线、文字颜色相同 */
  size?: 'default' | 'compact'
  className?: string
  style?: React.CSSProperties
  /** 点击事件（可选） */
  onPress?: (e: { text: string }) => void
}

export function DividerTitle({
  text = '猜你喜欢',
  size = 'default',
  className = '',
  style,
  onPress,
}: DividerTitleProps) {
  const markers = componentMarkers(dividerTitleMeta)
  const compact = size === 'compact'
  const height = compact ? vars.dividerTitle.compactHeight : vars.dividerTitle.height
  const lineTop = compact ? vars.dividerTitle.compactLineTop : vars.dividerTitle.lineTop
  const diamondTop = compact ? vars.dividerTitle.compactDiamondTop : vars.dividerTitle.diamondTop
  const lineDiamondGapLeft = compact ? vars.dividerTitle.compactLineDiamondGapLeft : vars.dividerTitle.lineDiamondGapLeft
  const diamondTextGapLeft = compact ? vars.dividerTitle.compactDiamondTextGapLeft : vars.dividerTitle.diamondTextGapLeft
  const diamondTextGapRight = compact ? vars.dividerTitle.compactDiamondTextGapRight : vars.dividerTitle.diamondTextGapRight
  const lineDiamondGapRight = compact ? vars.dividerTitle.compactLineDiamondGapRight : vars.dividerTitle.lineDiamondGapRight
  const titleText = compact ? vars.dividerTitle.compactTitleText : vars.dividerTitle.titleText

  return (
    <div {...markers} className="flex w-full">
      <OptionalPressable
        onPress={onPress ? () => onPress({ text }) : undefined}
        className={`relative flex w-full items-start text-center ${className}`.trim()}
        style={{
          height,
          ...style,
        }}
      >
        {/* 左侧细线 */}
        <span
          data-part="线"
          className="min-w-0 flex-1"
          style={{
            marginTop: lineTop,
            height: vars.dividerTitle.lineThickness,
            backgroundColor: vars.color.border.divider,
          }}
        />
        {/* 左侧菱形 */}
        <span
          data-part="菱形"
          className="shrink-0"
          style={{
            marginTop: diamondTop,
            marginLeft: lineDiamondGapLeft,
            width: vars.dividerTitle.diamondSize,
            height: vars.dividerTitle.diamondSize,
            borderRadius: vars.radius['0'],
            backgroundColor: vars.color.text.secondary,
            transform: 'rotate(45deg)',
          }}
        />
        {/* 居中标题文字 */}
        <p
          className="flex h-full shrink-0 items-center whitespace-nowrap text-center"
          style={{
            marginLeft: diamondTextGapLeft,
            paddingLeft: vars.space['1'],
            paddingRight: vars.space['1'],
            font: titleText,
            color: vars.color.text.primary,
          }}
        >
          {text}
        </p>
        {/* 右侧菱形 */}
        <span
          data-part="菱形"
          className="shrink-0"
          style={{
            marginTop: diamondTop,
            marginLeft: diamondTextGapRight,
            width: vars.dividerTitle.diamondSize,
            height: vars.dividerTitle.diamondSize,
            borderRadius: vars.radius['0'],
            backgroundColor: vars.color.text.secondary,
            transform: 'rotate(45deg)',
          }}
        />
        {/* 右侧细线 */}
        <span
          data-part="线"
          className="min-w-0 flex-1"
          style={{
            marginTop: lineTop,
            marginLeft: lineDiamondGapRight,
            height: vars.dividerTitle.lineThickness,
            backgroundColor: vars.color.border.divider,
          }}
        />
      </OptionalPressable>
    </div>
  )
}
