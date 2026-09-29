import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Button, SelectButtonOption } from '@ddmc-ds/ui'
import { Price } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { cartSettleBarDef } from './cart-settle-bar.contract.js'

export const cartSettleBarBlock = defineBlock({
  ...cartSettleBarDef,
  render: (props, ctx) => {
    const onCheckAll = ctx.handler('checkAll')
    const onSettle = ctx.handler('settle')
    const isSettleDisabled = props.disabled || props.selectedCount === 0

    return (
      <div
        className="w-full bg-card border-t border-subtle flex items-center justify-between"
        style={{
          height: vars.size['44'],
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
        }}
      >
        {/* 全选 */}
        <div className="flex items-center" style={{ gap: vars.space['6'] }}>
          <SelectButtonOption
            state={props.allChecked ? 'selected' : 'unselected'}
            onPress={onCheckAll && (() => onCheckAll({ checked: !props.allChecked }))}
            aria-label="全选购物车所有商品"
          />
          <span className="type-standard-14 text-secondary">全选</span>
        </div>

        {/* 合计与结算按钮 */}
        <div className="flex items-center" style={{ gap: vars.space['12'] }}>
          <div className="flex flex-col items-end">
            <div className="flex items-baseline" style={{ gap: vars.space['3'] }}>
              <span className="type-standard-12 text-primary">合计:</span>
              <Price value={props.totalPrice} />
            </div>
            {props.discountDesc && (
              <span className="type-standard-11 text-price">{props.discountDesc}</span>
            )}
          </div>

          <Button
            variant="primary"
            size="large"
            disabled={isSettleDisabled}
            onPress={onSettle && (() => onSettle({ count: props.selectedCount, total: props.totalPrice }))}
          >
            {props.selectedCount > 0 ? `去结算(${props.selectedCount})` : '去结算'}
          </Button>
        </div>
      </div>
    )
  },
})

export default cartSettleBarBlock
