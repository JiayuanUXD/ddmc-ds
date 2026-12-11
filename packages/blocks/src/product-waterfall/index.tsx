import { ProductCard } from '@ddmc-ds/biz'
import { addGatherProduct } from '../coupon-model.js'
import { defineBlock } from '../define.js'
import { productWaterfallDef } from './product-waterfall.contract.js'

export const productWaterfallBlock = defineBlock({
  ...productWaterfallDef,
  render: (props, ctx) => {
    const cardPress = ctx.handler('cardPress')
    const add = ctx.handler('add')
    const addProduct = (id: string) => {
      if (!add) return
      if (!props.quantities) { add({ id }); return }
      const result = addGatherProduct(props.products, props.quantities, id)
      const eligibleCount = result.quantities.filter(item => props.products.some(product => product.id === item.id)).reduce((sum, item) => sum + item.quantity, 0)
      const remainingGap = props.quantityThreshold !== undefined ? String(Math.max(0, props.quantityThreshold - eligibleCount))
        : props.spendThreshold === undefined ? undefined : String(Math.max(0, Math.round(props.spendThreshold * 100) - Math.round(Number(result.total.slice(1)) * 100)) / 100)
      add({ ...result, ...(remainingGap === undefined ? {} : { remainingGap }) })
    }
    const products = props.activeSort === 'price'
      ? [...props.products].sort((a, b) => Number(a.price) - Number(b.price))
      : props.activeSort === 'delivery'
        ? props.products.filter(item => item.deliverToday)
        : props.products
    const columns = [products.filter((_, index) => index % 2 === 0), products.filter((_, index) => index % 2 === 1)]

    return (
      <div className="box-border flex items-start gap-9 px-9 pt-9 pb-16">
        {columns.map((column, index) => (
          <div key={index} className="flex min-w-0 flex-1 flex-col gap-9">
            {column.map(({ id, deliverToday: _deliverToday, ...card }) => (
              <ProductCard
                key={id}
                {...card}
                layout="double-col"
                onPress={cardPress && (() => cardPress({ id }))}
                onCartPress={add && (() => addProduct(id))}
              />
            ))}
          </div>
        ))}
      </div>
    )
  },
})

export default productWaterfallBlock
