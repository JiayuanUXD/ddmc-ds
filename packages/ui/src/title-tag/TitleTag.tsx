import type { CSSProperties } from 'react'
import { values, vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { titleTagContract } from './title-tag.contract.js'

export type TitleTagType = 'frenzy' | 'presale' | 'new' | 'trend' | 'momSelect' | 'dingdongPick' | 'meiQiLin'
export type TitleTagSize = 'small' | 'large'

export interface TitleTagProps {
  /** 业务类型，决定颜色和文字，两者锁定不可分离 */
  type: TitleTagType
  /** small=商品卡片（10px），large=商品详情页（12px）。默认 small */
  size?: TitleTagSize
  className?: string
}

// Figma 专属值 —— 与色板无精确对应，按 CLAUDE.md「Figma 专属值可在组件顶部定义局部常量」的例外条款处理
// （tokens/README.md「未纳入 tokens 包的颜色」小节已记录这一决策：迁移本组件时继续按局部常量处理）。
// 「预售」的绿色与「新品」/「疯抢」等的白/深色文字都能精确对应现有设计变量，不在此列，见下方 CONFIG。
const FRENZY_RED = '#FC5455' // 疯抢
const TREND_ORANGE = '#FF8A00' // 趋势
const BABY_PINK = '#FE6999' // 宝妈严选
const SELECT_GOLD = '#C9A856' // 叮咚心选
const BRAND_DARKRED = '#EA333E' // 美麒麟
const NEW_FROM = '#9DFF4C' // 新品渐变起点
const NEW_TO = '#CBF529' // 新品渐变终点

interface TypeConfig {
  label: string
  background: string
  isGradient?: boolean
  textColor: string
}

const CONFIG: Record<TitleTagType, TypeConfig> = {
  frenzy: { label: '疯抢', background: FRENZY_RED, textColor: vars.color.text.inverse },
  // 预售的绿色与品牌色完全一致，直接引用语义值而不是局部常量
  presale: { label: '预售', background: vars.color.brand.default, textColor: vars.color.text.inverse },
  new: { label: '新品', background: `linear-gradient(90deg, ${NEW_FROM}, ${NEW_TO})`, isGradient: true, textColor: vars.color.text.primary },
  trend: { label: '趋势', background: TREND_ORANGE, textColor: vars.color.text.inverse },
  momSelect: { label: '宝妈严选', background: BABY_PINK, textColor: vars.color.text.inverse },
  dingdongPick: { label: '叮咚心选', background: SELECT_GOLD, textColor: vars.color.text.inverse },
  meiQiLin: { label: '美麒麟', background: BRAND_DARKRED, textColor: vars.color.text.inverse },
}

/** values.space 的数字阶梯键；排除 "card"/"page" 两个带用途的嵌套对象（不是纯像素阶梯） */
type SpaceStep = Exclude<keyof typeof values.space, 'card' | 'page'>

function px(key: SpaceStep): number {
  return Number.parseFloat(values.space[key])
}

const SIZE_SPEC: Record<TitleTagSize, { paddingX: number; paddingY: number; font: string }> = {
  small: { paddingX: px('3'), paddingY: px('1-5'), font: vars.titleTag.textSm },
  large: { paddingX: px('4'), paddingY: px('2'), font: vars.titleTag.textLg },
}

const markers = componentMarkers(titleTagContract)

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
    top: -px('1'),
  }

  return (
    <span {...markers} className={className} style={style}>
      {label}
    </span>
  )
}
