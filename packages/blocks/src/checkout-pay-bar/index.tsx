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
          // 阶段 4–5 修复波 Track 5.3（评审 I4）：固定 44px 高度装不下"合计+已减"两行文字，
          // 小屏上「已减¥18.10」会被截断。改成最小高度 + 纵向内边距，内容多时自然撑高。
          minHeight: vars.size['44'],
          paddingTop: vars.space['6'],
          paddingBottom: vars.space['6'],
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
              className="hit-area-min-e flex items-center cursor-pointer bg-transparent p-0 text-left text-secondary"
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
