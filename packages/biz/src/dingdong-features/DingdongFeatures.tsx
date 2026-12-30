import type { CSSProperties, ReactElement } from 'react'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { OptionalPressable } from '@ddmc-ds/ui'
import { vars } from '@ddmc-ds/tokens'
import { dingdongFeaturesMeta } from './dingdong-features.meta.js'
import logoText from './assets/logo-text.svg'

export interface FeatureTile {
  /** 瓷片标题（衬线宋体） */
  label: string
  /** 商品图片 URL */
  image: string
}

export interface DingdongFeaturesProps {
  /** 活动入口文字，默认 "天天赢免单" */
  activityText?: string
  /** 瓷片列表 */
  tiles: FeatureTile[]
  /** 点击品质之爱品牌标题（无载荷） */
  onTitlePress?: () => void
  /** 点击活动入口回调（无载荷） */
  onActivityPress?: () => void
  /** 选中某个瓷片的回调；载荷是该瓷片的 key（即 label，CONVENTIONS §2：一组条目里选中某一项用 onSelect） */
  onSelect?: (payload: { key: string }) => void
  className?: string
  style?: CSSProperties
}

export function DingdongFeatureTitle({ onPress }: { onPress?: () => void }) {
  return (
    <OptionalPressable
      aria-label="叮咚买菜 品质之爱"
      onPress={onPress}
      className="relative flex shrink-0 items-center hit-area-min-y"
    >
      <img
        src={logoText}
        alt="叮咚买菜 品质之爱"
        style={{
          width: vars.dingdongFeatures.logoWidth,
          height: vars.dingdongFeatures.logoHeight,
          flexShrink: 0,
        }}
      />
    </OptionalPressable>
  )
}

export function DingdongFeatureActivity({ activityText, onPress }: { activityText: string; onPress?: () => void }) {
  return (
    <OptionalPressable
      aria-label={activityText}
      onPress={onPress}
      className="text-center"
      style={{
        position: 'relative',
        background: vars.dingdongFeatures.activityButtonGradient,
        borderRadius: vars.dingdongFeatures.activityButtonRadius,
        border: 'none',
        cursor: onPress ? 'pointer' : undefined,
        height: vars.dingdongFeatures.activityButtonHeight,
        paddingLeft: vars.space['6'],
        paddingRight: vars.space['6'],
        boxShadow: vars.dingdongFeatures.activityButtonShadow,
        display: 'flex',
        alignItems: 'center',
        flexShrink: 0,
      }}
    >
      <span
        style={{
          font: vars.dingdongFeatures.activityButtonText,
          color: vars.color.text.inverse,
          whiteSpace: 'nowrap',
        }}
      >
        {activityText}
      </span>
    </OptionalPressable>
  )
}

export function DingdongFeatureTile({ tile, onPress }: { tile: FeatureTile; onPress?: () => void }) {
  return (
    <OptionalPressable
      aria-label={tile.label}
      onPress={onPress}
      className="text-center"
      style={{
        flexShrink: 0,
        width: vars.dingdongFeatures.tileWidth,
        height: vars.dingdongFeatures.tileHeight,
        background: vars.dingdongFeatures.cardGradient,
        borderRadius: vars.dingdongFeatures.tileRadius,
        border: 'none',
        cursor: onPress ? 'pointer' : undefined,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: vars.space['3'],
        paddingTop: vars.space['3'],
        paddingBottom: vars.space['3'],
        isolation: 'isolate',
      }}
    >
      <span
        style={{
          font: vars.dingdongFeatures.tileLabelText,
          color: vars.dingdongFeatures.tileTextColor,
          textAlign: 'center',
          width: vars.dingdongFeatures.tileLabelWidth,
          display: 'block',
        }}
      >
        {tile.label}
      </span>
      <div
        style={{
          width: vars.dingdongFeatures.tileImageSize,
          height: vars.dingdongFeatures.tileImageSize,
          borderRadius: vars.dingdongFeatures.tileImageRadius,
          overflow: 'hidden',
          flexShrink: 0,
        }}
      >
        <img
          src={tile.image}
          alt={tile.label}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            // darken 把商品图的白底融进浅色卡片底；夜间卡片底变深（dingdong-features.card-gradient），darken 会把商品图整个压没，
            // 改回 normal（商品图不压暗：色板对比「商品图片蒙层」夜间 0%）。开关见 @ddmc-ds/ui 的 dark-only.css（组件暗黑模式 D4）
            mixBlendMode: 'var(--ddmc-dark-blend, darken)' as CSSProperties['mixBlendMode'],
          }}
        />
      </div>
    </OptionalPressable>
  )
}

export function DingdongFeatures({
  activityText = '天天赢免单',
  tiles = [],
  onTitlePress,
  onActivityPress,
  onSelect,
  className,
  style,
}: DingdongFeaturesProps): ReactElement {
  const markers = componentMarkers(dingdongFeaturesMeta)

  return (
    <div
      {...markers}
      className={className}
      style={{
        width: '100%',
        position: 'relative',
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {/* 标题行 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
          height: vars.size['24'],
          gap: vars.space['6'],
        }}
      >
        <DingdongFeatureTitle onPress={onTitlePress} />
        <DingdongFeatureActivity activityText={activityText} onPress={onActivityPress} />
      </div>

      {/* 瓷片区 */}
      <div
        style={{
          display: 'flex',
          gap: vars.space['6'],
          alignItems: 'center',
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
          paddingTop: vars.space['9'],
          overflowX: 'auto',
          scrollbarWidth: 'none',
        }}
      >
        {tiles.map((tile) => (
          <DingdongFeatureTile key={tile.label} tile={tile} onPress={onSelect && (() => onSelect({ key: tile.label }))} />
        ))}
      </div>
    </div>
  )
}
