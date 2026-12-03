import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { reviewFilterHeaderDef } from './review-filter-header.contract.js'

export const reviewFilterHeaderBlock = defineBlock({
  ...reviewFilterHeaderDef,
  render: (props, ctx) => {
    const onBack = ctx.handler('back')
    const onFilterChange = ctx.handler('filterChange')

    return (
      <div className="bg-card flex flex-col" style={{ paddingTop: vars.statusBar.height }}>
        <div
          className="flex items-center justify-between"
          style={{
            height: vars.size['44'],
            paddingLeft: vars.space['3'],
            paddingRight: vars.space['3'],
          }}
        >
          <OptionalPressable
            aria-label="返回"
            onPress={onBack && (() => onBack())}
            className="flex shrink-0 items-center justify-center text-center cursor-pointer"
            style={{ width: vars.size['44'], height: vars.size['44'] }}
          >
            <Icon name="Left 2" size={24} className="icon-primary" />
          </OptionalPressable>

          <span className="type-header-16 text-primary">{props.title}</span>

          <div aria-hidden="true" style={{ width: vars.size['44'], height: vars.size['44'] }} />
        </div>

        <div
          className="flex flex-wrap items-center"
          style={{
            paddingLeft: vars.space['12'],
            paddingRight: vars.space['12'],
            paddingTop: vars.space['8'],
            paddingBottom: vars.space['12'],
            columnGap: vars.space['8'],
            rowGap: vars.space['18'],
          }}
        >
          {props.filters.map((tag) => {
            const selected = tag.id === props.activeFilter
            return (
              <OptionalPressable
                key={tag.id}
                onPress={onFilterChange && (() => onFilterChange({ id: tag.id }))}
                className={`hit-area-min-y relative flex items-center justify-center text-center cursor-pointer ${
                  selected ? 'bg-brand-subtle text-brand type-header-12' : 'bg-page text-primary type-standard-12'
                }`}
                style={{
                  minWidth: vars.size['44'],
                  borderRadius: vars.radius.full,
                  boxShadow: selected ? `inset 0 0 0 ${vars.size['1']} ${vars.color.brand.default}` : undefined,
                  paddingLeft: vars.space['12'],
                  paddingRight: vars.space['12'],
                  paddingTop: vars.space['6'],
                  paddingBottom: vars.space['6'],
                  gap: vars.space['4'],
                }}
              >
                <span>{tag.label}</span>
                {tag.count && (
                  <span className={selected ? 'text-brand' : 'text-tertiary'}>{tag.count}</span>
                )}
              </OptionalPressable>
            )
          })}
        </div>
      </div>
    )
  },
})

export default reviewFilterHeaderBlock
