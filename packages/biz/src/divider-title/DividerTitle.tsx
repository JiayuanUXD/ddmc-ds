import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { dividerTitleMeta } from './divider-title.meta.js'

export interface DividerTitleProps {
  /** 居中标题文字，默认 "猜你喜欢" */
  text?: string
  className?: string
  style?: React.CSSProperties
  /** 点击事件（可选） */
  onPress?: (e: { text: string }) => void
}

export function DividerTitle({
  text = '猜你喜欢',
  className = '',
  style,
  onPress,
}: DividerTitleProps) {
  const markers = componentMarkers(dividerTitleMeta)

  return (
    <div {...markers} className="flex w-full">
      <OptionalPressable
        onPress={onPress ? () => onPress({ text }) : undefined}
        className={`relative flex w-full items-start text-center ${className}`.trim()}
        style={{
          height: vars.dividerTitle.height,
          ...style,
        }}
      >
        {/* 左侧细线 */}
        <span
          data-part="线"
          className="min-w-0 flex-1"
          style={{
            marginTop: vars.dividerTitle.lineTop,
            height: vars.dividerTitle.lineThickness,
            backgroundColor: vars.color.border.divider,
          }}
        />
        {/* 左侧菱形 */}
        <span
          data-part="菱形"
          className="shrink-0"
          style={{
            marginTop: vars.dividerTitle.diamondTop,
            marginLeft: vars.dividerTitle.lineDiamondGapLeft,
            width: vars.dividerTitle.diamondSize,
            height: vars.dividerTitle.diamondSize,
            borderRadius: vars.dividerTitle.diamondRadius,
            backgroundColor: vars.color.text.secondary,
            transform: 'rotate(45deg)',
          }}
        />
        {/* 居中标题文字 */}
        <p
          className="flex h-full shrink-0 items-center whitespace-nowrap text-center"
          style={{
            marginLeft: vars.dividerTitle.diamondTextGapLeft,
            paddingLeft: vars.space['1'],
            paddingRight: vars.space['1'],
            font: vars.dividerTitle.titleText,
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
            marginTop: vars.dividerTitle.diamondTop,
            marginLeft: vars.dividerTitle.diamondTextGapRight,
            width: vars.dividerTitle.diamondSize,
            height: vars.dividerTitle.diamondSize,
            borderRadius: vars.dividerTitle.diamondRadius,
            backgroundColor: vars.color.text.secondary,
            transform: 'rotate(45deg)',
          }}
        />
        {/* 右侧细线 */}
        <span
          data-part="线"
          className="min-w-0 flex-1"
          style={{
            marginTop: vars.dividerTitle.lineTop,
            marginLeft: vars.dividerTitle.lineDiamondGapRight,
            height: vars.dividerTitle.lineThickness,
            backgroundColor: vars.color.border.divider,
          }}
        />
      </OptionalPressable>
    </div>
  )
}
