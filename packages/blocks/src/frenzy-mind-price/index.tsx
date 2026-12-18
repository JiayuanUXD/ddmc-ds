import { defineBlock } from '../define.js'
import { FrenzyFloor } from '../frenzy-floor.js'
import { frenzyMindPriceDef } from './frenzy-mind-price.contract.js'
export const frenzyMindPriceBlock = defineBlock({
 ...frenzyMindPriceDef,
 render: (props, ctx) => <FrenzyFloor {...props} kind="mind" onMorePress={ctx.handler('morePress')} onProductPress={ctx.handler('productPress')} onBuyPress={ctx.handler('buyPress')} />,
})
export default frenzyMindPriceBlock
