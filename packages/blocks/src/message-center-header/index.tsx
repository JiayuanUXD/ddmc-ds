import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Badge, Button, Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { messageCenterHeaderDef } from './message-center-header.contract.js'

const CATEGORY_STYLE = {
  order: { bg: vars.gradient.brand, icon: 'Document' as const },
  account: { bg: vars.gradient.promoYellow, icon: 'Wallet' as const },
  activity: { bg: vars.gradient.promoRed, icon: 'Gift' as const },
}

export const messageCenterHeaderBlock = defineBlock({
  ...messageCenterHeaderDef,
  render: (props, ctx) => {
    const onBack = ctx.handler('back')
    const onMarkAllRead = ctx.handler('markAllRead')
    const onCloseNotice = ctx.handler('closeNotice')
    const onEnableNotice = ctx.handler('enableNotice')
    const onCategoryPress = ctx.handler('categoryPress')

    return (
      <div
        className="flex flex-col bg-page"
        style={{
          paddingBottom: vars.space['9'],
          gap: vars.space['9'],
        }}
      >
        <div className="bg-brand-subtle flex flex-col" style={{ paddingTop: vars.statusBar.height }}>
          <div
            className="flex items-center justify-between"
            style={{
              height: vars.size['44'],
              paddingLeft: vars.space['9'],
              paddingRight: vars.space['12'],
            }}
          >
            <OptionalPressable
              aria-label="返回"
              onPress={onBack && (() => onBack())}
              className="hit-area-min-e relative flex shrink-0 items-center justify-center text-center cursor-pointer"
            >
              <Icon name="Left 2" size={24} className="icon-primary" />
            </OptionalPressable>

            <span className="type-header-16 text-primary">{props.title}</span>

            <OptionalPressable
              onPress={onMarkAllRead && (() => onMarkAllRead())}
              className="hit-area-min-s relative flex shrink-0 items-center justify-center text-center type-standard-14 text-secondary cursor-pointer"
            >
              {props.markAllText}
            </OptionalPressable>
          </div>
        </div>

        {props.noticeVisible && (
          <div style={{ paddingLeft: vars.space['9'], paddingRight: vars.space['9'] }}>
            <div
              className="bg-card flex items-center"
              style={{
                borderRadius: vars.radius.card,
                paddingLeft: vars.space['12'],
                paddingRight: vars.space['12'],
                paddingTop: vars.space['9'],
                paddingBottom: vars.space['9'],
                gap: vars.space['8'],
              }}
            >
              <OptionalPressable
                aria-label="关闭通知提示"
                onPress={onCloseNotice && (() => onCloseNotice())}
                className="hit-area-min-e relative flex shrink-0 items-center justify-center text-center cursor-pointer"
              >
                <Icon name="Close" size={16} className="text-brand" />
              </OptionalPressable>

              <span className="type-standard-12 text-primary flex-1 min-w-0 truncate">{props.noticeText}</span>

              <Button
                variant="primary"
                size="medium"
                onPress={onEnableNotice && (() => onEnableNotice())}
              >
                {props.noticeActionText}
              </Button>
            </div>
          </div>
        )}

        {props.categories.length > 0 && (
          <div style={{ paddingLeft: vars.space['9'], paddingRight: vars.space['9'] }}>
            <div
              className="bg-card flex flex-col"
              style={{
                borderRadius: vars.radius.card,
                padding: vars.space['12'],
                gap: vars.space['12'],
              }}
            >
              <div className="flex items-start justify-around" style={{ gap: vars.space['12'] }}>
                {props.categories.map((cat) => {
                  const cfg = CATEGORY_STYLE[cat.icon]
                  const count = props.allRead ? 0 : cat.unread
                  return (
                    <OptionalPressable
                      key={cat.id}
                      onPress={onCategoryPress && (() => onCategoryPress({ id: cat.id }))}
                      className="flex flex-1 flex-col items-center text-center cursor-pointer"
                      style={{ gap: vars.space['8'] }}
                    >
                      <div
                        className="relative flex items-center justify-center"
                        style={{
                          width: vars.size['44'],
                          height: vars.size['44'],
                          borderRadius: vars.radius['16'],
                          background: cfg.bg,
                        }}
                      >
                        <Icon name={cfg.icon} size={24} className="icon-inverse" />
                        {count > 0 && <Badge count={count} size="small" />}
                      </div>
                      <span className="type-header-14 text-primary">{cat.label}</span>
                    </OptionalPressable>
                  )
                })}
              </div>

              {props.tickerText && (
                <div
                  className="bg-page type-standard-12 text-secondary truncate"
                  style={{
                    borderRadius: vars.radius['8'],
                    paddingLeft: vars.space['10'],
                    paddingRight: vars.space['10'],
                    paddingTop: vars.space['8'],
                    paddingBottom: vars.space['8'],
                  }}
                >
                  {props.tickerText}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    )
  },
})

export default messageCenterHeaderBlock
