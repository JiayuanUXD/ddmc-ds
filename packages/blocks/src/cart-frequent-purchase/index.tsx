import { useCartSession } from '../cart-session.js'
import type { z } from 'zod'
import type { BlockContext } from '../define.js'
import type { cartFrequentPurchaseProps } from './cart-frequent-purchase.contract.js'
import { ProductCard, CartRecommendations } from '@ddmc-ds/biz'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { vars } from '@ddmc-ds/tokens'
import { defineBlock } from '../define.js'
import { cartFrequentPurchaseDef } from './cart-frequent-purchase.contract.js'

export const cartFrequentPurchaseBlock = defineBlock({
  ...cartFrequentPurchaseDef,
  render:(props,ctx)=><FrequentContent props={props} ctx={ctx}/>,
})
function FrequentContent({props,ctx}:{props:z.infer<typeof cartFrequentPurchaseProps>;ctx:BlockContext<NonNullable<typeof cartFrequentPurchaseDef.events>>}){
 const session=useCartSession()

    const filterChange = ctx.handler('filterChange')
    const expandChange = ctx.handler('expandChange')
    const cardPress = ctx.handler('cardPress')
    const add = ctx.handler('add')
    const list = [...props.products]
    if (props.filter === 'purchase-count') list.sort((a, b) => ((b.purchaseCount ?? 0) - (a.purchaseCount ?? 0)) * (props.ascending ? -1 : 1))
    if (props.filter === 'discount') list.sort((a, b) => (a.discountRate ?? 1) - (b.discountRate ?? 1))
    const shown = props.filter === 'in-stock' ? list.filter(item => !item.outOfStock) : list
    const card = (item: typeof list[number], layout: 'single-col' | 'three-col') => <ProductCard key={item.id} {...item} layout={layout} style={{overflow:'visible'}} badge={session&&session.quantityFor(item)>0?{count:session.quantityFor(item)}:item.badge}
      onPress={cardPress && (() => cardPress({ id: item.id }))} onCartPress={session?()=>session.add(item):add && (() => add({ id: item.id }))} />
    return <div data-part="cart-frequent-purchase" data-variant={props.variant}>
      {props.variant === 'list' ? <section className="bg-card" style={{ borderTopLeftRadius: vars.radius.card, borderTopRightRadius: vars.radius.card }}>
        <div className="relative z-sticky flex items-center" style={{ height: vars.size['44'] }}>
          {(['purchase-count', 'discount', 'in-stock'] as const).map(key => <OptionalPressable key={key}
            onPress={filterChange && (() => filterChange({ filter: key, ascending: key === 'purchase-count' && props.filter === key ? !props.ascending : false }))}
            aria-pressed={props.filter === key} className={`relative hit-area-min-y flex flex-1 text-center items-center justify-center bg-transparent p-0 type-header-14 ${props.filter === key ? 'text-brand' : 'text-primary'}`}
            style={{ gap: vars.space['3'] }}>
            {{ 'purchase-count': '最多购买', discount: '折扣', 'in-stock': '有货' }[key]}
            {key === 'purchase-count' && <Icon name={props.ascending ? 'Up 2' : 'Down 2'} size={12} />}
          </OptionalPressable>)}
        </div>
        {shown.map(item => card(item, 'single-col'))}
      </section> : <div className="flex flex-col text-left" style={{ padding: vars.space['9'], gap: vars.cartFrequentPurchase.sectionGap }}>
        {props.buyNowProducts.length > 0 && <section className="flex flex-col" style={{ gap: vars.space['9'] }}>
          <h2 className="m-0 type-header-16 text-primary">现在就想买</h2>
          <div className="grid grid-cols-3 py-9" style={{ gap: vars.space['6'] }}>{props.buyNowProducts.map(item => card(item, 'three-col'))}</div>
        </section>}
        <section className="flex flex-col" style={{ gap: vars.space['9'] }}>
          <h2 className="m-0 type-header-16 text-primary">其他常买</h2>
          <div className="rounded-card bg-card">
            {(props.expanded ? props.products : props.products.slice(0, props.collapsedCount)).map((item, index) => <div key={item.id}>
              {index > 0 && <div className="border-t border-divider" style={{ marginLeft: vars.space['9'], marginRight: vars.space['9'] }} />}
              {card(item, 'single-col')}
            </div>)}
            {props.products.length > props.collapsedCount && <OptionalPressable onPress={expandChange && (() => expandChange({ expanded: !props.expanded }))}
              aria-expanded={props.expanded} className="relative hit-area-min-y flex w-full items-center justify-center bg-transparent p-0 type-standard-11 text-secondary text-left" style={{ gap: vars.space['3'], minHeight: vars.cartFrequentPurchase.expandHeight }}>
              {props.expanded ? '收起' : '展开更多'}<Icon name={props.expanded ? 'Up 2' : 'Down 2'} size={12} />
            </OptionalPressable>}
          </div>
        </section>
      </div>}
      {props.recommendations.length > 0 && <div style={{ padding: vars.space['9'] }}><CartRecommendations items={props.recommendations.map(item=>session&&session.quantityFor(item)>0?{...item,badge:{count:session.quantityFor(item)}}:item)} onCartPress={session?({index})=>session.add(props.recommendations[index]!):undefined} /></div>}
    </div>
}
export default cartFrequentPurchaseBlock
