import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, TitleTag, type TitleTagType } from '@ddmc-ds/ui'
import { splitPrice } from '../price/Price.js'

import rankTopSvg from './assets/rank-top.svg'
import rankArrowSvg from './assets/rank-arrow.svg'
import tagExpandSvg from './assets/tag-expand.svg'
import tagGreenCardLeafSvg from './assets/tag-green-card-leaf.svg'
import tagLowPriceIconSvg from './assets/tag-low-price-icon.svg'
import tagFrenzyPriceSvg from './assets/tag-frenzy-price.svg'

// 商品卡的内部零件（标题行、价格、营销标签、榜单角标、缺货遮罩……）。原来和 `ProductCard` 写在同一个 1076 行的文件里，
// 拆出来只是挪代码，渲染结果逐字不变；它们不是对外组件，对外只有 ProductCard。

export type MarketingTagType =
  | 'green'
  | 'pink'
  | 'orange'
  | 'blue'
  | 'save'
  | 'discount'
  | 'green-card-cashback'
  | 'low-price'
  | 'frenzy-price'

/** 分段标签（save/discount）左侧那个中文单字：显示名与标识符分开（总体方案 D8：代码用英文、中文作显示名，
 * 见 `docs/conventions/naming.md`）。对外 API 只认英文枚举，中文只在渲染这一处出现。 */
const SEGMENT_TAG_CHAR: Record<'save' | 'discount', string> = { save: '省', discount: '折' }

export interface MarketingTag {
  type: MarketingTagType
  text?: string
}

/** 标题行 */
export function TitleRow({
  title,
  titleTags,
  maxLines,
  regularSize=false,
  textSize = 'default',
}: {
  title: string
  titleTags?: TitleTagType[]
  textSize?: 'default' | 'large'
  maxLines?: number
  regularSize?: boolean
}) {
  const clampStyle: React.CSSProperties = maxLines
    ? {
        display: '-webkit-box',
        WebkitLineClamp: maxLines,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
        minHeight: `calc(${vars.size['14']} * ${maxLines})`,
      }
    : {}

  return (
    <p
      data-max-lines={maxLines}
      className={maxLines&&!regularSize ? 'type-standard-12 text-primary m-0' : textSize === 'large' ? 'type-header-16 text-primary m-0' : 'type-header-14 text-primary m-0'}
      style={{
        wordBreak: 'break-word',
        ...clampStyle,
      }}
    >
      {titleTags?.map((type) => (
        <React.Fragment key={type}>
          <TitleTag type={type} size="small" />{' '}
        </React.Fragment>
      ))}
      {title}
    </p>
  )
}

/** 榜单标签：金色纯文字（Figma An7YbG0EWIpL2ha3r1Wd0B 4079:54295） */
export function RankTag({ text }: { text: string }) {
  return (
    <span
      className="type-standard-11 inline-flex self-start whitespace-nowrap"
      style={{
        backgroundColor: vars.productCard.rankTagBg,
        color: vars.productCard.rankTagText,
        borderRadius: vars.radius['3'],
        paddingTop: vars.space['1'],
        paddingBottom: vars.space['1'],
        paddingLeft: vars.space['3'],
        paddingRight: vars.space['3'],
      }}
    >
      {text}
    </span>
  )
}

/** 大尺寸价格：¥(14px) + 整数(20px) + 小数(16px) + 单位(11px) */
export function LargePrice({ value, unit }: { value: string; unit: string }) {
  const [int, dec] = splitPrice(value)
  return (
    <div className="flex items-center" style={{ gap: vars.space['1'] }}>
      <div className="flex items-baseline text-price">
        <span className="type-price-14 text-center" style={{ width: vars.size['8'] }}>
          ¥
        </span>
        <span className="type-price-20">{int}</span>
        {dec && <span className="type-price-16">{dec}</span>}
      </div>
      <span
        className="type-standard-11 text-tertiary whitespace-nowrap"
        style={{
          paddingTop: vars.space['4'],
        }}
      >
        {unit}
      </span>
    </div>
  )
}

