import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Button, HomeIndicator } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { couponCenterFooterDef } from './coupon-center-footer.contract.js'

export const couponCenterFooterBlock = defineBlock({
  ...couponCenterFooterDef,
  render: (props, ctx) => {
    const onActionPress = ctx.handler('actionPress')

    if (props.scene === 'checkout') return <div className="bg-card">
      <div className="px-15 py-8"><Button fullWidth size="xlarge" onPress={onActionPress && (() => onActionPress())}><span className="type-header-18">{props.buttonText}</span></Button></div>
      <HomeIndicator />
    </div>
    return (
      <div
        className={props.sticky ? 'sticky bottom-0 z-sticky bg-card' : 'bg-card'}
        style={{
          paddingLeft: vars.space['16'],
          paddingRight: vars.space['16'],
          paddingTop: vars.space['8'],
          paddingBottom: vars.space['8'],
        }}
      >
        {props.summary && <p role="status" className="mb-9 type-paragraph-12 text-secondary">{props.summary}</p>}
        <Button fullWidth size={props.brand ? 'xxlarge' : 'xlarge'} variant={props.brand ? 'solid' : 'primary'} gradient={props.brand ? undefined : 'coupon-card.cta-bg'} onPress={onActionPress && (() => onActionPress())}>{props.buttonText}</Button>
      </div>
    )
  },
})

export default couponCenterFooterBlock
