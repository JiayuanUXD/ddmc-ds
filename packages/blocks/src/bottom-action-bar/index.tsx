import { AddToCartBar } from '@ddmc-ds/biz'
import type { Demo } from '@ddmc-ds/ui'
import { defineBlock, demoBlockContext } from '../define.js'
import { bottomActionBarDef } from './bottom-action-bar.contract.js'

export const bottomActionBarBlock = defineBlock({
  ...bottomActionBarDef,
  render: (props, ctx) => (
    <AddToCartBar
      cartCount={props.cartCount}
      outOfStock={props.outOfStock}
      favorited={props.favorited}
      onAdd={() => ctx.emit('add')}
      onCart={() => ctx.emit('cart')}
      onFavorite={() => ctx.emit('favorite')}
      onAssistant={() => ctx.emit('assistant')}
    />
  ),
})

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（正常可售）',
    render: () => bottomActionBarBlock.render({ cartCount: 2 }, demoBlockContext('bottom-action-bar-demo')),
  },
  {
    name: 'out-of-stock',
    label: '缺货',
    render: () => bottomActionBarBlock.render({ cartCount: 0, outOfStock: true }, demoBlockContext('bottom-action-bar-out-of-stock')),
  },
]
