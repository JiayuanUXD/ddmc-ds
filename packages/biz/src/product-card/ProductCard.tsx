import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { CartButton, Icon, OptionalPressable, TitleTag, type BadgeData, type TitleTagType } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { splitPrice } from '../price/Price.js'
import { productCardMeta } from './product-card.meta.js'

import rankTopSvg from './assets/rank-top.svg'
import rankArrowSvg from './assets/rank-arrow.svg'
import tagExpandSvg from './assets/tag-expand.svg'
import tagGreenCardLeafSvg from './assets/tag-green-card-leaf.svg'
import tagLowPriceIconSvg from './assets/tag-low-price-icon.svg'
import tagFrenzyPriceSvg from './assets/tag-frenzy-price.svg'

export type ProductCardLayout = 'single-col' | 'double-col' | 'three-col' | 'swimlane' | 'new-user'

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

export interface ProductCardProps {
  /** 布局类型，默认 double-col */
  layout?: ProductCardLayout
  /** 搜索大字版仅标题由14/16提升到16/18，默认布局不变 */
  textSize?: 'default' | 'large'
  /** 商品主图 URL */
  image: string
  /** 商品标题 */
  title: string
  /** 售价字符串，如 "38.76" */
  price: string
  /** 计量单位，默认 "/份" */
  unit?: string
  /** 划线原价，如 "45.00" */
  originPrice?: string
  /** 利益点卖点文案，如 "鲜甜多汁｜原产地直供" */
  benefitPoint?: string
  /** 营销标签列表 */
  mktTags?: MarketingTag[]
  /** 下单人数文案，如 "2.1万人已下单" */
  orderCount?: string
  /** 榜单横幅文案，如 "新鲜水果榜第1名" */
  rankBanner?: string
  /** 榜单标签文案，金色纯文字，如 "水产海鲜榜 第1名" */
  rankTag?: string
  titleLines?: number
  imageBadges?:{topImage?:string;topText?:string;bottomImage?:string;bottomValue?:string;bottomUnit?:string}
  /** 推荐理由，如 "免费宰杀｜高蛋白｜干净无沙" */
  recommendReason?: string
  /** 标题前业务标签，取值与 TitleTag 的 type 一致 */
  titleTags?: TitleTagType[]
  /** 是否显示品质五星徽标 */
  star?: boolean
  /** 是否缺货售罄 */
  outOfStock?: boolean
  /** 缺货状态提示文案，默认 "缺货公告" */
  outOfStockText?: string
  /** 加购数量角标（CONVENTIONS §7：与 Badge 共用的数据形状） */
  badge?: BadgeData
  /** 点击卡片整体 */
  onPress?: (payload: { title: string; price: string }) => void
  /** 点击加购按钮 */
  onCartPress?: (payload: { title: string; price: string }) => void
  className?: string
  style?: React.CSSProperties
}

