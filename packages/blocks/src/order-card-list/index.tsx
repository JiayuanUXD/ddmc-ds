import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Button, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { orderCardListDef } from './order-card-list.contract.js'

function splitPrice(val: string): [string, string] {
  const dot = val.indexOf('.')
  if (dot === -1) return [val, '']
  return [val.slice(0, dot), val.slice(dot)]
}

export const orderCardListBlock = defineBlock({
  ...orderCardListDef,
  render: (props, ctx) => {
    const onCardPress = ctx.handler('cardPress')
    const onMorePress = ctx.handler('morePress')
    const onActionPress = ctx.handler('actionPress')

    const visibleOrders =
      props.activeTab === 'all' ? props.orders : props.orders.filter((order) => order.tabGroup === props.activeTab)

    return (
      <div className="bg-page flex flex-col" style={{ gap: vars.space['9'], paddingBottom: vars.space['16'] }}>
        {visibleOrders.length === 0 ? (
          <div
            className="bg-card flex flex-col items-center justify-center type-standard-14 text-tertiary"
            style={{ paddingTop: vars.space['32'], paddingBottom: vars.space['32'] }}
          >
            暂无对应状态的订单
          </div>
        ) : (
          visibleOrders.map((order) => {
            const [intPart, decPart] = splitPrice(order.totalPrice)
            return (
              <div
                key={order.id}
                className="bg-card flex flex-col"
                style={{
                  paddingLeft: vars.space['12'],
                  paddingRight: vars.space['12'],
                  paddingTop: vars.space['12'],
                  paddingBottom: vars.space['12'],
                  gap: vars.space['12'],
                }}
              >
                <OptionalPressable
                  onPress={onCardPress && (() => onCardPress({ id: order.id }))}
                  className="flex w-full flex-col text-left cursor-pointer"
                  style={{ gap: vars.space['10'] }}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="type-standard-14 text-secondary">{order.time}</span>
                    <span className="type-header-14 text-brand">{order.statusText}</span>
                  </div>

                  <div
                    className="bg-page flex w-full items-center"
                    style={{
                      borderRadius: vars.radius['9'],
                      padding: vars.space['9'],
                      gap: vars.space['6'],
                    }}
                  >
                    {order.thumbnails.slice(0, 5).map((src, idx) => (
                      <div
                        key={`${order.id}-img-${idx}`}
                        className="bg-card overflow-hidden shrink-0"
                        style={{
                          width: vars.size['44'],
                          height: vars.size['44'],
                          borderRadius: vars.radius['6'],
                        }}
                      >
                        <img src={src} alt={`订单商品 ${idx + 1}`} className="block w-full h-full object-cover" />
                      </div>
                    ))}
                    {order.hasMoreThumbnails && (
                      <span className="type-standard-14 text-tertiary flex-1 text-center">...</span>
                    )}
                  </div>

                  <div className="flex w-full items-baseline justify-end" style={{ gap: vars.space['4'] }}>
                    <span className="type-standard-12 text-secondary">共 {order.itemCount} 件商品 实付</span>
                    <span className="text-primary">
                      <span className="type-price-12">¥</span>
                      <span className="type-price-16">{intPart}</span>
                      {decPart && <span className="type-price-12">{decPart}</span>}
                    </span>
                    {order.feeNote && <span className="type-standard-12 text-secondary">{order.feeNote}</span>}
                  </div>
                </OptionalPressable>

                {(order.showMore || order.actions.length > 0) && (
                  <div className="flex items-center justify-between" style={{ gap: vars.space['8'] }}>
                    {order.showMore ? (
                      <OptionalPressable
                        onPress={onMorePress && (() => onMorePress({ id: order.id }))}
                        className="hit-area-min-e relative type-standard-14 text-primary cursor-pointer"
                      >
                        更多
                      </OptionalPressable>
                    ) : (
                      <span />
                    )}

                    <div className="flex items-center" style={{ gap: vars.space['8'] }}>
                      {order.actions.map((act) => (
                        <Button
                          key={act.key}
                          variant={act.variant}
                          size="large"
                          onPress={onActionPress && (() => onActionPress({ id: order.id, action: act.key }))}
                        >
                          {act.label}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    )
  },
})

export default orderCardListBlock
