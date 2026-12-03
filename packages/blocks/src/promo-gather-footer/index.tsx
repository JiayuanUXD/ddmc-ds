import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Badge, Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { promoGatherFooterDef } from './promo-gather-footer.contract.js'

export const promoGatherFooterBlock = defineBlock({
  ...promoGatherFooterDef,
  render: (props, ctx) => {
    const onGoCart = ctx.handler('goCart')

    return (
      <div
        className="bg-card flex items-center justify-between"
        style={{
          paddingLeft: vars.space['12'],
          paddingRight: vars.space['12'],
          paddingTop: vars.space['8'],
          paddingBottom: vars.space['8'],
          gap: vars.space['12'],
          borderTop: `${vars.size['1']} solid ${vars.color.border.divider}`,
        }}
      >
        <div className="flex items-center" style={{ gap: vars.space['10'] }}>
          <span
            className="relative flex items-center justify-center"
            style={{
              width: vars.size['36'],
              height: vars.size['36'],
              borderRadius: vars.radius.full,
              backgroundColor: vars.color.bg.brandSubtle,
            }}
          >
            <Icon name="Cart2" size={24} className="text-brand" />
            {props.count > 0 && <Badge count={props.count} size="small" />}
          </span>

          <div className="flex items-baseline" style={{ gap: vars.space['4'] }}>
            <span className="type-standard-14 text-primary">凑单合计</span>
            <span className="type-price-20 text-price">{props.totalText}</span>
          </div>
        </div>

        <OptionalPressable
          onPress={onGoCart && (() => onGoCart())}
          className="flex shrink-0 items-center justify-center text-center type-header-16 text-inverse cursor-pointer"
          style={{
            height: vars.size['44'],
            paddingLeft: vars.space['24'],
            paddingRight: vars.space['24'],
            borderRadius: vars.radius.full,
            background: vars.gradient.brand,
          }}
        >
          {props.buttonText}
        </OptionalPressable>
      </div>
    )
  },
})

export default promoGatherFooterBlock
