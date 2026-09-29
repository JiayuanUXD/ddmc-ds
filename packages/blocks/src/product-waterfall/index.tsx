import { vars } from '@ddmc-ds/tokens'
import { ProductCard } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { productWaterfallDef } from './product-waterfall.contract.js'

export const productWaterfallBlock = defineBlock({
  ...productWaterfallDef,
  render: (props, ctx) => {
    const cardPress = ctx.handler('cardPress')
    const add = ctx.handler('add')
    const leftCol = props.products.filter((_, i) => i % 2 === 0)
    const rightCol = props.products.filter((_, i) => i % 2 === 1)

    return (
      <div
        style={{
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
          paddingTop: vars.space['9'],
          paddingBottom: vars.space['16'],
          display: 'flex',
          gap: vars.space['9'],
          alignItems: 'flex-start',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ flex: 1, minWidth: vars.size['0'], display: 'flex', flexDirection: 'column', gap: vars.space['9'] }}>
          {leftCol.map((item) => (
            <ProductCard
              key={item.id}
              layout="double-col"
              image={item.image}
              title={item.title}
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
          ))}
        </div>
        <div style={{ flex: 1, minWidth: vars.size['0'], display: 'flex', flexDirection: 'column', gap: vars.space['9'] }}>
          {rightCol.map((item) => (
            <ProductCard
              key={item.id}
              layout="double-col"
              image={item.image}
              title={item.title}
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
          ))}
        </div>
      </div>
    )
  },
})

export default productWaterfallBlock
