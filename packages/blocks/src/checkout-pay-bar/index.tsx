import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Button, Icon, OptionalPressable } from '@ddmc-ds/ui'
import { Price } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { checkoutPayBarDef } from './checkout-pay-bar.contract.js'

export const checkoutPayBarBlock = defineBlock({
  ...checkoutPayBarDef,
  render: (props, ctx) => {
    const onPayPress = ctx.handler('payPress')
    const onDetailPress = ctx.handler('detailPress')

    return (
      <div
        className="w-full bg-card border-t border-subtle flex items-center justify-between"
        style={{
          height: vars.size['44'],
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
        }}
      >
        {/* 左侧金额与明细 */}
        <div className="flex flex-col">
          <div className="flex items-baseline" style={{ gap: vars.space['3'] }}>
            <span className="type-standard-12 text-primary">实付:</span>
            <Price value={props.totalPrice} />
          </div>
          <div className="flex items-center" style={{ gap: vars.space['3'] }}>
            {props.totalDiscount && (
              <span className="type-standard-11 text-price">{props.totalDiscount}</span>
            )}
            <OptionalPressable
              onPress={onDetailPress}
              className="hit-area-min-y flex items-center cursor-pointer bg-transparent p-0 text-secondary"
              style={{ position: 'relative' }}
            >
              <span className="type-standard-11 text-secondary">明细</span>
              <Icon name="Right" size={12} />
            </OptionalPressable>
          </div>
        </div>

        {/* 右侧支付按钮 */}
        <Button
          variant="primary"
          size="large"
          disabled={props.disabled}
          onPress={onPayPress ? () => onPayPress({ amount: props.totalPrice }) : undefined}
        >
          {props.payButtonText}
        </Button>
      </div>
    )
  },
})

export default checkoutPayBarBlock