/** 标题行 */
function TitleRow({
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
function RankTag({ text }: { text: string }) {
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
function LargePrice({ value, unit }: { value: string; unit: string }) {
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
function SmallPrice({ value, unit }: { value: string; unit: string }) {
  return (
    <div className="flex items-baseline text-price">
      <span className="type-price-10">¥</span>
      <span className="type-price-14">{value}</span>
      <span className="type-standard-10 text-tertiary whitespace-nowrap">{unit}</span>
    </div>
  )
}

/** 价格含划线原价（泳道 / 新人专区） */
function PriceWithOrigin({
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
function MarketingTagRow({ tags, showExpand = false }: { tags: MarketingTag[]; showExpand?: boolean }) {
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
function RankBanner({ text }: { text: string }) {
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
function StarBadge() {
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
function OutOfStockMask({ text, isDoubleCol = false }: { text: string; isDoubleCol?: boolean }) {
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

export function ProductCard({
  layout = 'double-col',
  textSize = 'default',
  image,
  title,
  price,
  unit = '/份',
  originPrice,
  benefitPoint,
  mktTags = [],
  orderCount,
  rankBanner,
  rankTag,
  titleLines,
  imageBadges,
  recommendReason,
  titleTags,
  star = false,
  outOfStock = false,
  outOfStockText = '缺货公告',
  badge,
  onPress,
  onCartPress,
  className = '',
  style,
}: ProductCardProps) {
  const markers = componentMarkers(productCardMeta)

  const handleCardClick = () => {
    onPress?.({ title, price })
  }

  const handleCartClick = () => {
    onCartPress?.({ title, price })
  }

  // ── 单列商卡 ─────────────────────────────────────────────────
  if (layout === 'single-col') {
    return (
      <div
        {...markers}
        className={`relative isolate flex items-start overflow-hidden ${className}`.trim()}
        style={{
          backgroundColor: vars.color.bg.card,
          gap: vars.space['9'],
          padding: vars.space['9'],
          ...style,
        }}
      >
        {/* 图片区域 */}
        <div
          className="relative shrink-0 overflow-hidden"
          style={{
            width: vars.productCard.singleColImageSize,
            height: vars.productCard.singleColImageSize,
            borderRadius: vars.radius['3'],
          }}
        >
          <img src={image} alt={title} className="block h-full w-full object-cover" />
          {imageBadges&&<><div className="absolute top-0 right-0" style={{margin:vars.space['6']}}>{imageBadges.topImage&&<img src={imageBadges.topImage} alt="" className="block"/>}{imageBadges.topText&&<span className="absolute inset-0 flex items-center justify-center type-standard-11 text-inverse">{imageBadges.topText}</span>}</div><div className="absolute bottom-0 left-0">{imageBadges.bottomImage&&<img src={imageBadges.bottomImage} alt="" className="block"/>}{imageBadges.bottomValue&&<span className="absolute inset-0 inline-flex items-center justify-center type-price-20 text-primary" style={{gap:vars.space['3']}}>{imageBadges.bottomValue}<span className="type-header-10">{imageBadges.bottomUnit}</span></span>}</div></>}
          {outOfStock && <OutOfStockMask text={outOfStockText} isDoubleCol={false} />}
        </div>

        {/* 信息区 */}
        <div
          className="flex min-w-0 flex-1 flex-col"
          style={{
            gap: vars.space['3'],
            minHeight: vars.productCard.singleColImageSize,
          }}
        >
          <div className="flex flex-col" style={{ gap: vars.space['6'] }}>
            <TitleRow title={title} titleTags={titleTags} textSize={textSize} />
            {(star || benefitPoint) && (
              <div className="flex items-start" style={{ gap: vars.space['3'] }}>
                {star && <StarBadge />}
                {benefitPoint && (
                  <p
                    className="type-standard-11 text-tertiary m-0 flex-1"
                  >
                    {benefitPoint}
                  </p>
                )}
              </div>
            )}
            {mktTags.length > 0 && <MarketingTagRow tags={mktTags} showExpand />}
            {orderCount && (
              <p
                className="type-standard-11 m-0"
                style={{
                  color: vars.productCard.orderCountText,
                }}
              >
                {orderCount}
              </p>
            )}
            {recommendReason && <p className="type-standard-11 text-tertiary m-0">{recommendReason}</p>}
            {rankTag && <RankTag text={rankTag} />}
          </div>

          {/* 价格与加购 */}
          <div className="mt-auto flex flex-col" style={{ gap: vars.space['3'] }}>
            <div className="flex items-center justify-between">
              <LargePrice value={price} unit={unit} />
              <div className="relative z-sticky">
                <CartButton
                  size="large"
                  state={outOfStock ? 'out-of-stock' : 'default'}
                  disabled={outOfStock}
                  badge={badge}
                  onPress={!outOfStock && onCartPress ? handleCartClick : undefined}
                />
              </div>
            </div>
            {rankBanner && <RankBanner text={rankBanner} />}
          </div>
        </div>
      {/* 整卡点击热区（P1-R11 / CONVENTIONS §4、C4）：铺满卡片的透明按钮，作为根节点的最后一个
          子节点盖在整个卡片之上；加购按钮用更高的层级（z-sticky，根节点的 isolate 保证不外溢）抬出来——
          两者是兄弟节点，不形成控件嵌套。onPress 缺席时整块不渲染，不会留下"点了没反应"的可聚焦控件。 */}
      {onPress && (
        <OptionalPressable
          aria-label={`${title} 查看商品详情`}
          onPress={handleCardClick}
          className="absolute inset-0 z-base"
          style={{
            cursor: 'pointer',
            padding: 0,
            border: 'none',
            background: 'transparent',
          }}
        />
      )}
      </div>
    )
  }

  // ── 双列商卡 ─────────────────────────────────────────────────
  if (layout === 'double-col') {
    return (
      <div
        {...markers}
        className={`relative isolate flex flex-col overflow-hidden ${className}`.trim()}
        style={{
          backgroundColor: vars.color.bg.card,
          borderRadius: vars.radius['12'],
          ...style,
        }}
      >
        {/* 图片区域 */}
        <div className="relative w-full overflow-hidden" style={{ aspectRatio: '1 / 1' }}>
          <img src={image} alt={title} className="block h-full w-full object-cover" />
          {imageBadges&&<><div className="absolute top-0 right-0" style={{margin:vars.space['6']}}>{imageBadges.topImage&&<img src={imageBadges.topImage} alt="" className="block"/>}{imageBadges.topText&&<span className="absolute inset-0 flex items-center justify-center type-standard-11 text-inverse">{imageBadges.topText}</span>}</div><div className="absolute bottom-0 left-0">{imageBadges.bottomImage&&<img src={imageBadges.bottomImage} alt="" className="block"/>}{imageBadges.bottomValue&&<span className="absolute inset-0 inline-flex items-center justify-center type-price-20 text-primary" style={{gap:vars.space['3']}}>{imageBadges.bottomValue}<span className="type-header-10">{imageBadges.bottomUnit}</span></span>}</div></>}
          {outOfStock && <OutOfStockMask text={outOfStockText} isDoubleCol={true} />}
        </div>

        {/* 详情与操作 */}
        <div
          className="flex flex-col"
          style={{
            backgroundColor: vars.color.bg.card,
            gap: vars.space['6'],
            paddingTop: vars.space['6'],
            paddingLeft: vars.space['9'],
            paddingRight: vars.space['9'],
            paddingBottom: vars.space['9'],
          }}
        >
          <div className="flex flex-col" style={{ gap: vars.space['6'] }}>
            <TitleRow title={title} titleTags={titleTags} maxLines={titleLines} regularSize textSize={textSize} />
            {(star || benefitPoint) && (
              <div className="flex items-start" style={{ gap: vars.space['3'] }}>
                {star && <StarBadge />}
                {benefitPoint && (
                  <p
                    className="type-standard-11 text-tertiary m-0 flex-1 min-w-0 truncate"
                  >
                    {benefitPoint}
                  </p>
                )}
              </div>
            )}
            {mktTags.length > 0 && <MarketingTagRow tags={mktTags} showExpand />}
            {orderCount && (
              <p
                className="type-standard-11 m-0"
                style={{
                  color: vars.productCard.orderCountText,
                }}
              >
                {orderCount}
              </p>
            )}
            {recommendReason && <p className="type-standard-11 text-tertiary m-0">{recommendReason}</p>}
            {rankTag && <RankTag text={rankTag} />}
          </div>

          <div className="flex flex-col" style={{ gap: vars.space['3'] }}>
            <div className="flex items-center justify-between">
              <LargePrice value={price} unit={unit} />
              <div className="relative z-sticky">
                <CartButton
                  size="large"
                  state={outOfStock ? 'out-of-stock' : 'default'}
                  disabled={outOfStock}
                  badge={badge}
                  onPress={!outOfStock && onCartPress ? handleCartClick : undefined}
                />
              </div>
            </div>
            {rankBanner && <RankBanner text={rankBanner} />}
          </div>
        </div>
      {/* 整卡点击热区（P1-R11 / CONVENTIONS §4、C4）：铺满卡片的透明按钮，作为根节点的最后一个
          子节点盖在整个卡片之上；加购按钮用更高的层级（z-sticky，根节点的 isolate 保证不外溢）抬出来——
          两者是兄弟节点，不形成控件嵌套。onPress 缺席时整块不渲染，不会留下"点了没反应"的可聚焦控件。 */}
      {onPress && (
        <OptionalPressable
          aria-label={`${title} 查看商品详情`}
          onPress={handleCardClick}
          className="absolute inset-0 z-base"
          style={{
            cursor: 'pointer',
            padding: 0,
            border: 'none',
            background: 'transparent',
          }}
        />
      )}
      </div>
    )
  }

  // ── 泳道商卡 ─────────────────────────────────────────────────
  if (layout === 'swimlane') {
    return (
      <div
        {...markers}
        className={`relative isolate flex flex-col overflow-hidden ${className}`.trim()}
        style={{
          backgroundColor: vars.color.bg.card,
          borderRadius: vars.radius['6'],
          ...style,
        }}
      >
        <div
          className="relative shrink-0 overflow-hidden"
          style={{
            width: vars.productCard.swimlaneImageSize,
            height: vars.productCard.swimlaneImageSize,
          }}
        >
          <img src={image} alt={title} className="block h-full w-full object-cover" />
          {imageBadges&&<><div className="absolute top-0 right-0" style={{margin:vars.space['6']}}>{imageBadges.topImage&&<img src={imageBadges.topImage} alt="" className="block"/>}{imageBadges.topText&&<span className="absolute inset-0 flex items-center justify-center type-standard-11 text-inverse">{imageBadges.topText}</span>}</div><div className="absolute bottom-0 left-0">{imageBadges.bottomImage&&<img src={imageBadges.bottomImage} alt="" className="block"/>}{imageBadges.bottomValue&&<span className="absolute inset-0 inline-flex items-center justify-center type-price-20 text-primary" style={{gap:vars.space['3']}}>{imageBadges.bottomValue}<span className="type-header-10">{imageBadges.bottomUnit}</span></span>}</div></>}
          {outOfStock && <OutOfStockMask text={outOfStockText} isDoubleCol={false} />}
        </div>
        <div
          className="flex flex-1 flex-col"
          style={{
            gap: vars.space['6'],
            padding: vars.space['6'],
          }}
        >
          <TitleRow title={title} titleTags={titleTags} maxLines={1} />
          {mktTags.length > 0 && <MarketingTagRow tags={mktTags} />}
          <div className="mt-auto flex items-center justify-between">
            <PriceWithOrigin value={price} unit={unit} originPrice={originPrice} />
            <div className="relative z-sticky">
              <CartButton
                size="medium"
                state={outOfStock ? 'out-of-stock' : 'default'}
                disabled={outOfStock}
                badge={badge}
                onPress={!outOfStock && onCartPress ? handleCartClick : undefined}
              />
            </div>
          </div>
        </div>
      {/* 整卡点击热区（P1-R11 / CONVENTIONS §4、C4）：铺满卡片的透明按钮，作为根节点的最后一个
          子节点盖在整个卡片之上；加购按钮用更高的层级（z-sticky，根节点的 isolate 保证不外溢）抬出来——
          两者是兄弟节点，不形成控件嵌套。onPress 缺席时整块不渲染，不会留下"点了没反应"的可聚焦控件。 */}
      {onPress && (
        <OptionalPressable
          aria-label={`${title} 查看商品详情`}
          onPress={handleCardClick}
          className="absolute inset-0 z-base"
          style={{
            cursor: 'pointer',
            padding: 0,
            border: 'none',
            background: 'transparent',
          }}
        />
      )}
      </div>
    )
  }

  // ── 新人专区商卡 ─────────────────────────────────────────────
  if (layout === 'new-user') {
    return (
      <div
        {...markers}
        className={`relative isolate flex flex-col overflow-hidden ${className}`.trim()}
        style={{
          backgroundColor: vars.color.bg.card,
          borderRadius: vars.radius['6'],
          ...style,
        }}
      >
        <div
          style={{
            paddingTop: vars.space['6'],
            paddingLeft: vars.space['6'],
            paddingRight: vars.space['6'],
            paddingBottom: 0,
          }}
        >
          <div
            className="relative overflow-hidden"
            style={{
              width: vars.productCard.newUserImageSize,
              height: vars.productCard.newUserImageSize,
              borderRadius: vars.radius['3'],
            }}
          >
            <img src={image} alt={title} className="block h-full w-full object-cover" />
            {imageBadges&&<><div className="absolute top-0 right-0" style={{margin:vars.space['6']}}>{imageBadges.topImage&&<img src={imageBadges.topImage} alt="" className="block"/>}{imageBadges.topText&&<span className="absolute inset-0 flex items-center justify-center type-standard-11 text-inverse">{imageBadges.topText}</span>}</div><div className="absolute bottom-0 left-0">{imageBadges.bottomImage&&<img src={imageBadges.bottomImage} alt="" className="block"/>}{imageBadges.bottomValue&&<span className="absolute inset-0 inline-flex items-center justify-center type-price-20 text-primary" style={{gap:vars.space['3']}}>{imageBadges.bottomValue}<span className="type-header-10">{imageBadges.bottomUnit}</span></span>}</div></>}
          {outOfStock && <OutOfStockMask text={outOfStockText} isDoubleCol={false} />}
          </div>
        </div>
        <div
          className="flex flex-col justify-between"
          style={{
            height: vars.productCard.newUserContentHeight,
            gap: vars.space['6'],
            padding: vars.space['6'],
          }}
        >
          <TitleRow title={title} titleTags={titleTags} maxLines={1} />
          <div className="mt-auto flex items-center justify-between">
            <PriceWithOrigin value={price} unit={unit} originPrice={originPrice} />
            <div className="relative z-sticky">
              <CartButton
                size="medium"
                state={outOfStock ? 'out-of-stock' : 'default'}
                disabled={outOfStock}
                badge={badge}
                onPress={!outOfStock && onCartPress ? handleCartClick : undefined}
              />
            </div>
          </div>
        </div>
      {/* 整卡点击热区（P1-R11 / CONVENTIONS §4、C4）：铺满卡片的透明按钮，作为根节点的最后一个
          子节点盖在整个卡片之上；加购按钮用更高的层级（z-sticky，根节点的 isolate 保证不外溢）抬出来——
          两者是兄弟节点，不形成控件嵌套。onPress 缺席时整块不渲染，不会留下"点了没反应"的可聚焦控件。 */}
      {onPress && (
        <OptionalPressable
          aria-label={`${title} 查看商品详情`}
          onPress={handleCardClick}
          className="absolute inset-0 z-base"
          style={{
            cursor: 'pointer',
            padding: 0,
            border: 'none',
            background: 'transparent',
          }}
        />
      )}
      </div>
    )
  }

  // ── 三列商卡 ─────────────────────────────────────────────────
  return (
    <div
      {...markers}
      className={`relative isolate flex flex-col overflow-hidden ${className}`.trim()}
      style={{
        width: vars.productCard.threeColWidth,
        minHeight: vars.productCard.threeColMinHeight,
        backgroundColor: vars.color.bg.card,
        borderRadius: vars.radius['6'],
        ...style,
      }}
    >
      <div
        className="relative shrink-0 overflow-hidden"
        style={{
          width: vars.productCard.threeColWidth,
          height: vars.productCard.threeColWidth,
        }}
      >
        <img src={image} alt={title} className="block h-full w-full object-cover" />
        {imageBadges&&<><div className="absolute top-0 right-0" style={{margin:vars.space['6']}}>{imageBadges.topImage&&<img src={imageBadges.topImage} alt="" className="block"/>}{imageBadges.topText&&<span className="absolute inset-0 flex items-center justify-center type-standard-11 text-inverse">{imageBadges.topText}</span>}</div><div className="absolute bottom-0 left-0">{imageBadges.bottomImage&&<img src={imageBadges.bottomImage} alt="" className="block"/>}{imageBadges.bottomValue&&<span className="absolute inset-0 inline-flex items-center justify-center type-price-20 text-primary" style={{gap:vars.space['3']}}>{imageBadges.bottomValue}<span className="type-header-10">{imageBadges.bottomUnit}</span></span>}</div></>}
          {outOfStock && <OutOfStockMask text={outOfStockText} isDoubleCol={false} />}
      </div>

      <div
        className="flex flex-1 flex-col justify-between"
        style={{
          padding: vars.space['6'],
        }}
      >
        <TitleRow title={title} titleTags={titleTags} maxLines={2} />
        {mktTags.length > 0 && <MarketingTagRow tags={mktTags} />}
        <div className="flex items-center justify-between">
          <SmallPrice value={price} unit={unit} />
          <div className="relative z-sticky">
            <CartButton
              size="large"
              state={outOfStock ? 'out-of-stock' : 'default'}
              disabled={outOfStock}
              badge={badge}
              onPress={!outOfStock && onCartPress ? handleCartClick : undefined}
            />
          </div>
        </div>
      </div>
    {/* 整卡点击热区（P1-R11 / CONVENTIONS §4、C4）：铺满卡片的透明按钮，作为根节点的最后一个
        子节点盖在整个卡片之上；加购按钮用更高的层级（z-sticky，根节点的 isolate 保证不外溢）抬出来——
        两者是兄弟节点，不形成控件嵌套。onPress 缺席时整块不渲染，不会留下"点了没反应"的可聚焦控件。 */}
    {onPress && (
      <OptionalPressable
        aria-label={`${title} 查看商品详情`}
        onPress={handleCardClick}
        className="absolute inset-0 z-base"
        style={{
          cursor: 'pointer',
          padding: 0,
          border: 'none',
          background: 'transparent',
        }}
      />
    )}
    </div>
  )
}
