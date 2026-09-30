import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { LayeredImage, OptionalPressable } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { moduleTitleMeta } from './module-title.meta.js'
import { FRENZY_CHAR_LAYERS, FRENZY_FLAME, FRENZY_FLAME_TRANSFORM } from './assets/layers.js'

export type ModuleTitleVariant = 'today-frenzy'

export interface ModuleTitleProps {
  /** 模块标题变体，目前支持 'today-frenzy' */
  variant?: ModuleTitleVariant
  className?: string
  style?: React.CSSProperties
  /** 点击事件（可选） */
  onPress?: (e: { variant: ModuleTitleVariant }) => void
}

function TodayFrenzyTitle() {
  return (
    <div
      style={{
        position: 'relative',
        width: vars.moduleTitle.frenzyWidth,
        height: vars.moduleTitle.frenzyHeight,
        flexShrink: 0,
      }}
    >
      <LayeredImage layers={FRENZY_CHAR_LAYERS} />
      <div
        style={{
          position: 'absolute',
          inset: FRENZY_FLAME.inset,
          transform: FRENZY_FLAME_TRANSFORM,
          transformOrigin: 'center',
        }}
      >
        <img src={FRENZY_FLAME.src} alt="" aria-hidden style={{ display: 'block', width: '100%', height: '100%' }} />
      </div>
    </div>
  )
}

export function ModuleTitle({
  variant = 'today-frenzy',
  className = '',
  style,
  onPress,
}: ModuleTitleProps) {
  const markers = componentMarkers(moduleTitleMeta)

  return (
    <span {...markers} className="inline-flex shrink-0">
      <OptionalPressable
        onPress={onPress ? () => onPress({ variant }) : undefined}
        className={`inline-flex shrink-0 items-center text-center ${className}`.trim()}
        style={style}
      >
        {variant === 'today-frenzy' && <TodayFrenzyTitle />}
      </OptionalPressable>
    </span>
  )
}
