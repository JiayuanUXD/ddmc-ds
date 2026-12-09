import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { defineBlock } from '../define.js'
import { checkoutItemsSheetDef } from './checkout-items-sheet.contract.js'

export const checkoutItemsSheetBlock = defineBlock({
  ...checkoutItemsSheetDef,
  render: (props) => (
    <div className="bg-card flex flex-col" style={{ padding: vars.space['14'], gap: vars.space['14'] }}>
      {props.items.map((item) => (
        <div key={item.id} className="flex items-start justify-between" style={{ gap: vars.space['10'] }}>
          <div className="relative shrink-0 bg-page overflow-hidden" style={{ width: vars.size['72'], height: vars.size['72'], borderRadius: vars.radius['8'] }}>
            <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
            {item.badge && (
              <span
                className="absolute type-standard-9 text-inverse"
                style={{
                  top: vars.space['2'],
                  right: vars.space['2'],
                  backgroundColor: vars.color.status.info,
                  borderRadius: vars.radius['3'],
                  paddingLeft: vars.space['4'],
                  paddingRight: vars.space['4'],
                }}
              >
                {item.badge}
              </span>
            )}
          </div>

          <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['2'] }}>
            <span className="type-header-14 text-primary truncate">{item.title}</span>
            {item.processText && <span className="type-standard-11 text-tertiary">{item.processText}</span>}
            <span className="type-standard-11 text-tertiary">{item.weightText}</span>
            <span className="type-standard-11 text-tertiary">{item.unitPriceText}</span>
            <span className="type-standard-11 text-secondary">{item.quantityText}</span>
          </div>

          <div className="flex shrink-0 flex-col items-end" style={{ gap: vars.space['2'] }}>
            <span className="type-price-16 text-primary">{`¥${item.price}`}</span>
            {item.originPrice && <span className="type-strike-12 text-tertiary">{`¥${item.originPrice}`}</span>}
          </div>
        </div>
      ))}
    </div>
  ),
})

export default checkoutItemsSheetBlock
