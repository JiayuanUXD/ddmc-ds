import { AddToCartBar } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { bottomActionBarDef } from './bottom-action-bar.contract.js'

export const bottomActionBarBlock = defineBlock({
  ...bottomActionBarDef,
  render: (props, ctx) => {
    // final-fix D4：AddToCartBar 的四个回调都是可选的（onPress 走 Button，其余三个走
    // OptionalPressable），未绑定的事件直接透传 undefined 即可让对应控件渲染成不可交互元素，
    // 不需要在这里额外包一层判断（P1-R11）。接手 T4：AddToCartBar 的回调按 CONVENTIONS §2 改名
    // （onAdd→onPress、onCart→onCartPress、onFavorite→onFavoritePress、onAssistant→onAssistantPress）；
    // 本楼层的事件名 add/cart/favorite/assistant 是页面配置的公开接口，不改。
    const add = ctx.handler('add')
    const cart = ctx.handler('cart')
    const favorite = ctx.handler('favorite')
    const assistant = ctx.handler('assistant')
    return (
      <AddToCartBar
        badge={props.badge}
        outOfStock={props.outOfStock}
        favorited={props.favorited}
        onPress={add && (() => add())}
        onCartPress={cart && (() => cart())}
        onFavoritePress={favorite && (() => favorite())}
        onAssistantPress={assistant && (() => assistant())}
      />
    )
  },
})
