import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { cartAmountDetailDef } from './cart-amount-detail.contract.js'

export const cartAmountDetailBlock = defineBlock({
  ...cartAmountDetailDef,
  render: (props) => (
    <div
      className="bg-page flex flex-col"
      style={{ padding: vars.space['12'], gap: vars.space['10'] }}
    >
      <span className="type-standard-12 text-tertiary text-center">{props.tip}</span>

      <div className="bg-card flex flex-col" style={{ borderRadius: vars.radius.card, padding: vars.space['14'], gap: vars.space['12'] }}>
        <div className="flex items-center justify-between" style={{ gap: vars.space['8'] }}>
          <div className="flex flex-1 min-w-0 overflow-x-auto" style={{ gap: vars.space['8'], scrollbarWidth: 'none' }}>
            {props.thumbs.map((t, idx) => (
              <div
                key={idx}
                className="relative shrink-0 bg-page overflow-hidden"
                style={{ width: vars.size['44'], height: vars.size['44'], borderRadius: vars.radius['6'] }}
              >
                <img src={t.image} alt="" className="w-full h-full object-cover" />
                {t.isGift && (
                  <span
                    className="absolute type-standard-9 text-status-error bg-status-error-subtle"
                    style={{ top: vars.space['1'], left: vars.space['1'], borderRadius: vars.radius['3'], paddingLeft: vars.space['2'], paddingRight: vars.space['2'] }}
                  >
                    赠品
                  </span>
                )}
                <span
                  className="absolute type-standard-9 text-status-error bg-card"
                  style={{ right: vars.space['1'], bottom: vars.space['1'], borderRadius: vars.radius['3'], paddingLeft: vars.space['2'], paddingRight: vars.space['2'] }}
                >
                  {t.qtyText}
                </span>
              </div>
            ))}
          </div>
          <span className="type-standard-12 text-secondary shrink-0">{props.totalCountText}</span>
        </div>

        <div className="flex items-center justify-between">
          <span className="type-header-14 text-primary">商品金额</span>
          <div className="flex items-baseline" style={{ gap: vars.space['6'] }}>
            <span className="type-strike-12 text-tertiary">{`¥${props.goodsOrigin}`}</span>
            <span className="type-price-16 text-primary">{`¥${props.goodsAmount}`}</span>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="type-header-14 text-primary">优惠共减</span>
          <span className="type-price-16 text-status-error">{`-¥${props.discountTotal}`}</span>
        </div>

        <div className="flex items-center justify-between" style={{ paddingLeft: vars.space['12'] }}>
          <div className="flex items-center" style={{ gap: vars.space['6'] }}>
            <span
              className="type-standard-10 text-inverse"
              style={{ backgroundColor: vars.color.status.error, borderRadius: vars.radius['3'], paddingLeft: vars.space['4'], paddingRight: vars.space['4'] }}
            >
              惠
            </span>
            <span className="type-standard-14 text-primary">活动立减</span>
          </div>
          <span className="type-price-14 text-status-error">{`-¥${props.promoDiscount}`}</span>
        </div>

        <div className="flex flex-col" style={{ paddingLeft: vars.space['12'], gap: vars.space['6'] }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center" style={{ gap: vars.space['6'] }}>
              <span
                className="type-standard-10 text-inverse"
                style={{ backgroundColor: vars.color.status.error, borderRadius: vars.radius['3'], paddingLeft: vars.space['4'], paddingRight: vars.space['4'] }}
              >
                券
              </span>
              <span className="type-standard-14 text-primary">优惠券</span>
            </div>
            <div className="flex items-center" style={{ gap: vars.space['4'] }}>
              <span className="type-price-14 text-status-error">{`-¥${props.couponDiscount}`}</span>
              <Icon name="Down 2" size={12} className="icon-tertiary" />
            </div>
          </div>

          <div className="flex flex-wrap items-center" style={{ gap: vars.space['6'], paddingLeft: vars.space['18'] }}>
            <span className="type-standard-11 text-tertiary">已选：</span>
            {props.selectedCoupons.map((cp) => (
              <span
                key={cp}
                className="bg-brand type-standard-10 text-inverse"
                style={{ borderRadius: vars.radius['3'], paddingLeft: vars.space['6'], paddingRight: vars.space['6'], paddingTop: vars.space['2'], paddingBottom: vars.space['2'] }}
              >
                {cp}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-divider" style={{ paddingTop: vars.space['12'] }}>
          <div className="flex items-baseline" style={{ gap: vars.space['4'] }}>
            <span className="type-header-14 text-primary">商品合计</span>
            <span className="type-standard-12 text-tertiary">(不含配送费)</span>
          </div>
          <span className="type-price-20 text-primary">{`¥${props.subtotal}`}</span>
        </div>
      </div>

      <div className="bg-card flex flex-col" style={{ borderRadius: vars.radius.card, padding: vars.space['14'], gap: vars.space['6'] }}>
        <div className="flex items-center justify-between">
          <span className="type-header-14 text-primary">配送费</span>
          <div className="flex items-center" style={{ gap: vars.space['6'] }}>
            <span className="type-strike-12 text-tertiary">{`¥${props.deliveryOrigin}`}</span>
            <span className="type-price-16 text-primary">{`¥${props.deliveryFee}`}</span>
            <Icon name="Right 2" size={12} className="icon-tertiary" />
          </div>
        </div>
        <span className="type-standard-12 text-tertiary">{props.deliveryNote}</span>
      </div>
    </div>
  ),
})

export default cartAmountDetailBlock
