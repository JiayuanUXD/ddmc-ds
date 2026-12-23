import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { ProductCard } from '@ddmc-ds/biz'
import { ImageDim, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { ALL_SUB_CATEGORY, supermarketFeedDef } from './supermarket-feed.contract.js'

export const supermarketFeedBlock = defineBlock({
  ...supermarketFeedDef,
  render: (props, ctx) => {
    const cardPress = ctx.handler('cardPress')
    const add = ctx.handler('add')
    const posterPress = ctx.handler('posterPress')
    const group = props.groups.find((item) => item.categoryId === props.activeCategory)
    const sub = props.activeSubCategory
    const products = (group?.products ?? []).filter((item) => !sub || sub === ALL_SUB_CATEGORY || item.subCategory === sub)
    const poster = group?.poster

    const cards = products.map((item) => (
      <ProductCard
        key={item.id}
        layout="double-col"
        image={item.image}
        title={item.title}
        titleTags={item.isNew ? ['new'] : undefined}
        price={item.price}
        unit={item.unit}
        benefitPoint={item.benefitPoint}
        mktTags={item.mktTags}
        originPrice={item.originPrice}
        orderCount={item.orderCount}
        rankBanner={item.rankBanner}
        star={item.star}
        outOfStock={item.outOfStock}
        onPress={cardPress && (() => cardPress({ id: item.id }))}
        onCartPress={add && (() => add({ id: item.id }))}
      />
    ))
    if (poster) {
      cards.unshift(
        <OptionalPressable
          key="poster"
          data-part="supermarket-poster"
          aria-label={poster.label}
          onPress={posterPress && (() => posterPress({ categoryId: props.activeCategory }))}
          className="relative block w-full shrink-0 overflow-hidden rounded-9 bg-card p-0 text-center"
          style={{ aspectRatio: '2 / 3' }}
        >
          <img src={poster.image} alt="" className="block h-full w-full object-cover" />
          <ImageDim />
        </OptionalPressable>,
      )
    }
    const column = { minWidth: vars.size['0'], gap: vars.space['9'] }

    return (
      <div
        data-part="supermarket-feed"
        style={{
          minHeight: vars.supermarketFeed.minHeight,
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
          paddingTop: vars.space['9'],
          paddingBottom: vars.space['16'],
          // 超市页的加购按钮是橙色：只在本楼层内覆盖按钮底色
          '--cart-button-fill': vars.supermarketTheme.cartFill,
        } as CSSProperties}
      >
        {cards.length === 0 ? (
          <p className="type-standard-14 text-tertiary text-center" style={{ paddingTop: vars.space['32'] }}>
            该分类暂无商品
          </p>
        ) : (
          <div className="flex items-start" style={{ gap: vars.space['9'] }}>
            <div className="flex flex-1 flex-col" style={column}>
              {cards.filter((_, index) => index % 2 === 0)}
            </div>
            <div className="flex flex-1 flex-col" style={column}>
              {cards.filter((_, index) => index % 2 === 1)}
            </div>
          </div>
        )}
      </div>
    )
  },
})
