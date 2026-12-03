import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { CartButton } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { cartGatherPanelDef } from './cart-gather-panel.contract.js'

export const cartGatherPanelBlock = defineBlock({
  ...cartGatherPanelDef,
  render: (props, ctx) => {
    const activeTab = props.activeTabId
    const onAddProduct = ctx.handler('addProduct')

    return (
      <div className="bg-card flex flex-col">
        <div className="grid grid-cols-3 bg-status-error-subtle">
          {props.tabs.map((tab) => {
            const active = tab.id === activeTab
            return (
              <div
                key={tab.id}
                className={[
                  'flex flex-col items-center justify-center text-center',
                  active ? 'bg-card text-primary' : 'text-secondary',
                ].join(' ')}
                style={{
                  minHeight: vars.size['44'],
                  paddingTop: vars.space['8'],
                  paddingBottom: vars.space['8'],
                  gap: vars.space['2'],
                }}
              >
                <span className="type-header-14 truncate">{tab.title}</span>
                <span className={['type-standard-11 truncate', active ? 'text-secondary' : 'text-status-error'].join(' ')}>
                  {tab.subtitle}
                </span>
              </div>
            )
          })}
        </div>

        <div className="flex flex-col" style={{ padding: vars.space['12'], gap: vars.space['12'] }}>
          {props.items.map((item) => (
            <div key={item.id} className="flex items-center" style={{ gap: vars.space['10'] }}>
              <img
                src={item.image}
                alt={item.title}
                className="shrink-0 object-cover bg-page"
                style={{ width: vars.size['72'], height: vars.size['72'], borderRadius: vars.radius['8'] }}
              />
              <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['4'] }}>
                <span className="type-header-14 text-primary truncate">{item.title}</span>
                <span className="type-standard-11 text-tertiary truncate">{item.benefit}</span>
                {item.tags.length > 0 && (
                  <div className="flex flex-wrap" style={{ gap: vars.space['4'] }}>
                    {item.tags.map((tag, idx) => (
                      <span
                        key={idx}
                        className={[
                          'type-standard-10',
                          idx === 0 ? 'bg-brand-subtle text-brand' : 'bg-status-error-subtle text-status-error',
                        ].join(' ')}
                        style={{ borderRadius: vars.radius['3'], paddingLeft: vars.space['4'], paddingRight: vars.space['4'] }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <div className="flex items-baseline">
                    <span className="type-price-16 text-status-error">{`¥${item.price}`}</span>
                    <span className="type-standard-11 text-tertiary">{item.unit}</span>
                  </div>
                  <CartButton size="large" onPress={onAddProduct && (() => onAddProduct({ id: item.id }))} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  },
})

export default cartGatherPanelBlock
