import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Button, CartButton, OptionalPressable, type BadgeData, type TitleTagType } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { productCardMeta } from './product-card.meta.js'
import { MarketingTagRow, OutOfStockMask, PriceWithOrigin, RankBanner, RankTag, SmallPrice, LargePrice, StarBadge, TitleRow, type MarketingTag } from './parts.js'

export type { MarketingTag, MarketingTagType } from './parts.js'

export type ProductCardLayout = 'single-col' | 'double-col' | 'three-col' | 'swimlane' | 'new-user'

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
  /** 购买入口：常规加购或凑单抢购 */
  cartAction?: 'cart' | 'grab'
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
  cartAction = 'cart',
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
              <div className="flex min-w-0 items-baseline gap-3"><LargePrice value={price} unit={unit} />{originPrice && <s className="type-standard-11 text-tertiary">¥{originPrice}</s>}</div>
              <div className="relative z-sticky">
                {cartAction === 'grab' ? <Button size="medium" gradient="gradient.promo-red" aria-label="抢购" disabled={outOfStock} onPress={onCartPress && handleCartClick}>抢</Button> : <CartButton
                  size="large"
                  state={outOfStock ? 'out-of-stock' : 'default'}
                  disabled={outOfStock}
                  badge={badge}
                  onPress={!outOfStock && onCartPress ? handleCartClick : undefined}
                />}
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
              <div className="flex min-w-0 items-baseline gap-3"><LargePrice value={price} unit={unit} />{originPrice && <s className="type-standard-11 text-tertiary">¥{originPrice}</s>}</div>
              <div className="relative z-sticky">
                {cartAction === 'grab' ? <Button size="medium" gradient="gradient.promo-red" aria-label="抢购" disabled={outOfStock} onPress={onCartPress && handleCartClick}>抢</Button> : <CartButton
                  size="large"
                  state={outOfStock ? 'out-of-stock' : 'default'}
                  disabled={outOfStock}
                  badge={badge}
                  onPress={!outOfStock && onCartPress ? handleCartClick : undefined}
                />}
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
