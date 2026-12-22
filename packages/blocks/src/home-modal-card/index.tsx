import React from 'react'
import { CouponModalContent } from './CouponModalContent.js'
import { vars } from '@ddmc-ds/tokens'
import { Button, Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { homeModalCardDef } from './home-modal-card.contract.js'

const GOLD = { background: vars.gradient.memberGold, color: vars.couponCard.memberUseText }
const BTN = 'w-full h-44 rounded-full flex items-center justify-center text-center type-header-16 cursor-pointer'
const COL = 'flex flex-col items-center text-center'

export const homeModalCardBlock = defineBlock({
  ...homeModalCardDef,
  render: (props, ctx) => {
    if (props.variant === 'coupon') return <CouponModalContent {...props} onUsePress={ctx.handler('usePress')} onVenuePress={ctx.handler('venuePress')} />
    const onCta = ctx.handler('ctaPress')
    const onProd = ctx.handler('productPress')
    const ctaPress = onCta && (() => onCta())

    if (props.variant === 'notice') {
      return (
        <div className="bg-card w-full flex flex-col rounded-card p-24 gap-14">
          <span className="type-header-18 text-primary text-center">{props.title}</span>
          {props.subtitle && <span className="type-header-14 text-primary">{props.subtitle}</span>}
          <div className="flex flex-col gap-10">
            {props.paragraphs.map((p, i) => (
              <p key={i} className="type-standard-14 text-secondary m-0">
                {p}
              </p>
            ))}
          </div>
          <Button variant="solid" size="xxlarge" fullWidth className="mt-6" onPress={ctaPress}>
            {props.ctaText}
          </Button>
        </div>
      )
    }

    const isGrid = props.variant === 'grid'
    return (
      <div
        className={`w-full flex flex-col overflow-hidden rounded-card ${isGrid ? 'p-14 gap-12' : 'items-center p-18 gap-14'}`}
        style={{ background: isGrid ? vars.gradient.memberGreen : vars.gradient.promoRedStrong }}
      >
        <div className={`${COL} gap-6`}>
          <span className="type-header-20 text-inverse">{props.title}</span>
          {!isGrid && props.subtitle && (
            <span className="type-header-12 rounded-full px-12 py-4" style={GOLD}>
              {props.subtitle}
            </span>
          )}
        </div>

        <div className={isGrid ? 'bg-card grid grid-cols-2 rounded-8 p-10 gap-10' : 'w-full grid grid-cols-3 gap-8'}>
          {props.products.slice(0, isGrid ? 4 : 3).map((item) => (
            <OptionalPressable
              key={item.id}
              onPress={onProd && (() => onProd({ id: item.id }))}
              className={`${COL} cursor-pointer ${isGrid ? 'gap-6' : 'bg-card rounded-8 p-6 gap-4'}`}
            >
              <div className="relative w-full aspect-square overflow-hidden bg-page rounded-6">
                <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
                {isGrid && item.badge && (
                  <span
                    className="absolute left-4 bottom-4 px-4 rounded-3 type-standard-10 text-inverse"
                    style={{ backgroundColor: vars.color.status.error }}
                  >
                    {item.badge}
                  </span>
                )}
              </div>
              <span className={`w-full text-primary ${isGrid ? 'type-standard-12 line-clamp-2' : 'type-standard-11 truncate'}`}>
                {item.title}
              </span>
              <span
                className={isGrid ? 'w-full h-24 rounded-6 flex items-center justify-center type-price-16' : 'type-price-14 text-status-error'}
                style={isGrid ? GOLD : undefined}
              >
                {`¥${item.price}`}
              </span>
            </OptionalPressable>
          ))}
        </div>

        <OptionalPressable onPress={ctaPress} className={`${BTN} gap-4 ${isGrid ? 'bg-card text-brand' : ''}`} style={isGrid ? undefined : GOLD}>
          <span>{props.ctaText}</span>
          <Icon name="Right 2" size={16} className={isGrid ? 'icon-brand' : undefined} />
        </OptionalPressable>
      </div>
    )
  },
})

export default homeModalCardBlock
