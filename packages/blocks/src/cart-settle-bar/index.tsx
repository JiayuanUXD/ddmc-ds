import { useCartSession } from '../cart-session.js'
import type { BlockContext } from '../define.js'
import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable, Pressable, SelectButtonOption, Icon, Tag } from '@ddmc-ds/ui'
import { CartFloatingActions, CartGiftBar, Price } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import type { z } from 'zod'
import { cartSettleBarDef, cartSettleBarProps } from './cart-settle-bar.contract.js'

type SettleBarProps = z.infer<typeof cartSettleBarProps>

/** 一元等于多少分：金额一律换成整数分再加减乘，避免浮点误差（如 8.9 × 3 = 26.700000000000003） */
const CENTS_PER_YUAN = 100
const CENT_DIGITS = 2

/** "8.9" / "8.90" / "12" → 整数分；写法不合法时按 0 分算（不让一个坏数据把整个合计变成 NaN） */
export function toCents(price: string): number {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(price.trim())
  if (!match) return 0
  return Number(match[1]) * CENTS_PER_YUAN + Number((match[2] ?? '').padEnd(CENT_DIGITS, '0'))
}

/** 整数分 → 两位小数的字符串（1770 → "17.70"） */
export function formatCents(cents: number): string {
  return `${Math.floor(cents / CENTS_PER_YUAN)}.${String(cents % CENTS_PER_YUAN).padStart(CENT_DIGITS, '0')}`
}

interface SettleSummary {
  totalPrice: string
  discountDesc: string | undefined
  selectedCount: number
  allChecked: boolean
  disabled: boolean
  allIds: string[]
}

/**
 * 接手 T7（评审 C4）：传了 items 时按 quantities/checkedIds 实时计算——合计 = Σ 已选售价 × 数量；已减 = Σ 已选且有划线价的
 * (划线价 − 售价) × 数量（为 0 时不显示）；件数 = Σ 已选数量；全选 = 至少一件且全部已选；没有已选件数时禁用。
 * 没传 items 时原样用 totalPrice/discountDesc/selectedCount/allChecked/disabled（旧示例不变）。
 */
function summarize(props: SettleBarProps): SettleSummary {
  const items = props.displayMode==='reference'?undefined:props.items
  if (!items) {
    return {
      totalPrice: props.totalPrice,
      discountDesc: props.discountDesc,
      selectedCount: props.selectedCount,
      allChecked: props.allChecked,
      disabled: props.disabled || props.selectedCount === 0,
      allIds: [],
    }
  }
  const checked = new Set(props.checkedIds ?? [])
  let total = 0
  let discount = 0
  let count = 0
  for (const item of items) {
    if (!checked.has(item.id)) continue
    const quantity = props.quantities?.[item.id] ?? 1
    const price = toCents(item.price)
    total += price * quantity
    if (item.originPrice !== undefined) discount += Math.max(toCents(item.originPrice) - price, 0) * quantity
    count += quantity
  }
  return {
    totalPrice: formatCents(total),
    discountDesc: discount > 0 ? `已减¥${formatCents(discount)}` : undefined,
    selectedCount: count,
    allChecked: items.length > 0 && items.every((item) => checked.has(item.id)),
    disabled: props.disabled || count === 0,
    allIds: items.map((item) => item.id),
  }
}

