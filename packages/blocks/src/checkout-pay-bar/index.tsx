import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { checkoutPayBarDef } from './checkout-pay-bar.contract.js'

// 接手 T12：Figma AJikPirZmrpaP59L6Gqhnn 提单页帧 25720:188895 的「支付栏」Frame 71 25720:189034（390×54）：
// 白底、pad 6/15/6/9、两端对齐。左（25720:189035，gap 3）：「待支付」14/16/400 #1A1A1A + 「¥」12/14/700 + 「88」20/20/700 #FF3133
// （25720:189038 的分段；容器基础样式 12/16.8/600 只是容器值）；「已优惠￥10.01」11/14/400 #FF3133（25720:189039 分段色，基础色 #666666 不显示）。
// 右：「立即支付」按钮（实例 25720:189040，组件 21814:31690 XLarge Primary，实例把填充覆盖成红渐变）：112×42、原 r=20，2026-10-19 统一为全圆角（radius.full）、
// pad 12/24、渐变 #FF5758→#EF3D3E（gradient.promo-red，水平）、文字 16/18/500 白。ui Button 的 primary 固定是 gradient.brand、
// 圆角是全圆角，所以这里用 OptionalPressable 按帧实例画，尺寸照 ui Button xlarge（h-42 px-24 py-12、type-header-16）。
// 实例属性写的是「颜色=绿色」，填充却是红渐变（inventory §7 第 9 条），以填充为准。Home Indicator 由二级页骨架负责。

export const checkoutPayBarBlock = defineBlock({
  ...checkoutPayBarDef,
  render: (props, ctx) => {
    const onPayPress = ctx.handler('payPress')

    return (
      <div
        className="flex w-full items-center justify-between bg-card"
        style={{
          paddingTop: vars.space['6'],
          paddingBottom: vars.space['6'],
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['15'],
          gap: vars.space['9'],
        }}
      >
        <div className="flex flex-col" style={{ gap: vars.space['3'] }}>
          <span className="flex items-baseline whitespace-nowrap">
            <span className="type-standard-14 text-primary">{props.label}</span>
            <span className="type-price-12 text-price">{props.currency}</span>
            <span className="type-price-20 text-price">{props.amount}</span>
          </span>
          {props.discountText && <span className="type-standard-11 text-price whitespace-nowrap">{props.discountText}</span>}
        </div>

        <OptionalPressable
          onPress={onPayPress && (() => onPayPress({ amount: props.amount }))}
          className="hit-area-min relative inline-flex h-42 shrink-0 items-center justify-center px-24 py-12 whitespace-nowrap cursor-pointer text-center"
          style={{ borderRadius: vars.radius.full, backgroundImage: vars.gradient.promoRed }}
        >
          <span className="type-header-16 text-inverse">{props.payButtonText}</span>
        </OptionalPressable>
      </div>
    )
  },
})

export default checkoutPayBarBlock
