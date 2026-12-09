import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { categoryL3ExpandedDef } from './category-l3-expanded.contract.js'

export const categoryL3ExpandedBlock = defineBlock({
  ...categoryL3ExpandedDef,
  render: (props, ctx) => {
    const onSelect = ctx.handler('select')
    const onCollapse = ctx.handler('collapse')

    return (
      <div
        className="bg-card flex flex-col"
        style={{ paddingLeft: vars.space['12'], paddingRight: vars.space['12'], paddingTop: vars.space['8'], gap: vars.space['12'] }}
      >
        <div className="grid grid-cols-3" style={{ gap: vars.space['8'] }}>
          {props.tags.map((tag) => {
            const active = tag === props.selectedTag
            return (
              <OptionalPressable
                key={tag}
                onPress={onSelect && (() => onSelect({ tag }))}
                className={[
                  'flex items-center justify-center text-center type-standard-12 cursor-pointer truncate',
                  active ? 'bg-brand-subtle text-brand' : 'bg-page text-primary',
                ].join(' ')}
                style={{
                  height: vars.size['44'],
                  borderRadius: vars.radius['6'],
                  paddingLeft: vars.space['8'],
                  paddingRight: vars.space['8'],
                }}
              >
                {tag}
              </OptionalPressable>
            )
          })}
        </div>

        <OptionalPressable
          onPress={onCollapse && (() => onCollapse())}
          className="w-full flex items-center justify-center text-center border-t border-divider type-standard-12 text-secondary cursor-pointer"
          style={{ height: vars.size['44'], gap: vars.space['4'] }}
        >
          <span>点击收起</span>
          <Icon name="Up 2" size={12} className="icon-secondary" />
        </OptionalPressable>
      </div>
    )
  },
})

export default categoryL3ExpandedBlock
