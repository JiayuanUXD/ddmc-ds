import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { greenCardHeaderDef } from './green-card-header.contract.js'

export const greenCardHeaderBlock = defineBlock({
  ...greenCardHeaderDef,
  render: (props, ctx) => {
    const onBack = ctx.handler('back')
    const onCartPress = ctx.handler('cartPress')
    const onRenewPress = ctx.handler('renewPress')
    const onShortcutPress = ctx.handler('shortcutPress')

    return (
      <div
        className="flex flex-col"
        style={{
          paddingTop: vars.statusBar.height,
          paddingBottom: vars.space['14'],
          background: vars.gradient.memberGreenDeep,
          gap: vars.space['10'],
        }}
      >
        <div
          className="flex items-center justify-between"
          style={{
            height: vars.size['44'],
            paddingLeft: vars.space['3'],
            paddingRight: vars.space['3'],
          }}
        >
          <OptionalPressable
            aria-label="返回"
            onPress={onBack && (() => onBack())}
            className="flex shrink-0 items-center justify-center text-center cursor-pointer"
            style={{ width: vars.size['44'], height: vars.size['44'] }}
          >
            <Icon name="Left 2" size={24} className="icon-inverse" />
          </OptionalPressable>

          <span className="type-header-18" style={{ color: vars.color.member.gold }}>
            {props.title}
          </span>

          <OptionalPressable
            aria-label="购物车"
            onPress={onCartPress && (() => onCartPress())}
            className="flex shrink-0 items-center justify-center text-center cursor-pointer"
            style={{ width: vars.size['44'], height: vars.size['44'] }}
          >
            <Icon name="Cart2" size={24} className="icon-inverse" />
          </OptionalPressable>
        </div>

        {props.tickers.length > 0 && (
          <div
            className="flex overflow-x-auto"
            style={{
              paddingLeft: vars.space['12'],
              paddingRight: vars.space['12'],
              gap: vars.space['8'],
              scrollbarWidth: 'none',
            }}
          >
            {props.tickers.map((text, idx) => (
              <span
                key={idx}
                className="shrink-0 type-standard-11 text-inverse whitespace-nowrap"
                style={{
                  backgroundColor: vars.color.bg.mask,
                  borderRadius: vars.radius.full,
                  paddingLeft: vars.space['10'],
                  paddingRight: vars.space['10'],
                  paddingTop: vars.space['4'],
                  paddingBottom: vars.space['4'],
                }}
              >
                {text}
              </span>
            ))}
          </div>
        )}

        <div style={{ paddingLeft: vars.space['12'], paddingRight: vars.space['12'] }}>
          <div
            className="flex flex-col"
            style={{
              background: vars.gradient.memberGreen,
              borderRadius: vars.radius.card,
              padding: vars.space['14'],
              gap: vars.space['12'],
              boxShadow: `inset 0 0 0 ${vars.size['1']} ${vars.color.member.gold}`,
            }}
          >
            <div className="flex items-start justify-between" style={{ gap: vars.space['8'] }}>
              <div className="flex flex-col min-w-0 flex-1" style={{ gap: vars.space['4'] }}>
                <div className="flex items-center" style={{ gap: vars.space['6'] }}>
                  <span className="type-header-18 text-inverse truncate">{props.userName}</span>
                  <span className="inline-flex shrink-0" style={{ color: vars.color.member.gold }}>
                    <Icon name="Vip" size={16} />
                  </span>
                </div>
                <span className="type-standard-12 text-inverse" style={{ opacity: vars.opacity.mask }}>
                  {props.expiryText}
                </span>
              </div>
              <span
                className="shrink-0 flex items-center justify-center type-header-14"
                style={{
                  width: vars.size['44'],
                  height: vars.size['44'],
                  borderRadius: vars.radius.full,
                  background: vars.gradient.memberGold,
                  color: vars.couponCard.memberUseText,
                }}
              >
                V9
              </span>
            </div>

            <div className="flex items-center justify-between" style={{ gap: vars.space['8'] }}>
              <OptionalPressable
                onPress={onRenewPress && (() => onRenewPress())}
                className="hit-area-min-y relative flex items-center justify-center text-center type-header-12 cursor-pointer"
                style={{
                  background: vars.gradient.memberGold,
                  color: vars.couponCard.memberUseText,
                  borderRadius: vars.radius.full,
                  height: vars.size['28'],
                  paddingLeft: vars.space['16'],
                  paddingRight: vars.space['16'],
                }}
              >
                {props.renewText}
              </OptionalPressable>

              <div className="flex items-baseline" style={{ gap: vars.space['4'] }}>
                <span className="type-standard-12 text-inverse">累计已省</span>
                <span className="type-price-16" style={{ color: vars.color.member.gold }}>
                  {`¥${props.savedAmount}`}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div
          className="grid grid-cols-5"
          style={{
            paddingLeft: vars.space['6'],
            paddingRight: vars.space['6'],
          }}
        >
          {props.shortcuts.map((item) => (
            <OptionalPressable
              key={item.id}
              onPress={onShortcutPress && (() => onShortcutPress({ id: item.id }))}
              className="relative flex flex-col items-center text-center cursor-pointer"
              style={{ minHeight: vars.size['44'], gap: vars.space['6'] }}
            >
              <div
                className="relative flex items-center justify-center"
                style={{
                  width: vars.size['36'],
                  height: vars.size['36'],
                  borderRadius: vars.radius.full,
                  background: vars.gradient.memberGold,
                  color: vars.couponCard.memberUseText,
                }}
              >
                <Icon name={item.icon} size={16} />
                {item.badge && (
                  <span
                    className="absolute whitespace-nowrap type-standard-9 text-inverse"
                    style={{
                      top: vars.space['1'],
                      left: vars.space['16'],
                      backgroundColor: vars.color.status.error,
                      borderRadius: vars.radius.full,
                      paddingLeft: vars.space['4'],
                      paddingRight: vars.space['4'],
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="type-standard-11 text-inverse truncate">{item.label}</span>
            </OptionalPressable>
          ))}
        </div>
      </div>
    )
  },
})

export default greenCardHeaderBlock
