import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Button, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { qualityChannelFeedDef } from './quality-channel-feed.contract.js'

export const qualityChannelFeedBlock = defineBlock({
  ...qualityChannelFeedDef,
  render: (props, ctx) => {
    const onCategorySelect = ctx.handler('categorySelect')
    const onCardPress = ctx.handler('cardPress')
    const onAdd = ctx.handler('add')

    const visibleProducts =
      props.activeCategoryId === 'rec'
        ? props.products
        : props.products.filter((p) => p.categoryId === props.activeCategoryId)
    const displayProducts = visibleProducts.length > 0 ? visibleProducts : props.products

    return (
      <div
        className="flex items-start"
        style={{
          background: vars.gradient.memberGreenDeep,
          paddingRight: vars.space['8'],
          paddingBottom: vars.space['16'],
          gap: vars.space['6'],
        }}
      >
        <div
          className="flex shrink-0 flex-col"
          style={{
            width: vars.size['72'],
            paddingTop: vars.space['4'],
            gap: vars.space['4'],
          }}
        >
          {props.categories.map((cat) => {
            const active = cat.id === props.activeCategoryId
            return (
              <OptionalPressable
                key={cat.id}
                onPress={onCategorySelect && (() => onCategorySelect({ id: cat.id }))}
                className="flex items-center justify-center text-center cursor-pointer"
                style={{
                  minHeight: vars.size['44'],
                  paddingLeft: vars.space['6'],
                  paddingRight: vars.space['6'],
                  backgroundColor: active ? vars.color.bg.mask : undefined,
                  borderLeft: active
                    ? `${vars.size['3']} solid ${vars.color.brand.default}`
                    : `${vars.size['3']} solid transparent`,
                }}
              >
                <span
                  className={`type-standard-12 ${active ? 'type-header-12 text-brand' : 'text-inverse'}`}
                >
                  {cat.label}
                </span>
              </OptionalPressable>
            )
          })}
        </div>

        <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['10'] }}>
          {displayProducts.map((item) => (
            <div
              key={item.id}
              className="bg-card flex flex-col overflow-hidden"
              style={{ borderRadius: vars.radius.card }}
            >
              <OptionalPressable
                onPress={onCardPress && (() => onCardPress({ id: item.id }))}
                className="relative w-full text-left cursor-pointer"
              >
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-full object-cover block"
                  style={{ height: vars.secondaryTemplate.headerBackdropHeight }}
                />

                <div
                  className="absolute bg-card flex flex-col"
                  style={{
                    top: vars.space['10'],
                    right: vars.space['10'],
                    borderRadius: vars.radius['8'],
                    padding: vars.space['8'],
                    gap: vars.space['4'],
                    maxWidth: vars.couponCard.amountWidth,
                  }}
                >
                  <span
                    className="self-start type-standard-10 text-inverse"
                    style={{
                      backgroundColor: vars.color.brand.default,
                      borderRadius: vars.radius['3'],
                      paddingLeft: vars.space['4'],
                      paddingRight: vars.space['4'],
                    }}
                  >
                    {item.channelTag}
                  </span>
                  <span className="type-header-14 text-primary">{item.highlightTitle}</span>
                  {item.bulletPoints.map((pt, idx) => (
                    <span key={idx} className="type-standard-10 text-secondary truncate">
                      {pt}
                    </span>
                  ))}
                </div>

                {item.rankBadge && (
                  <span
                    className="absolute type-standard-10 text-inverse"
                    style={{
                      left: vars.space['8'],
                      bottom: vars.space['8'],
                      backgroundColor: vars.color.bg.mask,
                      borderRadius: vars.radius.full,
                      paddingLeft: vars.space['8'],
                      paddingRight: vars.space['8'],
                      paddingTop: vars.space['3'],
                      paddingBottom: vars.space['3'],
                    }}
                  >
                    {item.rankBadge}
                  </span>
                )}
              </OptionalPressable>

              <div
                className="flex flex-col"
                style={{
                  padding: vars.space['10'],
                  gap: vars.space['8'],
                }}
              >
                <span className="type-header-14 text-primary truncate">{item.title}</span>

                <div className="flex items-center justify-between" style={{ gap: vars.space['8'] }}>
                  <div className="flex items-baseline" style={{ gap: vars.space['3'] }}>
                    <span className="type-price-20 text-price">{`¥${item.price}`}</span>
                    <span className="type-standard-11 text-tertiary">{item.unit}</span>
                    {item.originPrice && (
                      <span className="type-strike-12 text-tertiary">{`¥${item.originPrice}`}</span>
                    )}
                  </div>

                  <Button variant="primary" size="medium" onPress={onAdd && (() => onAdd({ id: item.id }))}>
                    立即加购
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  },
})

export default qualityChannelFeedBlock
