import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { messageListDef } from './message-list.contract.js'

const CHANNEL_STYLE = {
  subscribe: { bg: vars.color.status.info, icon: 'Bookmark' as const },
  reminder: { bg: vars.gradient.promoYellow, icon: 'Bell' as const },
  farm: { bg: vars.color.status.info, icon: 'Home' as const },
  rider: { bg: vars.gradient.brand, icon: 'Message circle' as const },
  service: { bg: vars.color.status.info, icon: 'Headphones' as const },
  notice: { bg: vars.gradient.promoYellow, icon: 'Star' as const },
}

const dividerLine = `${vars.size['0-5']} solid ${vars.color.border.divider}`

export const messageListBlock = defineBlock({
  ...messageListDef,
  render: (props, ctx) => {
    const onItemPress = ctx.handler('itemPress')

    return (
      <div style={{ paddingLeft: vars.space['9'], paddingRight: vars.space['9'], paddingBottom: vars.space['16'] }}>
        <div
          className="bg-card flex flex-col overflow-hidden"
          style={{
            borderRadius: vars.radius.card,
            paddingLeft: vars.space['12'],
            paddingRight: vars.space['12'],
          }}
        >
          {props.items.map((item, idx) => {
            const cfg = CHANNEL_STYLE[item.channel]
            const unread = props.allRead ? 0 : item.unread
            const showDivider = idx + 1 < props.items.length
            return (
              <OptionalPressable
                key={item.id}
                onPress={onItemPress && (() => onItemPress({ id: item.id }))}
                className="flex w-full items-center text-left cursor-pointer"
                style={{
                  paddingTop: vars.space['12'],
                  paddingBottom: vars.space['12'],
                  gap: vars.space['12'],
                  borderBottom: showDivider ? dividerLine : undefined,
                }}
              >
                <div
                  className="flex shrink-0 items-center justify-center"
                  style={{
                    width: vars.size['44'],
                    height: vars.size['44'],
                    borderRadius: vars.radius['16'],
                    background: cfg.bg,
                  }}
                >
                  <Icon name={cfg.icon} size={24} className="icon-inverse" />
                </div>

                <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['6'] }}>
                  <div className="flex items-center justify-between" style={{ gap: vars.space['8'] }}>
                    <span className="type-header-14 text-primary truncate">{item.title}</span>
                    <span className="type-standard-11 text-tertiary shrink-0">{item.time}</span>
                  </div>
                  <div className="flex items-center justify-between" style={{ gap: vars.space['8'] }}>
                    <span className="type-standard-12 text-secondary truncate flex-1 min-w-0">{item.preview}</span>
                    {unread > 0 && (
                      <span
                        className="type-standard-10 text-inverse shrink-0 flex items-center justify-center"
                        style={{
                          minWidth: vars.size['18'],
                          height: vars.size['18'],
                          borderRadius: vars.radius.full,
                          backgroundColor: vars.color.status.error,
                          paddingLeft: vars.space['5'],
                          paddingRight: vars.space['5'],
                        }}
                      >
                        {unread > 99 ? '99+' : unread}
                      </span>
                    )}
                  </div>
                </div>
              </OptionalPressable>
            )
          })}
        </div>
      </div>
    )
  },
})

export default messageListBlock
