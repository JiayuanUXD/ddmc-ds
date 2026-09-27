import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { spaceToPx } from '../token-values.js'
import { priceTextTagContract } from './price-text-tag.contract.js'

export type PriceTextTagVariant = 'pinkPrice' | 'pinkText' | 'redText'

export interface PriceTextTagProps {
  /** 展示风格：pinkPrice=粉底价格（可带划线原价）、pinkText=粉底文字、redText=红底文字 */
  variant: PriceTextTagVariant
  /** 价格数字字符串，variant="pinkPrice" 时使用，如 "6.5" */
  price?: string
  /** 划线原价，variant="pinkPrice" 时可选，如 "23.88" */
  originalPrice?: string
  /** 文字内容，variant="pinkText"/"redText" 时使用，如 "尝鲜价¥16.55" */
  text?: string
  className?: string
}

const markers = componentMarkers(priceTextTagContract)

// pinkPrice/pinkText 共用的粉底色是 Figma 专属值 #FFEFEF，与 color.status.errorSubtle
// （= color.red.50 = #FFF5F5，ΔE2000=2.61）足够接近，复用语义值而不单独登记组件值——与
// frenzy-price-tag.badge-gradient 说明里 #FFF0F0 归并到同一个语义值是同一类处理，见 rules.md。
const PINK_BG = vars.color.status.errorSubtle

/**
 * "今日疯抢"场景中非标准疯抢价的特殊价格标签（尝鲜价、补贴价等），3 种风格见 rules.md。
 */
export function PriceTextTag({ variant, price, originalPrice, text, className }: PriceTextTagProps) {
  if (variant === 'pinkPrice') {
    const pillStyle: CSSProperties = {
      display: 'inline-flex',
      alignItems: 'center',
      height: vars.size['16'],
      paddingLeft: spaceToPx('3'),
      paddingRight: spaceToPx('3'),
      background: PINK_BG,
      borderRadius: vars.radius['10'],
      flexShrink: 0,
      lineHeight: 0,
    }
    const priceTextStyle: CSSProperties = { font: vars.text.price['12'], color: vars.color.price.default }
    const originalStyle: CSSProperties = {
      font: vars.text.standard['11'],
      color: vars.color.text.tertiary,
      textDecoration: 'line-through',
      whiteSpace: 'nowrap',
      flexShrink: 0,
    }

    return (
      // 有划线原价时，文字被拆成"现价""原价"两个独立元素，屏幕阅读器按视觉顺序朗读会分不清
      // 哪个是原价、哪个是现价，用容器上的 aria-label 提供组合后的无障碍名称；没有原价时两段都
      // 不需要（现价数字本身已经是完整信息）。
      <div
        {...markers}
        aria-label={originalPrice ? `原价 ¥${originalPrice}，现价 ¥${price}` : undefined}
        className={className}
        style={{ display: 'inline-flex', alignItems: 'center', gap: spaceToPx('3'), flexShrink: 0 }}
      >
        <div style={pillStyle}>
          <span style={priceTextStyle}>¥{price}</span>
        </div>
        {originalPrice && <span style={originalStyle}>¥{originalPrice}</span>}
      </div>
    )
  }

  const isRed = variant === 'redText'
  const style: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    height: vars.size['16'],
    paddingLeft: spaceToPx('4'),
    paddingRight: spaceToPx('4'),
    background: isRed ? vars.color.status.error : PINK_BG,
    borderRadius: vars.radius['8'],
    flexShrink: 0,
  }
  const textStyle: CSSProperties = {
    font: vars.priceTextTag.labelText,
    color: isRed ? vars.color.text.inverse : vars.color.price.default,
    whiteSpace: 'nowrap',
  }

  return (
    <div {...markers} className={className} style={style}>
      <span style={textStyle}>{text}</span>
    </div>
  )
}
