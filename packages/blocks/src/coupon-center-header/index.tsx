import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { couponCenterHeaderDef } from './coupon-center-header.contract.js'

export const couponCenterHeaderBlock = defineBlock({
  ...couponCenterHeaderDef,
  render: (props, ctx) => {
    const onBack = ctx.handler('back')
    const onRedeemPress = ctx.handler('redeemPress')
    const onTabChange = ctx.handler('tabChange')
    const onHelpPress = ctx.handler('helpPress')

    return (
      <div className="flex flex-col bg-page">
        <div className="bg-card flex flex-col" style={{ paddingTop: vars.statusBar.height }}>
          <div
            className="flex items-center justify-between"
            style={{
              height: vars.size['44'],
              paddingLeft: vars.space['3'],
              paddingRight: vars.space['12'],
            }}
          >
            <OptionalPressable
              aria-label="返回"
              onPress={onBack && (() => onBack())}
              className="flex shrink-0 items-center justify-center text-center cursor-pointer"
              style={{ width: vars.size['44'], height: vars.size['44'] }}
            >
              <Icon name="Left 2" size={24} className="icon-primary" />
            </OptionalPressable>

            <span className="type-header-16 text-primary">{props.title}</span>

            <OptionalPressable
              onPress={onRedeemPress && (() => onRedeemPress())}
              className="hit-area-min-s relative flex shrink-0 items-center justify-center text-center type-standard-14 text-brand cursor-pointer"
            >
              {props.redeemText}
            </OptionalPressable>
          </div>
        </div>

        <div
          className="flex items-center justify-between"
          style={{
            paddingLeft: vars.space['12'],
            paddingRight: vars.space['12'],
            height: vars.size['44'],
          }}
        >
          <div className="flex items-center" style={{ gap: vars.space['18'] }}>
            <OptionalPressable
              onPress={onTabChange && (() => onTabChange({ tab: 'unused' }))}
              className={`flex items-center justify-center text-center cursor-pointer ${
                props.activeTab === 'unused' ? 'type-header-14 text-primary' : 'type-standard-14 text-tertiary'
              }`}
              style={{ height: vars.size['44'] }}
            >
              {`未使用(${props.unusedCount})`}
            </OptionalPressable>

            <OptionalPressable
              onPress={onTabChange && (() => onTabChange({ tab: 'history' }))}
              className={`flex items-center justify-center text-center cursor-pointer ${
                props.activeTab === 'history' ? 'type-header-14 text-primary' : 'type-standard-14 text-tertiary'
              }`}
              style={{ height: vars.size['44'] }}
            >
              历史优惠券
            </OptionalPressable>
          </div>

          <OptionalPressable
            onPress={onHelpPress && (() => onHelpPress())}
            className="hit-area-min-s relative flex items-center justify-center text-center type-standard-12 text-tertiary cursor-pointer"
          >
            {props.helpText}
          </OptionalPressable>
        </div>
      </div>
    )
  },
})

export default couponCenterHeaderBlock
