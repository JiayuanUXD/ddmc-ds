import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { cartHeaderDef } from './cart-header.contract.js'

export const cartHeaderBlock = defineBlock({
  ...cartHeaderDef,
  render: (props, ctx) => {
    const onSitePress = ctx.handler('sitePress')
    const onAddMorePress = ctx.handler('addMorePress')
    const needed = Math.max(0, Number((props.freeShippingThreshold - props.currentAmount).toFixed(1)))
    const isFree = needed <= 0

    return (
      <div
        className="flex flex-col bg-card"
        style={{
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
          paddingTop: vars.space['8'],
          paddingBottom: vars.space['8'],
          gap: vars.space['8'],
        }}
      >
        {/* 站点与时效信息 */}
        <div className="flex items-center justify-between">
          <OptionalPressable
            onPress={onSitePress && (() => onSitePress({ siteName: props.siteName }))}
            className="hit-area-min-y flex items-center text-left"
            style={{ position: 'relative', gap: vars.space['4'] }}
          >
            <Icon name="Location" size={16} />
            <span className="type-header-16 text-primary">{props.siteName}</span>
            <Icon name="Right" size={12} />
          </OptionalPressable>
          <div className="flex items-center" style={{ gap: vars.space['3'] }}>
            <span className="type-standard-12 text-brand">{props.deliveryNotice}</span>
          </div>
        </div>

        {/* 满减/免运费提示横条 */}
        <div
          className="flex items-center justify-between rounded-card"
          style={{
            backgroundColor: vars.color.bg.brandSubtle,
            paddingLeft: vars.space['9'],
            paddingRight: vars.space['9'],
            paddingTop: vars.space['6'],
            paddingBottom: vars.space['6'],
          }}
        >
          <div className="flex items-center" style={{ gap: vars.space['6'] }}>
            <span className="type-header-14 text-primary">{props.notice}</span>
            {props.extraTip && (
              <span className="type-standard-11 text-secondary">{props.extraTip}</span>
            )}
          </div>
          {!isFree && (
            <OptionalPressable
              onPress={onAddMorePress && (() => onAddMorePress({ neededAmount: needed }))}
              className="hit-area-min-y flex items-center cursor-pointer bg-transparent p-0 text-center"
              style={{ position: 'relative', gap: vars.space['2'] }}
            >
              <span className="type-header-14 text-brand">去凑单</span>
              <Icon name="Right" size={12} />
            </OptionalPressable>
          )}
        </div>
      </div>
    )
  },
})

export default cartHeaderBlock
