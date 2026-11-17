import { CartSessionProduct as CartProductCard, CartSessionGift as CartGiftCard, useCartSession } from '../cart-session.js'
import type { z } from 'zod'
import type { BlockContext } from '../define.js'
import type { cartItemGroupProps } from './cart-item-group.contract.js'
import {CartActivityHeader} from './activity.js'
import {CART_ACTIVITY_LABELS} from './activity-schema.js'
import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable, Stepper, SelectButtonOption, Icon, Tag, EmptyState } from '@ddmc-ds/ui'
import { CartRecommendations, Price } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { cartItemGroupDef } from './cart-item-group.contract.js'

export const cartItemGroupBlock = defineBlock({
  ...cartItemGroupDef,
  render: (props,ctx) => <CartGroupContent props={props} ctx={ctx}/>,
})
function CartGroupContent({props:input,ctx}:{props:z.infer<typeof cartItemGroupProps>;ctx:BlockContext<NonNullable<typeof cartItemGroupDef.events>>}){
 const session=useCartSession()
 const props:z.infer<typeof cartItemGroupProps>=input.sessionAdded && session ? {...input,items:session.addedIds.map(id=>session.lines[id]!).filter(Boolean)} : input
 if(input.sessionAdded && (!session || props.items.length===0))return null

    const onItemCheck = ctx.handler('itemCheck')
    const onItemQuantityChange = ctx.handler('itemQuantityChange')
    const onItemPress = ctx.handler('itemPress')
    const onClearExpired = ctx.handler('clearExpired')

    // 接手 T7（评审 C4）：数量与勾选以 quantities / checkedIds 为准（页面变量受控），不传时退回 items[] 里的值（旧示例不变）
    const quantityOf = (item: (typeof props.items)[number]) => props.quantities?.[item.id] ?? item.quantity
    const isChecked = (item: (typeof props.items)[number]) => (props.checkedIds ? props.checkedIds.includes(item.id) : item.checked)
    const currentQuantities = (): Record<string, number> => Object.fromEntries(props.items.map((item) => [item.id, quantityOf(item)]))
    const changeQuantity =
      onItemQuantityChange &&
      ((id: string, quantity: number) => {
        const quantities = { ...currentQuantities(), [id]: quantity }
        const totalQuantity = Object.values(quantities).reduce((sum, n) => sum + n, 0)
        onItemQuantityChange({ id, quantity, quantities, totalQuantity })
      })
    const toggleCheck =
      onItemCheck &&
      ((id: string, checked: boolean) => {
        const checkedIds = props.items.filter((item) => (item.id === id ? checked : isChecked(item))).map((item) => item.id)
        onItemCheck({ id, checked, checkedIds })
      })
    const showExpired = props.expiredVisible && props.expiredItems && props.expiredItems.length > 0

    return (
      // isolate（接手 T4 修复轮 1，评审 M-3）：下面「清空失效商品」按钮用 z-sticky 抬层，根节点建层叠上下文把这个层级关在楼层里，
      // 不外溢到页面骨架（否则会盖过沉浸式头部同为 z-sticky、在 DOM 里更靠前的状态栏）——与 ProductCard 根节点的 isolate 同一做法
      <div
        className="isolate flex flex-col"
        style={{
          gap: vars.space['9'],
          paddingTop: props.emptyState && props.items.length === 0 ? vars.space['9'] : 0,
          paddingBottom:vars.space['9'],
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
        }}
      >
        {props.emptyState&&props.items.length===0&&(!session||Object.values(session.quantities).every(n=>n===0))&&<EmptyState {...props.emptyState} onPress={ctx.handler('emptyActionPress')}/>}
        {props.recommendations&&props.recommendations.length>0&&<CartRecommendations items={props.recommendations.map(item=>session&&session.quantityFor(item)>0?{...item,badge:{count:session.quantityFor(item)}}:item)} onCartPress={session?({index})=>session.add(props.recommendations![index]!):undefined}/>}
        {/* 在售商品卡片组 */}
        {props.showItems !== false && <div
          className="bg-card rounded-card flex flex-col"
          style={{
            paddingLeft: props.inset==='flush'?0:vars.space['9'],
            paddingRight: props.inset==='flush'?0:vars.space['9'],
            paddingTop: props.activity||props.inset==='flush'?0:vars.space['10'],
            paddingBottom: props.activity||props.inset==='flush'?0:vars.space['10'],
          }}
        >
          {props.activity&&<CartActivityHeader tone={props.activity.tone} divider={props.activity.divider} label={props.activity.label??CART_ACTIVITY_LABELS[props.activity.kind]} description={props.activity.description} actionText={props.activity.actionText} onPress={ctx.handler('activityPress')&&(()=>ctx.handler('activityPress')!({kind:props.activity!.kind}))}/>}
          {props.activity&&props.giftPosition!=='after'&&props.gifts?.map(gift=><CartGiftCard key={gift.id} {...gift} id={gift.id} variant="activity" eligible={props.activity!.qualification==='qualified'&&gift.eligible!==false} onCheckChange={ctx.handler('giftCheck')&&(({checked})=>ctx.handler('giftCheck')!({id:gift.id,checked}))}/>)}
          {props.activity&&props.giftPosition==='after'&&props.items.length===0&&props.gifts?.map(gift=><CartGiftCard key={gift.id} {...gift} id={gift.id} variant="activity"/>)}
          {/* 分组头部 */}
          {!props.activity && props.showTitle !== false && <div
            className="flex items-center justify-between"
            style={{
              paddingBottom: vars.space['8'],
            }}
          >
            <span className="type-header-16 text-primary">{props.title}</span>
          </div>}

          {/* 商品项列表 */}
          <div className="flex flex-col">
            {props.items.map((item, index) => {
              const isLast = index === props.items.length - 1
              return (
                <div key={item.id} className={!isLast&&props.separators!==false ? 'border-b border-subtle' : undefined}>
                  <CartProductCard {...item} id={item.id} quantity={quantityOf(item)} checked={isChecked(item)}
                    onReplacementPress={ctx.handler('replacementPress')&&(()=>ctx.handler('replacementPress')!({id:item.id}))}
                    onReplacementClose={ctx.handler('replacementClose')&&(()=>ctx.handler('replacementClose')!({id:item.id}))}
                    onPress={onItemPress && (()=>onItemPress({id:item.id}))}
                    onCheckChange={toggleCheck && (()=>toggleCheck(item.id,!isChecked(item)))}
                    onQuantityChange={changeQuantity && (({value})=>changeQuantity(item.id,value))}/>
                  {item.rowGift&&<CartGiftCard id={`${item.id}:gift`} {...item.rowGift} variant="activity"/>}
                  {item.rowGifts?.map((gift,giftIndex)=><CartGiftCard id={`${item.id}:gift:${giftIndex}`} key={giftIndex} {...gift} variant="activity"/>)}
                </div>
              )
            })}
          </div>
          {props.activity&&props.giftPosition==='after'&&props.items.length>0&&props.gifts?.map(gift=><CartGiftCard key={gift.id} {...gift} id={gift.id} variant="activity" eligible={props.activity!.qualification==='qualified'&&gift.eligible!==false}/>)}
        </div>}

        {!props.activity && props.gifts && props.gifts.length>0 && <div className="bg-card rounded-card">{props.gifts.map(gift=><CartGiftCard key={gift.id} {...gift} id={gift.id} onCheckChange={ctx.handler('giftCheck') && (({checked})=>ctx.handler('giftCheck')!({id:gift.id,checked}))}/>)}</div>}
        {/* 失效商品折叠/清理区 */}
        {showExpired && props.expiredItems && (
          <div
            className="bg-card rounded-card flex flex-col"
            style={{
              paddingLeft: props.expiredDisplay==='recommendations'?0:vars.space['9'],
              paddingRight: props.expiredDisplay==='recommendations'?0:vars.space['9'],
              paddingTop: props.expiredDisplay==='recommendations'?vars.space['9']:vars.space['10'],
              paddingBottom: props.expiredDisplay==='recommendations'?0:vars.space['10'],
            }}
          >
            <div className="flex items-center justify-between" style={{ paddingBottom: props.expiredDisplay==='recommendations'?vars.space['9']:vars.space['8'],paddingLeft:props.expiredDisplay==='recommendations'?vars.space['9']:undefined,paddingRight:props.expiredDisplay==='recommendations'?vars.space['9']:undefined }}>
              {/* 失效区标题 14/16 DARK #1A1A1A（Figma AJikPirZmrpaP59L6Gqhnn 21895:86322） */}
              <span className="type-standard-14 text-primary">
                {props.expiredDisplay==='recommendations'?`失效商品${props.expiredCount??props.expiredItems.length}件`:`失效商品 (${props.expiredItems.length})`}
              </span>
              {/* 接手 T4（触控探针遍历全部变体后发现）：下面的失效商品行带 opacity-disabled，透明度会建立层叠上下文、画在本按钮
                  之上，热区往下扩的 15px 被第一行盖住（5 个探针有 2 个落在行上）。失效商品行不可交互，按 CONVENTIONS §8.3
                  热区探入纯展示元素不算重叠——用 z-sticky 把本按钮抬到它们上面，视觉不变。层级由根节点的 isolate 关在楼层里
                  （修复轮 1，评审 M-3），与 ProductCard 加购按钮的做法（z-sticky + 根节点 isolate）相同。 */}
              <OptionalPressable
                onPress={onClearExpired && (() => onClearExpired({ count: props.expiredCount??props.expiredItems!.length }))}
                className="hit-area-min-y z-sticky cursor-pointer bg-transparent p-0 type-standard-14 text-left"
                // 「清空失效商品」14/16 RED #FF3133（Figma AJikPirZmrpaP59L6Gqhnn 21895:86322）；红字表示破坏性操作，取 color.status.error
                style={{ position: 'relative', color: vars.color.status.error }}
              >
                清空失效商品
              </OptionalPressable>
            </div>
            <div className="flex flex-col">
              {props.expiredDisplay==='recommendations'?(props.expiredExpanded?props.expiredItems:props.expiredItems.slice(0,2)).map(item=><CartProductCard key={item.id} title={item.title} image={item.image} price={item.price} originPrice={item.originPrice} unit={item.unit} quantity={1} checked={false} available={false} unavailableText={item.reason} similarRecommendations={item.recommendationsVisible===false?undefined:item.recommendations}
                onCloseRecommendations={ctx.handler('expiredRecommendationsClose')&&(()=>ctx.handler('expiredRecommendationsClose')!({id:item.id}))}
                onSimilarPress={ctx.handler('expiredSimilarPress')&&(()=>ctx.handler('expiredSimilarPress')!({id:item.id}))}/>):props.expiredItems.map((item, idx) => {
                const isLast = idx === props.expiredItems!.length - 1
                return (
                  <div
                    key={item.id}
                    className={`flex items-center opacity-disabled ${!isLast ? 'border-b border-subtle' : ''}`}
                    style={{
                      paddingTop: vars.space['8'],
                      paddingBottom: vars.space['8'],
                      gap: vars.space['8'],
                    }}
                  >
                    <span
                      className="type-standard-11 text-disabled rounded-full shrink-0 flex items-center justify-center"
                      style={{
                        backgroundColor: vars.color.bg.page,
                        width: vars.size['18'],
                        height: vars.size['18'],
                      }}
                    >
                      !
                    </span>
                    <img
                      src={item.image}
                      alt={item.title}
                      className="shrink-0 object-cover block rounded-2"
                      style={{
                        width: vars.size['44'],
                        height: vars.size['44'],
                      }}
                    />
                    <div className="flex-1 min-w-0 flex items-center justify-between">
                      <span className="type-standard-12 text-secondary truncate">{item.title}</span>
                      <span className="type-standard-11 text-disabled shrink-0">{item.reason}</span>
                    </div>
                  </div>
                )
              })}
            </div>
            {props.hasMoreExpired&&<OptionalPressable onPress={ctx.handler('expiredExpand')&&(()=>ctx.handler('expiredExpand')!({expanded:!props.expiredExpanded}))} aria-expanded={props.expiredExpanded} className="relative hit-area-min-y w-full bg-transparent type-standard-12 text-secondary flex items-center justify-center text-left" style={{padding:vars.space['9'],gap:vars.space['6']}}>{props.expiredExpanded?'收起':'查看全部'}<Icon name={props.expiredExpanded?'Up 2':'Down 2'} size={12}/></OptionalPressable>}
          </div>
        )}
      </div>
    )
}

export default cartItemGroupBlock
