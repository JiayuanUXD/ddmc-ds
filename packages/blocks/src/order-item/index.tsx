import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable } from '@ddmc-ds/ui'
import { Price } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { orderItemDef } from './order-item.contract.js'

// 阶段 4–5 修复波 §4.4：Figma DDMC APP UI Kits「商品卡片」(component 10204:25180) 的实现。
// 整张卡 column, padding 12/15, 372 宽，最后一行加购按钮（高 30）。
// 整张卡用 0.5px 下边线（#E6E6E6 = --color-border-default）与下方相邻卡片分隔；最后一项不画。

export const orderItemBlock = defineBlock({
  ...orderItemDef,
  render: (props, ctx) => {
    const onItemPress = ctx.handler('itemPress')
    const onAddToCart = ctx.handler('addToCart')

    return (
      <div
        className="bg-card rounded-card flex flex-col"
        style={{
          width: vars.orderItem.cardWidth,
          paddingLeft: vars.space['15'],
          paddingRight: vars.space['15'],
          paddingTop: vars.space['12'],
          paddingBottom: vars.space['12'],
          gap: vars.space['9'],
        }}
      >
        {props.items.map((item, idx) => {
          const isLast = idx === props.items.length - 1
          return (
            <div
              key={item.id}
              className={!isLast ? 'border-b border-default' : ''}
              style={{
                paddingTop: vars.space['12'],
                paddingBottom: vars.space['12'],
              }}
            >
              {/* 顶部：商品图 75x75 + 商品信息（标题+价格） */}
              <div className="flex items-start" style={{ gap: vars.space['9'] }}>
                <OptionalPressable
                  aria-label={`查看${item.title}`}
                  onPress={onItemPress && (() => onItemPress({ id: item.id }))}
                  className="shrink-0 cursor-pointer bg-transparent p-0 overflow-hidden text-center"
                  style={{
                    position: 'relative',
                    width: vars.orderItem.imageSize,
                    height: vars.orderItem.imageSize,
                    borderRadius: vars.orderItem.imageRadius,
                  }}
                >
                  {/* 商品图，0.03 黑色叠加（Figma DDMC APP UI Kits 商品卡片 10204:25180 内层「叠加色」） */}
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover block"
                    style={{ borderRadius: vars.orderItem.imageRadius }}
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{ backgroundColor: vars.orderItem.imageOverlay, borderRadius: vars.orderItem.imageRadius }}
                  />
                </OptionalPressable>

                {/* 商品信息：左侧标题列（fill width） + 右侧价格列（end-aligned） */}
                <div className="flex-1 min-w-0 flex" style={{ gap: vars.space['12'] }}>
                  <div className="flex-1 min-w-0 flex flex-col" style={{ gap: vars.space['6'] }}>
                    <OptionalPressable
                      onPress={onItemPress && (() => onItemPress({ id: item.id }))}
                      className="hit-area-min-y relative text-left cursor-pointer bg-transparent p-0"
                      style={{ position: 'relative' }}
                    >
                      <span className="type-header-14 text-primary line-clamp-1 block">{item.title}</span>
                    </OptionalPressable>
                    {item.spec && (
                      <span className="type-standard-11 text-tertiary line-clamp-1">{item.spec}</span>
                    )}
                  </div>
                  <div className="flex flex-col justify-end items-end" style={{ gap: vars.space['6'] }}>
                    <Price value={item.price} />
                    {item.originPrice && (
                      <s className="type-strike-10 text-disabled">¥{item.originPrice}</s>
                    )}
                  </div>
                </div>
              </div>

              {/* 底部：加购物车按钮（hug, end aligned） */}
              {item.showAddToCart && (
                <div className="flex justify-end" style={{ marginTop: vars.space['9'] }}>
                  <OptionalPressable
                    onPress={onAddToCart && (() => onAddToCart({ id: item.id }))}
                    className="hit-area-min-y flex items-center justify-center cursor-pointer text-center"
                    style={{
                      position: 'relative',
                      height: vars.size['30'],
                      paddingLeft: vars.space['12'],
                      paddingRight: vars.space['12'],
                      backgroundColor: vars.color.bg.brand,
                      borderRadius: vars.orderItem.cartButtonRadius,
                    }}
                  >
                    <span className="type-standard-14 text-inverse" style={{ lineHeight: vars.orderItem.cartButtonTextLineHeight }}>
                      加购物车
                    </span>
                  </OptionalPressable>
                </div>
              )}
            </div>
          )
        })}
      </div>
    )
  },
})

export default orderItemBlock