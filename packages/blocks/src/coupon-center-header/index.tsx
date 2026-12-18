import React, { useState } from 'react'
import type { z } from 'zod'
import type { BlockContext } from '../define.js'
import { CouponRedeemSheet } from './CouponRedeemSheet.js'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable } from '@ddmc-ds/ui'
import { HeaderIconButton } from '../header-parts.js'
import { defineBlock } from '../define.js'
import { couponCenterHeaderDef, couponCenterHeaderProps } from './coupon-center-header.contract.js'

function CouponCenterHeaderView({ props, ctx }: { props: z.infer<typeof couponCenterHeaderProps>; ctx: BlockContext<NonNullable<typeof couponCenterHeaderDef.events>> }) {
    const [redeemOpen, setRedeemOpen] = useState(props.defaultRedeemOpen ?? false)
    const redeemSubmit = ctx.handler('redeemSubmit')
    const onHistoryTabChange = ctx.handler('historyTabChange')
    const onBack = ctx.handler('back')
    const onRedeemPress = ctx.handler('redeemPress')
    const onTabChange = ctx.handler('tabChange')
    const onHelpPress = ctx.handler('helpPress')

    return (
      <div className="flex flex-col bg-page">
        <div className="bg-card flex flex-col" style={{ paddingTop: vars.size['44'] }}>
          <div
            className="relative flex items-center justify-between"
            style={{
              height: vars.size['44'],
              paddingLeft: vars.space['3'],
              paddingRight: vars.space['12'],
            }}
          >
            <HeaderIconButton label="返回" icon="Left 2" onPress={onBack && (() => onBack())} />

            <span className="pointer-events-none absolute inset-x-0 text-center type-header-16 text-primary">{props.title}</span>

            {props.mode !== 'history' && <OptionalPressable data-part="coupon-redeem-entry"
              onPress={() => { setRedeemOpen(true); onRedeemPress?.() }}
              className="hit-area-min-s relative flex shrink-0 items-center justify-center text-center type-standard-14 text-brand cursor-pointer"
            >
              {props.redeemText}
            </OptionalPressable>}
          </div>
        </div>

        {props.mode === 'history' ? <div role="tablist" aria-label="历史优惠券" className="flex justify-between bg-card" style={{ paddingLeft: vars.tabs.paddingXTwoCol, paddingRight: vars.tabs.paddingXTwoCol }}>
          {(['used', 'expired'] as const).map(tab => <OptionalPressable key={tab} role="tab" aria-selected={props.historyTab === tab} onPress={onHistoryTabChange && (() => onHistoryTabChange({ tab }))} className={'relative flex h-44 min-w-44 items-center justify-center type-standard-14 ' + (props.historyTab === tab ? 'text-brand' : 'text-primary')}>
            {tab === 'used' ? '已使用' : '已失效'}
            {props.historyTab === tab && <span aria-hidden className="absolute inset-x-0 bottom-0 h-1 bg-brand" />}
          </OptionalPressable>)}
        </div> : <div
          className="flex items-center justify-between"
          style={{
            paddingLeft: vars.space['12'],
            paddingRight: vars.space['12'],
            height: vars.size['44'],
          }}
        >
          <div className="flex items-center" style={{ gap: vars.space['18'] }}>
            <OptionalPressable
              onPress={props.activeTab !== 'unused' && onTabChange ? (() => onTabChange({ tab: 'unused' })) : undefined}
              className={`flex items-center justify-center text-center cursor-pointer ${
                props.activeTab === 'unused' ? 'type-header-14 text-primary' : 'type-standard-14 text-tertiary'
              }`}
              style={{ height: vars.size['44'] }}
            >
              {`未使用(${props.unusedCount})`}
            </OptionalPressable>

            <OptionalPressable
              onPress={props.activeTab !== 'history' && onTabChange ? (() => onTabChange({ tab: 'history' })) : undefined}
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
        </div>}
        {props.mode !== 'history' && <CouponRedeemSheet visible={redeemOpen} onClose={() => setRedeemOpen(false)} onSubmit={redeemSubmit}
          status={props.redemptionStatus} message={props.redemptionMessage} responseVersion={props.redemptionVersion} />}
      </div>
    )
}

export const couponCenterHeaderBlock = defineBlock({
  ...couponCenterHeaderDef,
  render: (props, ctx) => <CouponCenterHeaderView props={props} ctx={ctx} />,
})

export default couponCenterHeaderBlock
