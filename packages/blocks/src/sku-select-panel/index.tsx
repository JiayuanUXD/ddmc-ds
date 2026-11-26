import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { CartButton, Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { skuSelectPanelDef } from './sku-select-panel.contract.js'

function QtyDisplay({ value }: { value: number }) {
  return (
    <div className="flex items-center" style={{ gap: vars.space['8'] }}>
      <span
        className="flex items-center justify-center bg-page"
        style={{ width: vars.size['24'], height: vars.size['24'], borderRadius: vars.radius.full }}
      >
        <Icon name="Minus" size={12} className="icon-secondary" />
      </span>
      <span className="type-header-14 text-primary">{value}</span>
      <span
        className="flex items-center justify-center bg-brand"
        style={{ width: vars.size['24'], height: vars.size['24'], borderRadius: vars.radius.full }}
      >
        <Icon name="Plus" size={12} className="icon-inverse" />
      </span>
    </div>
  )
}

export const skuSelectPanelBlock = defineBlock({
  ...skuSelectPanelDef,
  render: (props, ctx) => {
    const selectedSku = props.skuOptions.find((o) => o.selected)?.id ?? props.skuOptions[0]?.id ?? ''
    const onConfirm = ctx.handler('confirm')
    const onSelectSku = ctx.handler('selectSku')

    return (
      <div
        className="bg-card flex flex-col"
        style={{
          paddingLeft: vars.space['14'],
          paddingRight: vars.space['14'],
          paddingTop: vars.space['6'],
          paddingBottom: vars.space['14'],
          gap: vars.space['14'],
        }}
      >
        <div className="flex items-start" style={{ gap: vars.space['12'] }}>
          <img
            src={props.image}
            alt={props.title}
            className="shrink-0 object-cover bg-page"
            style={{ width: vars.size['72'], height: vars.size['72'], borderRadius: vars.radius['8'] }}
          />
          <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['6'] }}>
            <span className="type-header-14 text-primary line-clamp-2">{props.title}</span>
            {props.marketingTag && (
              <span
                className="self-start type-standard-10 text-status-error bg-status-error-subtle"
                style={{
                  borderRadius: vars.radius['3'],
                  paddingLeft: vars.space['6'],
                  paddingRight: vars.space['6'],
                }}
              >
                {props.marketingTag}
              </span>
            )}
            <div className="flex items-baseline" style={{ gap: vars.space['4'] }}>
              <span className="type-price-20 text-status-error">{`¥${props.price}`}</span>
              <span className="type-standard-12 text-tertiary">{props.unit}</span>
              {props.originPrice && <span className="type-strike-12 text-tertiary">{`¥${props.originPrice}`}</span>}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-b border-divider" style={{ paddingBottom: vars.space['10'] }}>
          <span className="type-header-14 text-primary">购买数量</span>
          <QtyDisplay value={props.quantity} />
        </div>

        <div className="flex flex-col" style={{ gap: vars.space['8'] }}>
          <span className="type-header-14 text-primary">商品选择</span>
          <div className="flex flex-col" style={{ gap: vars.space['8'] }}>
            {props.skuOptions.map((opt) => {
              const active = opt.id === selectedSku && !opt.disabled
              return (
                <OptionalPressable
                  key={opt.id}
                  onPress={!opt.disabled && onSelectSku ? () => onSelectSku({ id: opt.id }) : undefined}
                  className={[
                    'relative w-full flex items-center justify-between text-left',
                    opt.disabled ? 'bg-page text-disabled' : active ? 'bg-brand-subtle text-brand cursor-pointer' : 'bg-page text-primary cursor-pointer',
                  ].join(' ')}
                  style={{
                    minHeight: vars.size['44'],
                    borderRadius: vars.radius['8'],
                    paddingLeft: vars.space['12'],
                    paddingRight: vars.space['12'],
                    boxShadow: active ? `inset 0 0 0 ${vars.size['1']} ${vars.color.brand.default}` : undefined,
                    gap: vars.space['8'],
                  }}
                >
                  <span className="type-standard-12 truncate flex-1 min-w-0">{opt.label}</span>
                  <div className="flex shrink-0 items-baseline" style={{ gap: vars.space['6'] }}>
                    {opt.unitHint && <span className="type-standard-10 text-tertiary">{opt.unitHint}</span>}
                    <span className={['type-price-14', opt.disabled ? 'text-disabled' : active ? 'text-brand' : 'text-primary'].join(' ')}>
                      {`¥${opt.price}`}
                    </span>
                  </div>
                  {opt.badge && (
                    <span
                      className="absolute type-standard-9 text-inverse"
                      style={{
                        top: vars.space['1'],
                        right: vars.space['8'],
                        backgroundColor: vars.color.status.error,
                        borderRadius: vars.radius['3'],
                        paddingLeft: vars.space['4'],
                        paddingRight: vars.space['4'],
                      }}
                    >
                      {opt.badge}
                    </span>
                  )}
                </OptionalPressable>
              )
            })}
          </div>
        </div>

        {props.chipGroups.map((group) => (
          <div key={group.title} className="flex flex-col" style={{ gap: vars.space['8'] }}>
            <div className="flex items-baseline" style={{ gap: vars.space['8'] }}>
              <span className="type-header-14 text-primary">{group.title}</span>
              {group.note && <span className="type-standard-11 text-tertiary">{group.note}</span>}
            </div>
            <div className="flex flex-wrap" style={{ gap: vars.space['8'] }}>
              {group.options.map((chip) => (
                <span
                  key={chip.label}
                  className={[
                    'flex items-center justify-center type-standard-12',
                    chip.disabled ? 'bg-page text-disabled' : chip.selected ? 'bg-brand-subtle text-brand' : 'bg-page text-primary',
                  ].join(' ')}
                  style={{
                    height: vars.size['32'],
                    borderRadius: vars.radius['6'],
                    paddingLeft: vars.space['14'],
                    paddingRight: vars.space['14'],
                    boxShadow: chip.selected && !chip.disabled ? `inset 0 0 0 ${vars.size['1']} ${vars.color.brand.default}` : undefined,
                  }}
                >
                  {chip.label}
                </span>
              ))}
            </div>
          </div>
        ))}

        {props.addons.length > 0 && (
          <div className="flex flex-col" style={{ gap: vars.space['8'] }}>
            <span className="type-header-14 text-primary">选择配件</span>
            {props.addons.map((addon) => (
              <div
                key={addon.id}
                className="bg-page flex items-center justify-between"
                style={{ borderRadius: vars.radius['8'], padding: vars.space['8'], gap: vars.space['8'] }}
              >
                <img
                  src={addon.image}
                  alt={addon.title}
                  className="shrink-0 object-cover bg-card"
                  style={{ width: vars.size['44'], height: vars.size['44'], borderRadius: vars.radius['6'] }}
                />
                <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['2'] }}>
                  <span className="type-standard-12 text-primary line-clamp-2">{addon.title}</span>
                  <span className="type-price-14 text-primary">{`¥${addon.price}`}</span>
                </div>
                {addon.minQtyLabel ? (
                  <span
                    className="shrink-0 bg-brand type-standard-11 text-inverse flex items-center justify-center"
                    style={{
                      height: vars.size['28'],
                      borderRadius: vars.radius.full,
                      paddingLeft: vars.space['10'],
                      paddingRight: vars.space['10'],
                    }}
                  >
                    {addon.minQtyLabel}
                  </span>
                ) : addon.qty > 0 ? (
                  <QtyDisplay value={addon.qty} />
                ) : (
                  <CartButton size="medium" />
                )}
              </div>
            ))}
          </div>
        )}

        <OptionalPressable
          onPress={onConfirm && (() => onConfirm())}
          className="w-full flex items-center justify-center text-center bg-brand type-header-16 text-inverse cursor-pointer"
          style={{ height: vars.size['44'], borderRadius: vars.radius.full }}
        >
          {props.confirmText}
        </OptionalPressable>
      </div>
    )
  },
})

export default skuSelectPanelBlock
