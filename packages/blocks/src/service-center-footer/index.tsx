import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { serviceCenterFooterDef } from './service-center-footer.contract.js'

export const serviceCenterFooterBlock = defineBlock({
  ...serviceCenterFooterDef,
  render: (props, ctx) => {
    const onHotlinePress = ctx.handler('hotlinePress')
    const onChatPress = ctx.handler('chatPress')
    const isMember = props.theme === 'member'

    return (
      <div
        className="bg-card flex items-center"
        style={{
          paddingLeft: vars.space['12'],
          paddingRight: vars.space['12'],
          paddingTop: vars.space['8'],
          paddingBottom: vars.space['8'],
          gap: vars.space['12'],
        }}
      >
        <OptionalPressable
          onPress={onHotlinePress && (() => onHotlinePress())}
          className="flex shrink-0 flex-col items-center justify-center text-center cursor-pointer"
          style={{
            width: vars.size['44'],
            height: vars.size['44'],
            gap: vars.space['2'],
          }}
        >
          <Icon name="Call" size={24} className="icon-primary" />
          <span className="type-standard-10 text-primary">{props.hotlineText}</span>
        </OptionalPressable>

        <div className="relative flex-1 min-w-0">
          <OptionalPressable
            onPress={onChatPress && (() => onChatPress())}
            className="w-full flex items-center justify-center text-center cursor-pointer"
            style={{
              height: vars.size['44'],
              borderRadius: vars.radius.full,
              background: isMember ? vars.gradient.memberGold : vars.gradient.brand,
              color: isMember ? vars.couponCard.memberAccent : vars.color.text.inverse,
              gap: vars.space['6'],
            }}
          >
            <Icon name="Message square" size={16} className={isMember ? '' : 'icon-inverse'} />
            <span className="type-header-16">{props.chatText}</span>
          </OptionalPressable>

          {props.unreadText && (
            <span
              className="pointer-events-none absolute top-0 bg-card text-brand type-standard-10"
              style={{
                right: vars.space['12'],
                border: `${vars.size['1']} solid ${vars.color.brand.default}`,
                borderRadius: vars.radius.full,
                paddingLeft: vars.space['6'],
                paddingRight: vars.space['6'],
                paddingTop: vars.space['1'],
                paddingBottom: vars.space['1'],
              }}
            >
              {props.unreadText}
            </span>
          )}
        </div>
      </div>
    )
  },
})

export default serviceCenterFooterBlock
