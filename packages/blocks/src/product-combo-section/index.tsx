import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { productComboSectionDef } from './product-combo-section.contract.js'

export const productComboSectionBlock = defineBlock({
  ...productComboSectionDef,
  render: (props, ctx) => {
    const mode = props.mode
    const onSwitchMode = ctx.handler('switchMode')
    const onAddCombo = ctx.handler('addCombo')

    return (
      <div className="bg-card flex flex-col" style={{ borderRadius: vars.radius.card, overflow: 'hidden' }}>
        <div className="grid grid-cols-2 bg-status-error-subtle">
          <OptionalPressable
            onPress={onSwitchMode && (() => onSwitchMode({ mode: 'single' }))}
            className={[
              'flex items-center justify-center text-center type-header-14 cursor-pointer',
              mode === 'single' ? 'bg-card text-primary' : 'text-secondary',
            ].join(' ')}
            style={{ height: vars.size['44'] }}
          >
            单品购买
          </OptionalPressable>

          <OptionalPressable
            onPress={onSwitchMode && (() => onSwitchMode({ mode: 'combo' }))}
            className={[
              'flex items-center justify-center text-center type-header-14 cursor-pointer',
              mode === 'combo' ? 'bg-card text-primary' : 'text-secondary',
            ].join(' ')}
            style={{ height: vars.size['44'], gap: vars.space['6'] }}
          >
            <span>搭配购买</span>
            <span
              className="type-standard-10 text-inverse"
              style={{
                backgroundColor: vars.color.status.error,
                borderRadius: vars.radius['3'],
                paddingLeft: vars.space['4'],
                paddingRight: vars.space['4'],
              }}
            >
              {props.comboBadge}
            </span>
          </OptionalPressable>
        </div>

        {mode === 'single' ? (
          <div className="flex flex-col" style={{ padding: vars.space['14'], gap: vars.space['10'] }}>
            <div className="flex items-baseline" style={{ gap: vars.space['4'] }}>
              <span className="type-price-24 text-status-error">{`¥${props.price}`}</span>
              <span className="type-standard-12 text-tertiary">/份</span>
            </div>

            <div className="flex items-center" style={{ gap: vars.space['6'] }}>
              <span
                className="shrink-0 type-standard-10 text-inverse"
                style={{
                  backgroundColor: vars.color.status.error,
                  borderRadius: vars.radius['3'],
                  paddingLeft: vars.space['4'],
                  paddingRight: vars.space['4'],
                }}
              >
                疯抢
              </span>
              <span className="type-header-16 text-primary truncate">{props.title}</span>
            </div>

            <p className="type-standard-12 text-secondary m-0">{props.description}</p>

            <div className="flex items-center" style={{ gap: vars.space['6'] }}>
              <span
                className="inline-flex items-center bg-page type-standard-12 text-primary"
                style={{
                  borderRadius: vars.radius['6'],
                  paddingLeft: vars.space['8'],
                  paddingRight: vars.space['8'],
                  paddingTop: vars.space['4'],
                  paddingBottom: vars.space['4'],
                  gap: vars.space['4'],
                }}
              >
                <Icon name="Calendar" size={12} className="icon-secondary" />
                <span>{props.productionDate}</span>
                <Icon name="Right 2" size={12} className="icon-tertiary" />
              </span>
            </div>

            {props.specs.length > 0 && (
              <div className="grid grid-cols-3 bg-page" style={{ borderRadius: vars.radius['8'], padding: vars.space['10'], gap: vars.space['8'] }}>
                {props.specs.map((spec, idx) => (
                  <div key={idx} className="flex flex-col" style={{ gap: vars.space['2'] }}>
                    <span className={['type-header-12 truncate', idx === 0 ? 'text-brand' : 'text-primary'].join(' ')}>
                      {spec.value}
                    </span>
                    <span className="type-standard-10 text-tertiary truncate">{spec.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col" style={{ padding: vars.space['12'], gap: vars.space['10'] }}>
            <div
              className="bg-page flex items-center"
              style={{ borderRadius: vars.radius['6'], padding: vars.space['8'] }}
            >
              <span className="type-standard-12 text-primary">{props.comboTip}</span>
            </div>

            <div className="flex flex-col" style={{ gap: vars.space['10'] }}>
              {props.comboItems.map((item) => (
                <div key={item.id} className="flex items-center" style={{ gap: vars.space['8'] }}>
                  <span
                    className={[
                      'flex shrink-0 items-center justify-center',
                      item.checked ? 'bg-brand' : 'bg-card',
                    ].join(' ')}
                    style={{
                      width: vars.size['18'],
                      height: vars.size['18'],
                      borderRadius: vars.radius.full,
                      boxShadow: item.checked ? undefined : `inset 0 0 0 ${vars.size['1']} ${vars.color.border.button}`,
                    }}
                  >
                    {item.checked && <Icon name="Check 1" size={12} className="icon-inverse" />}
                  </span>

                  <img
                    src={item.image}
                    alt={item.title}
                    className="shrink-0 object-cover bg-page"
                    style={{ width: vars.size['72'], height: vars.size['72'], borderRadius: vars.radius['8'] }}
                  />

                  <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['4'] }}>
                    <div className="flex items-center" style={{ gap: vars.space['4'] }}>
                      {item.tag && <span className="type-header-12 text-brand shrink-0">{item.tag}</span>}
                      <span className="type-header-14 text-primary truncate">{item.title}</span>
                    </div>
                    {item.benefit && <span className="type-standard-11 text-tertiary truncate">{item.benefit}</span>}
                    {item.sales && <span className="type-standard-10 text-tertiary truncate">{item.sales}</span>}
                    <div className="flex items-center justify-between">
                      <span className="type-price-16 text-status-error">{`¥${item.price}`}</span>
                      <div className="flex items-center" style={{ gap: vars.space['6'] }}>
                        <span
                          className="flex items-center justify-center bg-page"
                          style={{ width: vars.size['24'], height: vars.size['24'], borderRadius: vars.radius.full }}
                        >
                          <Icon name="Minus" size={12} className="icon-secondary" />
                        </span>
                        <span className="type-header-12 text-primary">{item.checked ? 1 : 0}</span>
                        <span
                          className="flex items-center justify-center bg-brand"
                          style={{ width: vars.size['24'], height: vars.size['24'], borderRadius: vars.radius.full }}
                        >
                          <Icon name="Plus" size={12} className="icon-inverse" />
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-divider" style={{ paddingTop: vars.space['10'], gap: vars.space['8'] }}>
              <span className="type-standard-12 text-status-error truncate flex-1 min-w-0">{props.summaryText}</span>
              <OptionalPressable
                onPress={onAddCombo && (() => onAddCombo())}
                className="flex shrink-0 items-center justify-center bg-brand type-header-14 text-inverse cursor-pointer"
                style={{
                  height: vars.size['44'],
                  borderRadius: vars.radius.full,
                  paddingLeft: vars.space['16'],
                  paddingRight: vars.space['16'],
                }}
              >
                {props.ctaText}
              </OptionalPressable>
            </div>
          </div>
        )}
      </div>
    )
  },
})

export default productComboSectionBlock
