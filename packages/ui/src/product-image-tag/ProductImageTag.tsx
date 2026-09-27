import type { CSSProperties, ReactNode } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { spaceToPx } from '../token-values.js'
import { productImageTagContract } from './product-image-tag.contract.js'

export type ProductImageTagTone = 'pink' | 'orange' | 'yellow' | 'green' | 'red' | 'gray'

export interface ProductImageTagProps {
  /** 色调：pink/orange/yellow/green=纯色底+白字；red/gray=白底+描边+对应色文字，1:1 对应 ddds 的 6 个「类型」 */
  tone: ProductImageTagTone
  children: ReactNode
  className?: string
}

interface ToneSpec {
  background: string
  color: string
  borderColor?: string
}

// pink/orange/yellow/green 四个纯色底都是 Figma 专属值（色板任何色阶都没有精确对应），登记为
// product-image-tag.bg-* 组件值；red/gray 是白底 + 对应色描边，白底复用语义值 color.bg.card
// （纯白 #FFFFFF），文字/描边色也是 Figma 专属值，登记为组件值。见 rules.md「决策」。
const TONE_SPEC: Record<ProductImageTagTone, ToneSpec> = {
  pink: { background: vars.productImageTag.bgPink, color: vars.color.text.inverse },
  orange: { background: vars.productImageTag.bgOrange, color: vars.color.text.inverse },
  yellow: { background: vars.productImageTag.bgYellow, color: vars.color.text.inverse },
  green: { background: vars.productImageTag.bgGreen, color: vars.color.text.inverse },
  red: { background: vars.color.bg.card, color: vars.productImageTag.textRed, borderColor: vars.productImageTag.borderRed },
  gray: { background: vars.color.bg.card, color: vars.productImageTag.textGray, borderColor: vars.productImageTag.borderGray },
}

const markers = componentMarkers(productImageTagContract)

/**
 * 叠加在商品图片上的单个颜色底标签（角标、浮层文字）；见 rules.md 的色调选择规则。组件本身不定位，
 * 调用方需自行用 `className`/`style` 绝对定位到图片上（与 ddds 源码同样的约定，Badge 也是这个模式）。
 */
export function ProductImageTag({ tone, children, className }: ProductImageTagProps) {
  const spec = TONE_SPEC[tone]
  const paddingX = spaceToPx('4')

  const style: CSSProperties = {
    background: spec.background,
    color: spec.color,
    font: vars.productImageTag.text,
    height: vars.size['16'],
    borderRadius: vars.radius['2'],
    paddingLeft: paddingX,
    paddingRight: paddingX,
    boxSizing: 'border-box',
    ...(spec.borderColor ? { borderStyle: 'solid', borderWidth: vars.size['1'], borderColor: spec.borderColor } : {}),
  }

  return (
    <span
      {...markers}
      className={['inline-flex shrink-0 items-center justify-center whitespace-nowrap', className].filter(Boolean).join(' ')}
      style={style}
    >
      {children}
    </span>
  )
}