/** 小尺寸价格：¥(10px) + 价格(14px) + 单位(10px) */
export function SmallPrice({ value, unit }: { value: string; unit: string }) {
  return (
    <div className="flex items-baseline text-price">
      <span className="type-price-10">¥</span>
      <span className="type-price-14">{value}</span>
      <span className="type-standard-10 text-tertiary whitespace-nowrap">{unit}</span>
    </div>
  )
}

/** 价格含划线原价（泳道 / 新人专区） */
export function PriceWithOrigin({
  value,
  unit,
  originPrice,
}: {
  value: string
  unit: string
  originPrice?: string
}) {
  return (
    <div className="flex flex-col" style={{ gap: vars.space['1'] }}>
      <div className="flex items-baseline text-price">
        <span className="type-price-10">¥</span>
        <span className="type-price-14">{value}</span>
        <span className="type-standard-10 text-tertiary whitespace-nowrap">{unit}</span>
      </div>
      {originPrice && (
        <s
          className="type-strike-10 text-tertiary"
          style={{ textDecoration: 'line-through' }}
        >
          ¥{originPrice}
        </s>
      )}
    </div>
  )
}

/** 营销标签行 */
export function MarketingTagRow({ tags, showExpand = false }: { tags: MarketingTag[]; showExpand?: boolean }) {
  if (!tags || tags.length === 0) return null

  const renderTag = (tag: MarketingTag, i: number) => {
    // 单色底标签（绿/粉/橙/蓝）
    const solidBgConfig = {
      green: {
        bg: vars.color.status.successSubtle,
        border: vars.color.status.successBorder,
        text: vars.color.status.success,
      },
      pink: {
        bg: vars.color.status.errorSubtle,
        border: vars.color.status.errorBorder,
        text: vars.color.status.error,
      },
      orange: {
        bg: vars.productCard.tagOrangeBg,
        border: vars.productCard.tagOrangeBorder,
        text: vars.productCard.tagOrangeText,
      },
      blue: {
        bg: vars.productCard.tagBlueBg,
        border: vars.productCard.tagBlueBorder,
        text: vars.productCard.tagBlueText,
      },
    } as const

    if (tag.type in solidBgConfig) {
      const { bg, border, text } = solidBgConfig[tag.type as keyof typeof solidBgConfig]
      return (
        <div
          key={i}
          className="flex shrink-0 flex-col items-start justify-center"
          style={{
            backgroundColor: bg,
            borderWidth: vars.size['0-5'],
            borderStyle: 'solid',
            borderColor: border,
            borderRadius: vars.radius['3'],
            paddingTop: vars.space['1'],
            paddingBottom: vars.space['1'],
            paddingLeft: vars.space['3'],
            paddingRight: vars.space['3'],
          }}
        >
          <span
            className="type-standard-11 whitespace-nowrap"
            style={{
              color: text,
            }}
          >
            {tag.text}
          </span>
        </div>
      )
    }

    // 分段标签（省 / 折）
    if (tag.type === 'save' || tag.type === 'discount') {
      return (
        <div key={i} className="flex shrink-0 items-center">
          <div
            className="flex items-end justify-center"
            style={{
              backgroundColor: vars.color.status.error,
              borderRadius: `${vars.radius['3']} 0 0 ${vars.radius['3']}`,
              paddingTop: vars.space['3'],
              paddingBottom: vars.space['3'],
              paddingLeft: vars.productCard.discountTagLeftPaddingX,
              paddingRight: vars.productCard.discountTagLeftPaddingX,
            }}
          >
            <span
              style={{
                font: vars.productCard.rankBadgeCharText,
                color: vars.color.text.inverse,
                width: vars.productCard.discountTagCharWidth,
                textAlign: 'center',
              }}
            >
              {SEGMENT_TAG_CHAR[tag.type]}
            </span>
          </div>
          <div
            className="flex flex-col items-start justify-center"
            style={{
              borderWidth: vars.size['0-5'],
              borderStyle: 'solid',
              borderColor: vars.productCard.promoTextBorder,
              borderLeftWidth: 0,
              borderRadius: `0 ${vars.radius['3']} ${vars.radius['3']} 0`,
              paddingTop: vars.space['1'],
              paddingBottom: vars.space['1'],
              paddingLeft: vars.space['3'],
              paddingRight: vars.space['3'],
            }}
          >
            <span
              className="type-standard-11 whitespace-nowrap"
              style={{
                color: vars.color.status.error,
              }}
            >
              {tag.text}
            </span>
          </div>
        </div>
      )
    }

    // 绿卡返现
    if (tag.type === 'green-card-cashback') {
      return (
        <div key={i} className="flex shrink-0 items-center">
          <div
            className="flex shrink-0 items-center justify-center"
            style={{
              backgroundImage: vars.productCard.greenCashbackGradient,
              borderRadius: `${vars.radius['3']} 0 0 ${vars.radius['3']}`,
              width: vars.size['16'],
              height: vars.size['16'],
            }}
          >
            <img
              src={tagGreenCardLeafSvg}
              alt=""
              style={{
                width: vars.productCard.greenCardLeafWidth,
                height: vars.productCard.greenCardLeafHeight,
                display: 'block',
              }}
            />
          </div>
          <div
            className="flex flex-col items-center overflow-hidden"
            style={{
              borderWidth: vars.size['0-5'],
              borderStyle: 'solid',
              borderColor: vars.productCard.greenCashbackBorder,
              borderLeftWidth: 0,
              borderRadius: `0 ${vars.radius['3']} ${vars.radius['3']} 0`,
              paddingTop: vars.space['1'],
              paddingBottom: vars.space['1'],
              paddingLeft: vars.space['3'],
              paddingRight: vars.space['3'],
            }}
          >
            <span
              className="type-standard-11 whitespace-nowrap"
              style={{
                color: vars.productCard.greenCashbackText,
              }}
            >
              {tag.text}
            </span>
          </div>
        </div>
      )
    }

    // 近N天低价
    if (tag.type === 'low-price') {
      return (
        <div
          key={i}
          className="flex shrink-0 flex-col items-start justify-center"
          style={{
            backgroundColor: vars.color.status.errorSubtle,
            borderWidth: vars.size['0-5'],
            borderStyle: 'solid',
            borderColor: vars.color.status.errorBorder,
            borderRadius: vars.radius['3'],
            paddingTop: vars.space['1'],
            paddingBottom: vars.space['1'],
            paddingLeft: vars.space['3'],
            paddingRight: vars.space['3'],
          }}
        >
          <div className="flex items-center" style={{ gap: vars.space['1'] }}>
            <img
              src={tagLowPriceIconSvg}
              alt=""
              style={{
                width: vars.size['8'],
                height: vars.size['12'],
                display: 'block',
                flexShrink: 0,
              }}
            />
            <span
              className="type-standard-11 whitespace-nowrap"
              style={{
                color: vars.color.status.error,
              }}
            >
              {tag.text}
            </span>
          </div>
        </div>
      )
    }

    // 疯抢专享价
    if (tag.type === 'frenzy-price') {
      return (
        <div
          key={i}
          className="flex shrink-0 items-center justify-center"
          style={{
            backgroundImage: vars.productCard.frenzyPriceGradient,
            borderRadius: vars.productCard.frenzyTagRadius,
            height: vars.size['16'],
            paddingLeft: vars.productCard.frenzyTagPaddingX,
            paddingRight: vars.productCard.frenzyTagPaddingX,
          }}
        >
          <img
            src={tagFrenzyPriceSvg}
            alt="疯抢专享价"
            style={{
              width: vars.productCard.frenzyTagImageWidth,
              height: vars.productCard.frenzyTagImageHeight,
              display: 'block',
            }}
          />
        </div>
      )
    }

    return null
  }

  return (
    <div className="flex items-center overflow-hidden" style={{ gap: vars.space['3'] }}>
      <div className="flex shrink-0 items-start" style={{ gap: vars.space['3'] }}>
        {tags.map(renderTag)}
      </div>
      {showExpand && (
        <div className="flex flex-1 items-start justify-end" style={{ height: vars.size['14'], minWidth: vars.size['1'] }}>
          <img src={tagExpandSvg} alt="" style={{ width: vars.size['14'], height: vars.size['14'], flexShrink: 0 }} />
        </div>
      )}
    </div>
  )
}

