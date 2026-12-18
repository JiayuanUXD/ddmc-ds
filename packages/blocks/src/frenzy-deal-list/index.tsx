import React, { type CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { FrenzyProductCard } from '@ddmc-ds/biz'
import { FrenzyCategoryTabs } from './parts/frenzy-category-tabs/index.js'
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

        <div className="flex flex-col" style={{ paddingInline: vars.space['9'], gap: vars.space['9'], '--frenzy-list-width': '100%' } as CSSProperties}>
          {displayDeals.map(({ id, tab: _tab, sellingPoint, discountLabel, originPrice, ...product }) => (
            <FrenzyProductCard
              key={id}
              {...product}
              layout="list"
              listStyle="flush"
              subtitle={sellingPoint}
              benefit={discountLabel}
              originalPrice={originPrice}
              onPress={onCardPress && (() => onCardPress({ id }))}
              onBuyPress={onGrabPress && (() => onGrabPress({ id }))}
            />
          ))}
        </div>

      </div>
    )
  },
})

export default frenzyDealListBlock
