import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { couponCenterFooterDef } from './coupon-center-footer.contract.js'

export const couponCenterFooterBlock = defineBlock({
  ...couponCenterFooterDef,
  render: (props, ctx) => {
    const onActionPress = ctx.handler('actionPress')

    return (
      <div
        className="bg-card"
        style={{
          paddingLeft: vars.space['16'],
          paddingRight: vars.space['16'],
          paddingTop: vars.space['8'],
          paddingBottom: vars.space['8'],
        }}
      >
        <OptionalPressable
          onPress={onActionPress && (() => onActionPress())}
          className="w-full flex items-center justify-center text-center type-header-16 text-inverse cursor-pointer"
          style={{
            height: vars.size['44'],
            borderRadius: vars.radius.full,
            background: vars.couponCard.ctaBg,
          }}
        >
          {props.buttonText}
        </OptionalPressable>
      </div>
    )
  },
})

export default couponCenterFooterBlock