export const cartSettleBarBlock = defineBlock({
  ...cartSettleBarDef,
  render:(props,ctx)=><CartSettleContent props={props} ctx={ctx}/>,
})
function CartSettleContent({props:input,ctx}:{props:SettleBarProps;ctx:BlockContext<NonNullable<typeof cartSettleBarDef.events>>}) {
 const session=useCartSession()
 const props:SettleBarProps=session?{...input,displayMode:'computed',items:Object.values(session.lines).filter(line=>!line.gift&&line.available!==false&&line.eligible!==false&&(session.quantities[line.id]??line.quantity)>0),quantities:session.quantities,checkedIds:session.checkedIds,disabled:false,feeSummary:undefined,assistant:undefined}:input

    const onCheckAll = session ? ({checked}:{checked:boolean})=>session.checkAll(checked) : ctx.handler('checkAll')
    const onSettle = ctx.handler('settle')
    const summary = summarize(props)
    const isSettleDisabled = summary.disabled

    return (
      <div className="relative w-full flex flex-col bg-card">
      {props.floatingActions&&<div className="absolute bottom-full z-sticky" style={{right:vars.space['9'],marginBottom:vars.space['9']}}><CartFloatingActions onFeedbackPress={ctx.handler('feedbackPress')} onFeedbackClose={ctx.handler('feedbackClose')}/></div>}
      {props.giftBar&&<CartGiftBar {...props.giftBar} onClose={ctx.handler('giftBarClose')} onSelect={ctx.handler('giftOptionSelect')}/>}
      {props.assistant&&<div data-part="cart-settle-assistant" className="flex items-center justify-between type-standard-12" style={{padding:vars.space['9'],gap:vars.space['9'],background:vars.tag.bgRedSubtle}}><div className="flex min-w-0 items-center"><span className={`shrink-0 ${props.assistant.kind==='unselected'?'type-standard-11 text-primary':'type-header-12 text-price'}`}>{props.assistant.kind==='unselected'?'可用优惠券：':'凑单助手'}</span><span aria-hidden style={{color:vars.color.status.errorBorder}}>｜</span><span className="text-primary">{props.assistant.lead}<span className="text-price">{props.assistant.quantity}</span>{props.assistant.tail}<span className="text-price">{props.assistant.benefit}</span>{props.assistant.badge&&<Tag size="14" variant="solid" color={props.assistant.kind==='newcomer'?'red':'green'}>{props.assistant.badge}</Tag>}</span></div><OptionalPressable onPress={ctx.handler('assistantPress')} className="relative hit-area-min-s shrink-0 inline-flex items-center bg-transparent p-0 text-price text-left" style={{gap:vars.space['3']}}>{props.assistant.kind==='unselected'?'查看':'去凑单'}<Icon name="Right 2" size={12}/></OptionalPressable></div>}
      <div
        className="w-full bg-card border-t border-subtle flex items-center justify-between"
        style={{
          // 阶段 4–5 修复波 Track 5.3（评审 I4）：固定 44px 高度装不下"合计+已减"两行文字，
          // 小屏上「已减¥18.10」会被截断。改成最小高度 + 纵向内边距，内容多时自然撑高。
          minHeight: `calc(${vars.size['42']} + ${vars.space['12']})`,
          // 内边距 6/9/6/18
          paddingTop: vars.space['6'],
          paddingBottom: vars.space['6'],
          paddingLeft: vars.space['18'],
          paddingRight: vars.space['9'],
        }}
      >
        {/* 全选 */}
        <div className="flex items-center" style={{ gap: vars.space['6'] }}>
          <SelectButtonOption
            selectionMode="multiple"
            state={summary.allChecked ? 'selected' : 'unselected'}
            // 传了 items 却一件都没有（购物车空态）时没有可选的商品：不给 onPress，渲染成不可交互的复选框（aria-disabled），
            // 不做「点了没反应」的按钮（接手 T16 逐页点击发现，P1-R11）
            onPress={
              onCheckAll && !(props.items && props.items.length === 0)
                ? () => onCheckAll({ checked: !summary.allChecked, checkedIds: summary.allChecked ? [] : summary.allIds })
                : undefined
            }
            aria-label="全选购物车所有商品"
          />
          {/* 「全选」12/14 DARK #1A1A1A（Figma AJikPirZmrpaP59L6Gqhnn 21895:86322） */}
          <span className="type-standard-12 text-primary">全选</span>
        </div>

        {/* 合计与结算按钮：间距 6（Figma AJikPirZmrpaP59L6Gqhnn 21895:86322） */}
        <div className="flex items-center" style={{ gap: vars.space['6'] }}>
          <div className="flex flex-col items-end">
            <div className="flex items-baseline" style={{ gap: vars.space['3'] }}>
              <span className="type-standard-12 text-primary">合计:</span>
              <Price value={summary.totalPrice} size={session||props.displayMode==='reference'?'settle':undefined}/>
              {props.displayMode==='reference'&&summary.discountDesc&&<span className="type-standard-11 text-price">{summary.discountDesc}</span>}
            </div>
            {props.displayMode!=='reference'&&summary.discountDesc && (
              <span className="type-standard-11 text-price">{summary.discountDesc}</span>
            )}
            {props.feeSummary&&<span data-part="fee-summary" className="type-standard-11 text-primary text-right">{props.feeSummary}</span>}
            {!props.feeSummary&&props.deliveryFee&&<div data-part="delivery-fee" className="flex items-center type-standard-11" style={{gap:vars.space['1']}}><span className="text-primary">配送费 ¥{props.deliveryFee.value}</span>{props.deliveryFee.originalValue&&<s className="text-tertiary">￥{props.deliveryFee.originalValue}</s>}</div>}
          </div>

          {/* 结算按钮（Figma AJikPirZmrpaP59L6Gqhnn 21895:86322）：宽 105、红色渐变 #ff5758→#ef3d3e 向右（gradient.promo-red）、全圆角、
              上下 12 左右 14、文字 16/18 白，高 42。ui Button 已有 gradient 参数（checkout-pay-bar 的「立即支付」就是 Button xlarge + gradient.promo-red），
              但这里宽 105、左右内边距 14（Button xlarge 是 24）、字是 type-standard-16（Button 是 type-header-16），换过去会变像素，
              设计负责人 2026-12-04 确认保持现状，所以仍在楼层里用 Pressable 画。没有已选商品时是原生 disabled 按钮并置灰（与原来 ui Button 的 disabled 一致）；没接 settle 时渲染成不可交互的 span（G8） */}
          {(() => {
            const label = `去结算(${summary.selectedCount})`
            const className = `relative hit-area-min-y flex shrink-0 items-center justify-center rounded-full whitespace-nowrap text-center${isSettleDisabled ? ' cursor-not-allowed opacity-disabled' : ' cursor-pointer'}`
            const style = {
              width: vars.cartSettleBar.buttonWidth,
              paddingTop: vars.space['12'],
              paddingBottom: vars.space['12'],
              paddingLeft: vars.space['14'],
              paddingRight: vars.space['14'],
              backgroundImage: vars.gradient.promoRed,
            }
            const text = <span className="type-standard-16 text-inverse">{label}</span>
            if (isSettleDisabled) {
              return (
                <Pressable disabled className={className} style={style}>
                  {text}
                </Pressable>
              )
            }
            return (
              <OptionalPressable
                onPress={onSettle && (() => onSettle({ count: summary.selectedCount, total: summary.totalPrice }))}
                className={className}
                style={style}
              >
                {text}
              </OptionalPressable>
            )
          })()}
        </div>
      </div>
      </div>
    )
}

export default cartSettleBarBlock
