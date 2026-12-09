import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { CartButton, Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { recommendMatchGridDef } from './recommend-match-grid.contract.js'

export const recommendMatchGridBlock = defineBlock({
  ...recommendMatchGridDef,
  render: (props, ctx) => {
    const onProductAdd = ctx.handler('productAdd')
    const onBackPress = ctx.handler('backPress')
    const onCheckoutPress = ctx.handler('checkoutPress')

    return (
      <div
        className="bg-page flex flex-col"
        style={{
          paddingLeft: vars.space['10'],
          paddingRight: vars.space['10'],
          paddingTop: vars.space['8'],
          paddingBottom: vars.space['12'],
          gap: vars.space['12'],
        }}
      >
        {props.variant === 'addSuccess' && (
          <div className="flex flex-col items-center text-center" style={{ gap: vars.space['4'] }}>
            <div className="flex items-center" style={{ gap: vars.space['6'] }}>
              <span
                className="flex shrink-0 items-center justify-center bg-brand"
                style={{ width: vars.size['18'], height: vars.size['18'], borderRadius: vars.radius.full }}
              >
                <Icon name="Check 1" size={12} className="icon-inverse" />
              </span>
              <span className="type-header-16 text-primary">{props.successTitle}</span>
            </div>
            <span className="type-standard-12 text-tertiary">{props.successSubtitle}</span>
          </div>
        )}

        <div className="grid grid-cols-3" style={{ gap: vars.space['8'] }}>
          {props.items.map((item) => (
            <div
              key={item.id}
              className="bg-card flex flex-col"
              style={{ borderRadius: vars.radius['8'], padding: vars.space['6'], gap: vars.space['4'] }}
            >
              <img
                src={item.image}
                alt={item.title}
                className="w-full aspect-square object-cover bg-page"
                style={{ borderRadius: vars.radius['6'] }}
              />
              <span className="type-standard-12 text-primary line-clamp-2">{item.title}</span>
              {item.subText && <span className="type-standard-10 text-brand truncate">{item.subText}</span>}
              {item.tags.length > 0 && (
                <div className="flex flex-wrap" style={{ gap: vars.space['4'] }}>
                  {item.tags.map((t, idx) => (
                    <span
                      key={idx}
                      className={[
                        'type-standard-9',
                        idx === 0 ? 'bg-brand-subtle text-brand' : 'bg-status-error-subtle text-status-error',
                      ].join(' ')}
                      style={{
                        borderRadius: vars.radius['3'],
                        paddingLeft: vars.space['3'],
                        paddingRight: vars.space['3'],
                      }}
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}
              <div className="flex items-center justify-between" style={{ paddingTop: vars.space['2'] }}>
                <div className="flex items-baseline min-w-0">
                  <span className="type-price-14 text-status-error">{`¥${item.price}`}</span>
                  <span className="type-standard-10 text-tertiary">{item.unit}</span>
                </div>
                <CartButton
                  size="medium"
                  onPress={onProductAdd && (() => onProductAdd({ id: item.id }))}
                />
              </div>
            </div>
          ))}
        </div>

        {props.variant === 'addSuccess' && (
          <div className="grid grid-cols-2" style={{ gap: vars.space['10'], paddingTop: vars.space['4'] }}>
            <OptionalPressable
              onPress={onBackPress && (() => onBackPress())}
              className="flex items-center justify-center text-center bg-card type-header-14 text-primary cursor-pointer"
              style={{
                height: vars.size['44'],
                borderRadius: vars.radius.full,
                boxShadow: `inset 0 0 0 ${vars.size['1']} ${vars.color.border.button}`,
              }}
            >
              {props.backText}
            </OptionalPressable>
            <OptionalPressable
              onPress={onCheckoutPress && (() => onCheckoutPress())}
              className="flex items-center justify-center text-center bg-brand type-header-14 text-inverse cursor-pointer"
              style={{
                height: vars.size['44'],
                borderRadius: vars.radius.full,
              }}
            >
              {props.checkoutText}
            </OptionalPressable>
          </div>
        )}
      </div>
    )
  },
})

export default recommendMatchGridBlock
