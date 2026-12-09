import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable } from '@ddmc-ds/ui'
import { FrenzyCategoryTabs } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { frenzyDealListDef } from './frenzy-deal-list.contract.js'

export const frenzyDealListBlock = defineBlock({
  ...frenzyDealListDef,
  render: (props, ctx) => {
    const onTabChange = ctx.handler('tabChange')
    const onCardPress = ctx.handler('cardPress')
    const onGrabPress = ctx.handler('grabPress')

    const visibleDeals =
      props.activeTab === 'rec'
        ? props.deals
        : props.deals.filter((d) => d.tab === props.activeTab)
    const displayDeals = visibleDeals.length > 0 ? visibleDeals : props.deals

    return (
      <div className="bg-card flex flex-col" style={{ paddingBottom: vars.space['16'] }}>
        {props.tabs.length > 0 && <FrenzyCategoryTabs items={props.tabs} value={props.activeTab} onChange={onTabChange} />}

        <div className="flex flex-col" style={{ padding: vars.space['12'], gap: vars.space['14'] }}>
          {displayDeals.map((deal) => (
            <div key={deal.id} className="flex items-stretch" style={{ gap: vars.space['10'] }}>
              <OptionalPressable
                onPress={onCardPress && (() => onCardPress({ id: deal.id }))}
                className="shrink-0 text-left cursor-pointer"
              >
                <img
                  src={deal.image}
                  alt={deal.title}
                  className="object-cover bg-page block"
                  style={{
                    width: vars.couponCard.amountWidth,
                    height: vars.couponCard.amountWidth,
                    borderRadius: vars.radius['8'],
                  }}
                />
              </OptionalPressable>

              <div className="flex flex-1 min-w-0 flex-col justify-between" style={{ gap: vars.space['6'] }}>
                <div className="flex flex-col" style={{ gap: vars.space['4'] }}>
                  <span className="type-header-14 text-primary truncate">{deal.title}</span>
                  <span className="type-standard-11 text-tertiary truncate">{deal.sellingPoint}</span>
                  {deal.tags.length > 0 && (
                    <div className="flex flex-wrap items-center" style={{ gap: vars.space['4'] }}>
                      {deal.tags.map((tag, idx) => (
                        <span
                          key={idx}
                          className="bg-page type-standard-10 text-secondary"
                          style={{
                            borderRadius: vars.radius['3'],
                            paddingLeft: vars.space['4'],
                            paddingRight: vars.space['4'],
                            paddingTop: vars.space['1'],
                            paddingBottom: vars.space['1'],
                          }}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <OptionalPressable
                  onPress={onGrabPress && (() => onGrabPress({ id: deal.id }))}
                  className="flex items-stretch text-left overflow-hidden cursor-pointer"
                  style={{
                    minHeight: vars.size['44'],
                    borderRadius: vars.radius['8'],
                    background: vars.gradient.promoRedStrong,
                  }}
                >
                  <div
                    className="flex flex-1 min-w-0 flex-col justify-center"
                    style={{ paddingLeft: vars.space['10'], paddingRight: vars.space['8'] }}
                  >
                    <span className="type-standard-10 text-inverse" style={{ opacity: vars.opacity.mask }}>
                      {deal.discountLabel}
                    </span>
                    <div className="flex items-baseline" style={{ gap: vars.space['3'] }}>
                      <span className="type-price-20 text-inverse">{`¥${deal.price}`}</span>
                      <span className="type-standard-10 text-inverse">{deal.unit}</span>
                      <span className="type-strike-10 text-inverse" style={{ opacity: vars.opacity.mask }}>
                        {`¥${deal.originPrice}`}
                      </span>
                    </div>
                  </div>
                  <div
                    className="flex shrink-0 items-center justify-center type-header-16"
                    style={{
                      width: vars.size['44'],
                      background: vars.gradient.memberGold,
                      color: vars.color.price.default,
                    }}
                  >
                    抢
                  </div>
                </OptionalPressable>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  },
})

export default frenzyDealListBlock
