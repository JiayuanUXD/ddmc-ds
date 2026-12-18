import React from 'react'
import { DividerTitle } from '@ddmc-ds/biz'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { paySuccessBenefitsDef } from './pay-success-benefits.contract.js'

export const paySuccessBenefitsBlock = defineBlock({
  ...paySuccessBenefitsDef,
  render: (props, ctx) => {
    const onRulePress = ctx.handler('rulePress')
    const onCouponPress = ctx.handler('couponPress')
    const onActivityPress = ctx.handler('activityPress')

    return (
      <div
        className="flex flex-col bg-page"
        style={{
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
          paddingTop: vars.space['9'],
          paddingBottom: vars.space['4'],
          gap: vars.space['9'],
        }}
      >
        {props.coupons.length > 0 && (
          <div
            className="bg-card flex flex-col"
            style={{
              borderRadius: vars.radius.card,
              padding: vars.space['12'],
              gap: vars.space['10'],
            }}
          >
            <div className="flex items-center justify-between">
              <span className="type-header-14 text-primary">{props.benefitTitle}</span>
              <OptionalPressable
                onPress={onRulePress && (() => onRulePress())}
                className="hit-area-min-s relative bg-page type-standard-11 text-tertiary flex items-center justify-center text-center cursor-pointer"
                style={{
                  borderRadius: vars.radius.full,
                  paddingLeft: vars.space['8'],
                  paddingRight: vars.space['8'],
                  paddingTop: vars.space['2'],
                  paddingBottom: vars.space['2'],
                }}
              >
                {props.ruleText}
              </OptionalPressable>
            </div>

            <div className="grid grid-cols-2" style={{ gap: vars.space['8'] }}>
              {props.coupons.map((coupon) => (
                <OptionalPressable
                  key={coupon.id}
                  onPress={onCouponPress && (() => onCouponPress({ id: coupon.id }))}
                  className="flex items-stretch text-left overflow-hidden cursor-pointer"
                  style={{
                    borderRadius: vars.radius['8'],
                    border: `${vars.size['1']} solid ${vars.couponCard.regularBorder}`,
                  }}
                >
                  <div
                    className="bg-card flex flex-col items-center justify-center shrink-0"
                    style={{
                      paddingLeft: vars.space['6'],
                      paddingRight: vars.space['6'],
                      paddingTop: vars.space['8'],
                      paddingBottom: vars.space['8'],
                      gap: vars.space['4'],
                    }}
                  >
                    <div className="flex items-baseline text-price">
                      <span className="type-price-12">¥</span>
                      <span className="type-price-20">{coupon.amountInt}</span>
                      {coupon.amountDec && <span className="type-price-12">{coupon.amountDec}</span>}
                    </div>
                    <span className="type-standard-10 text-price">{coupon.countdown}</span>
                  </div>

                  <div
                    className="flex flex-1 min-w-0 flex-col justify-between"
                    style={{
                      background: vars.gradient.promoRed,
                      padding: vars.space['8'],
                      gap: vars.space['6'],
                    }}
                  >
                    <span className="type-standard-11 text-inverse line-clamp-2">{coupon.title}</span>
                    <div className="flex justify-end">
                      <span
                        className="type-standard-10 text-inverse"
                        style={{
                          backgroundColor: vars.color.bg.mask,
                          borderRadius: vars.radius.full,
                          paddingLeft: vars.space['6'],
                          paddingRight: vars.space['6'],
                          paddingTop: vars.space['2'],
                          paddingBottom: vars.space['2'],
                        }}
                      >
                        {coupon.actionText}
                      </span>
                    </div>
                  </div>
                </OptionalPressable>
              ))}
            </div>
          </div>
        )}

        {props.activity && (
          <div
            className="bg-card flex flex-col"
            style={{
              borderRadius: vars.radius.card,
              padding: vars.space['12'],
              gap: vars.space['10'],
            }}
          >
            <span className="type-header-14 text-primary">{props.activityTitle}</span>

            <OptionalPressable
              onPress={onActivityPress && (() => onActivityPress({ id: props.activity!.id }))}
              className="flex items-center text-left cursor-pointer"
              style={{
                backgroundColor: vars.color.status.infoSubtle,
                borderRadius: vars.radius['8'],
                paddingRight: vars.space['12'],
                gap: vars.space['10'],
              }}
            >
              <img
                src={props.activity.image}
                alt={props.activity.title}
                className="shrink-0 object-contain"
                style={{
                  width: vars.size['72'],
                  height: vars.size['72'],
                  borderTopLeftRadius: vars.radius['8'],
                  borderBottomLeftRadius: vars.radius['8'],
                }}
              />
              <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['4'] }}>
                <span className="type-header-16 text-primary truncate">{props.activity.title}</span>
                <span className="type-standard-12 text-tertiary truncate">{props.activity.subtitle}</span>
              </div>
              <span
                className="shrink-0 type-standard-12 flex items-center justify-center"
                style={{
                  color: vars.color.status.info,
                  border: `${vars.size['1']} solid ${vars.color.status.info}`,
                  borderRadius: vars.radius.full,
                  paddingLeft: vars.space['12'],
                  paddingRight: vars.space['12'],
                  height: vars.size['28'],
                }}
              >
                {props.activity.actionText}
              </span>
            </OptionalPressable>
          </div>
        )}

        {props.recommendTitle && <DividerTitle text={props.recommendTitle} />}
      </div>
    )
  },
})

export default paySuccessBenefitsBlock