/** 榜单横幅（单列 / 双列） */
export function RankBanner({ text }: { text: React.ReactNode }) {
  return (
    <div
      className="inline-flex items-center self-start"
      style={{
        backgroundColor: vars.productCard.rankBannerBg,
        borderRadius: vars.radius['4'],
      }}
    >
      <div className="flex items-center" style={{ gap: vars.space['3'], paddingRight: vars.space['3'] }}>
        <img
          src={rankTopSvg}
          alt=""
          style={{
            width: vars.productCard.rankTopWidth,
            height: vars.size['16'],
            flexShrink: 0,
          }}
        />
        <span
          className="type-standard-11 whitespace-nowrap"
          style={{
            color: vars.productCard.orderCountText,
          }}
        >
          {text}
        </span>
        <img
          src={rankArrowSvg}
          alt=""
          style={{
            width: vars.size['9'],
            height: vars.size['9'],
            flexShrink: 0,
          }}
        />
      </div>
    </div>
  )
}

/** 五星品质徽标 */
export function StarBadge() {
  return (
    <div
      className="inline-flex shrink-0 items-center justify-center"
      style={{
        backgroundColor: vars.color.brand.subtle,
        borderRadius: vars.radius['3'],
        paddingTop: vars.space['1'],
        paddingBottom: vars.space['1'],
        paddingLeft: vars.space['3'],
        paddingRight: vars.space['3'],
      }}
    >
      <span className="type-header-10 text-brand whitespace-nowrap">
        五星
      </span>
    </div>
  )
}

