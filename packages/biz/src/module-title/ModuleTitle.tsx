import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { moduleTitleMeta } from './module-title.meta.js'

import charJin from './assets/frenzy-char-jin.svg'
import charRi from './assets/frenzy-char-ri.svg'
import charFeng from './assets/frenzy-char-feng.svg'
import charQiang from './assets/frenzy-char-qiang.svg'
import flame from './assets/frenzy-flame.svg'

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
      {/* 今 */}
      <img
        src={charJin}
        alt=""
        style={{
          position: 'absolute',
          left: 0,
          top: vars.moduleTitle.frenzyCharJinTop,
          width: vars.moduleTitle.frenzyCharJinWidth,
          height: vars.moduleTitle.frenzyCharJinHeight,
        }}
      />
      {/* 日 */}
      <img
        src={charRi}
        alt=""
        style={{
          position: 'absolute',
          left: vars.moduleTitle.frenzyCharRiLeft,
          top: vars.moduleTitle.frenzyCharRiTop,
          width: vars.moduleTitle.frenzyCharRiWidth,
          height: vars.moduleTitle.frenzyCharRiHeight,
        }}
      />
      {/* 疯 */}
      <img
        src={charFeng}
        alt=""
        style={{
          position: 'absolute',
          left: vars.moduleTitle.frenzyCharFengLeft,
          top: vars.moduleTitle.frenzyCharFengTop,
          width: vars.moduleTitle.frenzyCharFengWidth,
          height: vars.moduleTitle.frenzyCharFengHeight,
        }}
      />
      {/* 抢 */}
      <img
        src={charQiang}
        alt=""
        style={{
          position: 'absolute',
          left: vars.moduleTitle.frenzyCharQiangLeft,
          top: vars.moduleTitle.frenzyCharQiangTop,
          width: vars.moduleTitle.frenzyCharQiangWidth,
          height: vars.moduleTitle.frenzyCharQiangHeight,
        }}
      />
      {/* 火焰装饰（疯抢之间的小闪电/火焰） */}
      <img
        src={flame}
        alt=""
        style={{
          position: 'absolute',
          left: vars.moduleTitle.frenzyFlameLeft,
          top: vars.moduleTitle.frenzyFlameTop,
          width: vars.moduleTitle.frenzyFlameWidth,
          height: vars.moduleTitle.frenzyFlameHeight,
          transform: 'rotate(-11.31deg)',
          transformOrigin: 'center',
        }}
      />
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
        className={`inline-flex shrink-0 items-center ${className}`.trim()}
        style={style}
      >
        {variant === 'today-frenzy' && <TodayFrenzyTitle />}
      </OptionalPressable>
    </span>
  )
}
