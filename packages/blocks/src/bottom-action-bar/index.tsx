import { AddToCartBar } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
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
