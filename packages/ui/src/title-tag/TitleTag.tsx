import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { spaceToPx } from '../token-values.js'
import { titleTagMeta } from './title-tag.meta.js'

export type TitleTagType = 'frenzy' | 'presale' | 'new' | 'trend' | 'momSelect' | 'dingdongPick' | 'meiQiLin'
export type TitleTagSize = 'small' | 'large'

export interface TitleTagProps {
  /** 业务类型，决定颜色和文字，两者锁定不可分离 */
  type: TitleTagType
  /** small=商品卡片（10px），large=商品详情页（12px）。默认 small */
  size?: TitleTagSize
  className?: string
}

interface TypeConfig {
  label: string
  background: string
  isGradient?: boolean
  textColor: string
}

// 6 个业务色 + 新品渐变都是 Figma 专属值（色板任何色阶都没有精确对应），登记为组件值
// packages/tokens/src/component/title-tag.json，这里统一通过 vars.titleTag.* 引用，不出现字面量颜色。
// 「预售」的绿色与品牌色完全一致、两种文字色（白/深色）都精确对应语义值，直接引用对应的语义 token。
const CONFIG: Record<TitleTagType, TypeConfig> = {
  frenzy: { label: '疯抢', background: vars.titleTag.color.frenzy, textColor: vars.color.text.inverse },
  presale: { label: '预售', background: vars.color.brand.default, textColor: vars.color.text.inverse },
  new: {
    label: '新品',
    background: vars.titleTag.gradient.new,
    isGradient: true,
    textColor: vars.color.text.primary,
  },
  trend: { label: '趋势', background: vars.titleTag.color.trend, textColor: vars.color.text.inverse },
  momSelect: { label: '宝妈严选', background: vars.titleTag.color.baby, textColor: vars.color.text.inverse },
  dingdongPick: {
    label: '叮咚心选',
    background: vars.titleTag.color.select,
    textColor: vars.color.text.inverse,
  },
  meiQiLin: {
    label: '美麒麟',
    background: vars.titleTag.color.brandDarkred,
    textColor: vars.color.text.inverse,
  },
}

const SIZE_SPEC: Record<
  TitleTagSize,
  { paddingX: number; paddingY: CSSProperties['paddingTop']; font: string }
> = {
  small: { paddingX: spaceToPx('3'), paddingY: vars.titleTag.smallPaddingY, font: vars.titleTag.textSm },
  large: { paddingX: spaceToPx('4'), paddingY: spaceToPx('2'), font: vars.titleTag.textLg },
}

const markers = componentMarkers(titleTagMeta)

/** 商品标题前的彩色业务标签：颜色与文字由 `type` 锁定，不支持自定义文案（见 rules.md）。 */
export function TitleTag({ type, size = 'small', className }: TitleTagProps) {
  const { label, background, isGradient, textColor } = CONFIG[type]
  const spec = SIZE_SPEC[size]

  const style: CSSProperties = {
    ...(isGradient ? { backgroundImage: background } : { backgroundColor: background }),
    borderRadius: vars.radius['3'],
    paddingLeft: spec.paddingX,
    paddingRight: spec.paddingX,
    paddingTop: spec.paddingY,
    paddingBottom: spec.paddingY,
    color: textColor,
    font: spec.font,
    display: 'inline-block',
    whiteSpace: 'nowrap',
    flexShrink: 0,
    verticalAlign: 'middle',
    position: 'relative',
    top: -spaceToPx('1'),
  }

  return (
    <span
      {...markers}
      data-theme={type === 'new' ? 'light' : undefined}
      data-ddmc-theme-support={type === 'new' ? 'light-only' : undefined}
      className={className}
      style={style}
    >
      {label}
    </span>
  )
}
