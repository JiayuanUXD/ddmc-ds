import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { addressSelectSheetDef } from './address-select-sheet.contract.js'

export const addressSelectSheetBlock = defineBlock({
  ...addressSelectSheetDef,
  render: (props, ctx) => {
    const selectedId = props.selectedId
    const onSelect = ctx.handler('select')
    const onEdit = ctx.handler('edit')
    const onAddPress = ctx.handler('addPress')

    const inRange = props.items.filter((i) => i.inRange)
    const outRange = props.items.filter((i) => !i.inRange)

    const renderCard = (item: (typeof props.items)[number]) => {
      const selected = item.inRange && item.id === selectedId
      return (
        <div
          key={item.id}
          className="bg-card flex items-start justify-between"
          style={{
            borderRadius: vars.radius.card,
            padding: vars.space['12'],
            gap: vars.space['8'],
            opacity: item.inRange ? undefined : vars.opacity.disabled,
          }}
        >
          <OptionalPressable
            onPress={item.inRange && onSelect ? () => onSelect({ id: item.id }) : undefined}
            className="flex flex-1 min-w-0 items-start text-left cursor-pointer"
            style={{ gap: vars.space['10'], minHeight: vars.size['44'] }}
          >
            <span
              className={['flex shrink-0 items-center justify-center', selected ? 'bg-brand' : 'bg-card'].join(' ')}
              style={{
                width: vars.size['18'],
                height: vars.size['18'],
                marginTop: vars.space['2'],
                borderRadius: vars.radius.full,
                boxShadow: selected ? undefined : `inset 0 0 0 ${vars.size['1']} ${vars.color.border.button}`,
              }}
            >
              {selected && <Icon name="Check 1" size={12} className="icon-inverse" />}
            </span>

            <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['6'] }}>
              <div className="flex flex-wrap items-center" style={{ gap: vars.space['4'] }}>
                {item.tags.map((tag) => (
                  <span
                    key={tag}
                    className={[
                      'type-standard-10',
                      !item.inRange
                        ? 'bg-page text-tertiary'
                        : tag === '默认'
                          ? 'bg-brand text-inverse'
                          : tag === '常用'
                            ? 'bg-status-warning-subtle text-primary'
                            : 'bg-brand-subtle text-brand',
                    ].join(' ')}
                    style={{
                      borderRadius: vars.radius['3'],
                      paddingLeft: vars.space['4'],
                      paddingRight: vars.space['4'],
                    }}
                  >
                    {tag}
                  </span>
                ))}
                <span className="type-header-14 text-primary">{item.address}</span>
              </div>

              <span className="type-standard-12 text-secondary">{item.contact}</span>

              {item.remarks.length > 0 && (
                <div className="flex flex-wrap items-center border-t border-divider" style={{ paddingTop: vars.space['6'], gap: vars.space['4'] }}>
                  <span className="type-standard-11 text-secondary">备注</span>
                  {item.remarks.map((r) => (
                    <span
                      key={r}
                      className="bg-page type-standard-11 text-secondary truncate"
                      style={{
                        borderRadius: vars.radius['3'],
                        paddingLeft: vars.space['6'],
                        paddingRight: vars.space['6'],
                        paddingTop: vars.space['2'],
                        paddingBottom: vars.space['2'],
                      }}
                    >
                      {r}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </OptionalPressable>

          <OptionalPressable
            aria-label={`编辑${item.address}`}
            onPress={onEdit && (() => onEdit({ id: item.id }))}
            className="flex shrink-0 items-center justify-center text-center cursor-pointer"
            style={{ width: vars.size['44'], height: vars.size['44'] }}
          >
            <Icon name="Edit 1" size={16} className="icon-tertiary" />
          </OptionalPressable>
        </div>
      )
    }

    return (
      <div className="bg-page flex flex-col" style={{ padding: vars.space['12'], gap: vars.space['10'] }}>
        {inRange.map(renderCard)}

        {outRange.length > 0 && (
          <div className="flex flex-col" style={{ gap: vars.space['8'], paddingTop: vars.space['4'] }}>
            <span className="type-standard-12 text-tertiary">以下地址不在服务范围</span>
            {outRange.map(renderCard)}
          </div>
        )}

        <OptionalPressable
          onPress={onAddPress && (() => onAddPress())}
          className="w-full flex items-center justify-center text-center bg-brand type-header-16 text-inverse cursor-pointer"
          style={{ height: vars.size['44'], borderRadius: vars.radius.full, gap: vars.space['4'] }}
        >
          <Icon name="Plus" size={16} className="icon-inverse" />
          <span>{props.addButtonText}</span>
        </OptionalPressable>
      </div>
    )
  },
})

export default addressSelectSheetBlock
