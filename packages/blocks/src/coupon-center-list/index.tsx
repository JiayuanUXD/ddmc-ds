import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { couponCenterListDef } from './coupon-center-list.contract.js'

export const couponCenterListBlock = defineBlock({
  ...couponCenterListDef,
  render: (props, ctx) => {
    const onUsePress = ctx.handler('usePress')
    const onExpandPress = ctx.handler('expandPress')

    const visibleItems = props.items.filter((item) => item.status === props.activeTab)

    return (
      <div
        className="flex flex-col bg-page"
        style={{
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
          paddingBottom: vars.space['16'],
          gap: vars.space['9'],
        }}
      >
        {visibleItems.map((item) => {
          const isHistory = item.status === 'history' || item.actionMode === 'used' || item.actionMode === 'expired'
          const accentColor = isHistory ? vars.color.text.tertiary : vars.couponCard.memberAccent
          return (
            <div
              key={item.id}
              className="relative bg-card flex overflow-hidden"
              style={{
                borderRadius: vars.radius.card,
                border: `${vars.size['1']} solid ${isHistory ? vars.color.border.subtle : vars.couponCard.memberBorder}`,
              }}
            >
              <div
                className="relative flex flex-col items-center justify-center shrink-0 text-center"
                style={{
                  width: vars.couponCard.amountWidth,
                  background: isHistory ? vars.color.bg.page : vars.couponCard.memberBg,
                  paddingLeft: vars.space['6'],
                  paddingRight: vars.space['6'],
                  paddingTop: vars.space['12'],
                  paddingBottom: vars.space['12'],
                  gap: vars.space['4'],
                  borderRight: `${vars.size['1']} dashed ${isHistory ? vars.color.border.divider : vars.couponCard.memberDivider}`,
                }}
              >
                {item.expanded && (
                  <span
                    className="absolute type-standard-9"
                    style={{
                      top: vars.space['4'],
                      right: vars.space['4'],
                      color: vars.couponCard.memberAccent,
                      border: `${vars.size['1']} solid ${vars.couponCard.memberDivider}`,
                      borderRadius: vars.radius.full,
                      paddingLeft: vars.space['4'],
                      paddingRight: vars.space['4'],
                      paddingTop: vars.space['1'],
                      paddingBottom: vars.space['1'],
                    }}
                  >
                    已膨胀
                  </span>
                )}

                {item.faceType === 'amount' && (
                  <div className="flex items-baseline" style={{ color: accentColor }}>
                    <span className="type-price-14">¥</span>
                    <span className="type-price-28">{item.faceValue}</span>
                  </div>
                )}

                {item.faceType === 'discount' && (
                  <div className="flex items-baseline" style={{ color: accentColor }}>
                    <span className="type-price-28">{item.faceValue}</span>
                    {item.faceUnit && <span className="type-header-12">{item.faceUnit}</span>}
                  </div>
                )}

                {item.faceType === 'brand' && (
                  <span className="type-header-16 text-brand">{item.faceValue}</span>
                )}

                {item.faceType === 'text' && (
                  <span className="type-header-18" style={{ color: accentColor }}>
                    {item.faceValue}
                  </span>
                )}

                {item.threshold && (
                  <span className="type-standard-11" style={{ color: accentColor }}>
                    {item.threshold}
                  </span>
                )}
              </div>

              <div className="relative flex flex-1 min-w-0 flex-col justify-between">
                {item.cornerTag && (
                  <span
                    className="absolute top-0 right-0 type-standard-10"
                    style={{
                      backgroundColor: vars.color.status.warningSubtle,
                      color: vars.couponCard.memberAccent,
                      paddingLeft: vars.space['8'],
                      paddingRight: vars.space['8'],
                      paddingTop: vars.space['2'],
                      paddingBottom: vars.space['2'],
                      borderBottomLeftRadius: vars.radius['8'],
                    }}
                  >
                    {item.cornerTag}
                  </span>
                )}

                <div
                  className="flex items-center justify-between"
                  style={{
                    paddingLeft: vars.space['12'],
                    paddingRight: vars.space['10'],
                    paddingTop: vars.space['12'],
                    paddingBottom: vars.space['8'],
                    gap: vars.space['8'],
                  }}
                >
                  <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['4'] }}>
                    <div className="flex items-center" style={{ gap: vars.space['4'] }}>
                      {item.memberBadge && (
                        <span
                          className="inline-flex shrink-0"
                          style={{ color: isHistory ? vars.color.text.tertiary : vars.color.member.gold }}
                        >
                          <Icon name="Vip" size={16} />
                        </span>
                      )}
                      <span
                        className={`type-header-14 truncate ${isHistory ? 'text-tertiary' : 'text-primary'}`}
                      >
                        {item.title}
                      </span>
                    </div>

                    <span
                      className={`type-standard-11 ${
                        item.urgent && !isHistory ? 'text-price' : 'text-tertiary'
                      }`}
                    >
                      {item.expiry}
                    </span>

                    {item.expandHint && !isHistory && (
                      <span className="type-standard-11 text-secondary">{item.expandHint}</span>
                    )}
                  </div>

                  {!isHistory && item.actionMode === 'expand' && (
                    <OptionalPressable
                      onPress={onExpandPress && (() => onExpandPress({ id: item.id }))}
                      className="hit-area-min-y relative flex shrink-0 items-center justify-center text-center type-header-12 text-inverse cursor-pointer"
                      style={{
                        background: vars.couponCard.expandBg,
                        borderRadius: vars.radius.full,
                        paddingLeft: vars.space['10'],
                        paddingRight: vars.space['10'],
                        height: vars.size['28'],
                      }}
                    >
                      立即膨胀
                    </OptionalPressable>
                  )}

                  {!isHistory && item.actionMode === 'use' && (
                    <OptionalPressable
                      onPress={onUsePress && (() => onUsePress({ id: item.id }))}
                      className="hit-area-min-y relative flex shrink-0 items-center justify-center text-center type-header-12 cursor-pointer"
                      style={{
                        background: vars.couponCard.memberButtonBg,
                        color: vars.couponCard.memberUseText,
                        borderRadius: vars.radius.full,
                        paddingLeft: vars.space['10'],
                        paddingRight: vars.space['8'],
                        height: vars.size['28'],
                        gap: vars.space['2'],
                      }}
                    >
                      <span>去使用</span>
                      <Icon name="Right 2" size={12} />
                    </OptionalPressable>
                  )}

                  {isHistory && (
                    <span
                      className="shrink-0 type-standard-11 text-tertiary bg-page"
                      style={{
                        borderRadius: vars.radius.full,
                        paddingLeft: vars.space['8'],
                        paddingRight: vars.space['8'],
                        paddingTop: vars.space['4'],
                        paddingBottom: vars.space['4'],
                      }}
                    >
                      {item.actionMode === 'used' ? '已使用' : '已过期'}
                    </span>
                  )}
                </div>

                <div
                  className="flex items-center justify-between"
                  style={{
                    borderTop: `${vars.size['1']} dashed ${vars.color.border.divider}`,
                    paddingLeft: vars.space['12'],
                    paddingRight: vars.space['10'],
                    paddingTop: vars.space['6'],
                    paddingBottom: vars.space['8'],
                    gap: vars.space['6'],
                  }}
                >
                  <span className="type-standard-11 text-tertiary truncate">{item.scope}</span>
                  <Icon name="Down 2" size={12} className="icon-tertiary shrink-0" />
                </div>
              </div>
            </div>
          )
        })}
      </div>
    )
  },
})

export default couponCenterListBlock