/** 缺货遮罩 */
export function OutOfStockMask({ text, isDoubleCol = false }: { text: string; isDoubleCol?: boolean }) {
  const isEstimated = text.includes('预计') || text.includes('到货时间')
  const isRestocking = text === '补货中'
  const isRemind = text === '到货提醒'

  const fontSize = isDoubleCol ? vars.size['12'] : vars.size['10']

  if (isEstimated) {
    return (
      <div
        data-part="缺货遮罩"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        style={{
          backgroundColor: vars.productCard.outOfStockMask,
        }}
      >
        <div
          className="inline-flex items-center text-center"
          style={{
            backgroundColor: vars.productCard.outOfStockOverlayBg,
            borderRadius: vars.radius['6'],
            paddingTop: vars.space['2'],
            paddingBottom: vars.space['2'],
            paddingLeft: vars.space['6'],
            paddingRight: vars.space['6'],
          }}
        >
          <span
            data-part="缺货文字"
            className="whitespace-normal text-center"
            style={{
              color: vars.color.text.inverse,
              fontSize,
            }}
          >
            {text}
          </span>
        </div>
      </div>
    )
  }

  if (isRestocking) {
    return (
      <div
        data-part="缺货遮罩"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        style={{
          backgroundColor: vars.productCard.outOfStockMask,
        }}
      >
        <div
          className="inline-flex items-center"
          style={{
            backgroundColor: vars.productCard.outOfStockDarkBg,
            borderRadius: vars.radius.full,
            paddingTop: vars.space['2'],
            paddingBottom: vars.space['2'],
            paddingLeft: vars.space['6'],
            paddingRight: vars.space['6'],
          }}
        >
          <span
            data-part="缺货文字"
            className="whitespace-nowrap"
            style={{
              color: vars.color.text.inverse,
              fontSize,
            }}
          >
            {text}
          </span>
        </div>
      </div>
    )
  }

  // 缺货公告 / 到货提醒
  const iconName = isRemind ? 'Bell' : 'Notice'
  return (
    <div
      data-part="缺货遮罩"
      className="pointer-events-none absolute inset-0 flex items-center justify-center"
      style={{
        backgroundColor: vars.productCard.outOfStockMask,
      }}
    >
      <div
        className="inline-flex items-center"
        style={{
          backgroundColor: vars.color.bg.card,
          borderRadius: vars.radius.full,
          paddingTop: vars.space['2'],
          paddingBottom: vars.space['2'],
          paddingLeft: vars.space['6'],
          paddingRight: vars.space['6'],
          gap: vars.space['2'],
          boxShadow: vars.shadow.level1,
        }}
      >
        <Icon name={iconName} size={12} className="icon-secondary" />
        <span
          data-part="缺货文字"
          className="whitespace-nowrap"
          style={{
            color: vars.color.text.primary,
            fontSize,
          }}
        >
          {text}
        </span>
      </div>
    </div>
  )
}
