import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { spaceToPx } from '../token-values.js'
import { frenzyPriceTagContract } from './frenzy-price-tag.contract.js'

export interface FrenzyPriceTagProps {
  /** 疯抢价格，如 "5.8" / "19.88" / "190.88"（只负责展示，不做数字格式化） */
  price: string
  className?: string
}

// ddds「抢」角标左尖角内缩 5px（clip-path polygon 的第 1/4 个点），复用通用间距阶梯 space.5，
// 不新增组件值——见 rules.md「ddds 对比」。
const CHEVRON_INSET = spaceToPx('5')

const markers = componentMarkers(frenzyPriceTagContract)

/**
 * "今日疯抢"场次专属价格标签：左侧 ¥ 价格，右侧渐变红底"抢"角标。角标是 CSS `clip-path` 画出的
 * chevron 造型（左尖角指向价格区），不是 `<Icon>` 图标——ddds 源码本身就是纯 CSS 实现，没有内联
 * SVG 图形，不适用「裸图标族」的图标化改造（见 task-8-rulings.md 裁决 4）。
 */
export function FrenzyPriceTag({ price, className }: FrenzyPriceTagProps) {
  const containerStyle: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    height: vars.size['16'],
    background: vars.color.status.errorSubtle,
    borderRadius: vars.radius['8'],
    overflow: 'hidden',
    flexShrink: 0,
  }

  const priceWrapStyle: CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    paddingLeft: spaceToPx('4'),
    paddingRight: spaceToPx('2'),
    flexShrink: 0,
    lineHeight: 0,
  }

  const yuanStyle: CSSProperties = { font: vars.text.price['10'], color: vars.color.price.default }
  const digitsStyle: CSSProperties = { font: vars.text.price['14'], color: vars.color.price.default }

  const badgeStyle: CSSProperties = {
    width: vars.frenzyPriceTag.badgeWidth,
    height: vars.size['16'],
    flexShrink: 0,
    backgroundImage: vars.frenzyPriceTag.badgeGradient,
    clipPath: `polygon(${CHEVRON_INSET}px 0, 100% 0, 100% 100%, ${CHEVRON_INSET}px 100%, 0 50%)`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: spaceToPx('4'),
  }

  const badgeTextStyle: CSSProperties = { font: vars.frenzyPriceTag.badgeText, color: vars.color.text.inverse, whiteSpace: 'nowrap' }

  return (
    // 文字拆成"¥"/价格/"抢"三个独立 span，屏幕阅读器按视觉顺序朗读会丢失语境（如"¥ 5.8 抢"），
    // 用容器上的 aria-label 提供组合后的无障碍名称（P3-R 组件标准「display-only：仅在文字本身
    // 不够时才需要无障碍名称」）。
    <div {...markers} aria-label={`疯抢价 ¥${price}`} className={className} style={containerStyle}>
      <div style={priceWrapStyle}>
        <span style={yuanStyle}>¥</span>
        <span style={digitsStyle}>{price}</span>
      </div>
      <div style={badgeStyle}>
        <span style={badgeTextStyle}>抢</span>
      </div>
    </div>
  )
}
