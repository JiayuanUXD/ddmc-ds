import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { deliveryTimeSheetDef } from './delivery-time-sheet.contract.js'

export const deliveryTimeSheetBlock = defineBlock({
  ...deliveryTimeSheetDef,
  render: (props, ctx) => {
    const dayId = props.selectedDayId
    const slotId = props.selectedSlotId
    const onSelect = ctx.handler('select')

    const currentDay = props.days.find((d) => d.id === dayId) ?? props.days[0]

    return (
      <div className="bg-card flex border-t border-divider">
        <div
          className="bg-page flex shrink-0 flex-col"
          style={{ width: vars.tabs.verticalRailWidth }}
        >
          {props.days.map((day) => {
            const active = day.id === currentDay?.id
            return (
              <div
                key={day.id}
                className={[
                  'flex items-center justify-center text-center',
                  active ? 'bg-card type-header-14 text-brand' : 'type-standard-12 text-secondary',
                ].join(' ')}
                style={{
                  minHeight: vars.size['44'],
                  paddingLeft: vars.space['6'],
                  paddingRight: vars.space['6'],
                }}
              >
                {day.label}
              </div>
            )
          })}
        </div>

        <div className="flex flex-1 min-w-0 flex-col" style={{ paddingLeft: vars.space['14'], paddingRight: vars.space['14'] }}>
          {(currentDay?.slots ?? []).map((slot) => {
            const active = slot.id === slotId && !slot.disabled
            return (
              <OptionalPressable
                key={slot.id}
                onPress={
                  !slot.disabled && onSelect
                    ? () => onSelect({ dayId: currentDay!.id, slotId: slot.id, label: slot.label })
                    : undefined
                }
                className={[
                  'w-full flex items-center justify-between text-left border-b border-divider',
                  slot.disabled ? 'text-disabled' : 'cursor-pointer',
                ].join(' ')}
                style={{
                  minHeight: vars.size['44'],
                  paddingTop: vars.space['10'],
                  paddingBottom: vars.space['10'],
                  gap: vars.space['8'],
                }}
              >
                <div className="flex flex-col" style={{ gap: vars.space['2'] }}>
                  <span
                    className={
                      slot.disabled
                        ? 'type-standard-14 text-disabled'
                        : active
                          ? 'type-header-14 text-brand'
                          : 'type-standard-14 text-primary'
                    }
                  >
                    {slot.label}
                  </span>
                  {slot.disabledNote && <span className="type-standard-11 text-disabled">{slot.disabledNote}</span>}
                </div>
                {active && <Icon name="Check 1" size={16} className="icon-brand" />}
              </OptionalPressable>
            )
          })}
        </div>
      </div>
    )
  },
})

export default deliveryTimeSheetBlock
