import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { orderAppendCardDef } from './order-append-card.contract.js'

export const orderAppendCardBlock = defineBlock({
  ...orderAppendCardDef,
  render: (props, ctx) => {
    const onAppendPress = ctx.handler('appendPress')

    return (
      <div style={{ paddingLeft: vars.space['9'], paddingRight: vars.space['9'] }}>
        <div
          className="bg-card flex items-center justify-between"
          style={{
            borderRadius: vars.radius.card,
            padding: vars.space['14'],
            gap: vars.space['12'],
          }}
        >
          <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['4'] }}>
            <span className="type-header-16 text-primary truncate">{props.title}</span>
            <span className="type-standard-12 text-tertiary truncate">{props.subtitle}</span>
          </div>
          <OptionalPressable
            onPress={onAppendPress && (() => onAppendPress())}
            className="hit-area-min-y relative flex shrink-0 items-center justify-center bg-brand type-header-14 text-inverse cursor-pointer"
            style={{
              height: vars.size['36'],
              borderRadius: vars.radius.full,
              paddingLeft: vars.space['16'],
              paddingRight: vars.space['16'],
            }}
          >
            {props.buttonText}
          </OptionalPressable>
        </div>
      </div>
    )
  },
})

export default orderAppendCardBlock
