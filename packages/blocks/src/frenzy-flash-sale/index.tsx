import { defineBlock } from '../define.js'
import { FrenzyFloor } from '../frenzy-floor.js'
import { frenzyFlashSaleDef } from './frenzy-flash-sale.contract.js'
export const frenzyFlashSaleBlock = defineBlock({
 ...frenzyFlashSaleDef,
 render: (props, ctx) => <FrenzyFloor {...props} kind="flash" onProductPress={ctx.handler('productPress')} onBuyPress={ctx.handler('buyPress')} />,
})
export default frenzyFlashSaleBlock
