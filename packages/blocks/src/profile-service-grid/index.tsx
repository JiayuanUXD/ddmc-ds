import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon } from '@ddmc-ds/ui'
import type { IconName } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { profileServiceGridDef } from './profile-service-grid.contract.js'

export const profileServiceGridBlock = defineBlock({
  ...profileServiceGridDef,
  render: (props, ctx) => {
    const onItemPress = ctx.handler('itemPress')

    return (
      <div
        className="bg-card rounded-card flex flex-col"
        style={{
          marginLeft: vars.space['9'],
          marginRight: vars.space['9'],
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
          paddingTop: vars.space['10'],
          paddingBottom: vars.space['12'],
          gap: vars.space['12'],
        }}
      >
        {/* 标题 */}
        <div className="flex items-center justify-between">
          <span className="type-header-16 text-primary">{props.title}</span>
        </div>

        {/* 九宫格 / 4 列布局 */}
        <div
          className="grid grid-cols-4"
          style={{
            rowGap: vars.space['16'],
            columnGap: vars.space['8'],
          }}
        >
          {props.items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={
                onItemPress
                  ? () => onItemPress({ id: item.id, label: item.label })
                  : undefined
              }
              className="flex flex-col items-center justify-center cursor-pointer border-none bg-transparent p-0"
              style={{ gap: vars.space['4'] }}
            >
              <Icon name={item.icon as IconName} size={24} className="text-primary" />
              <span className="type-standard-12 text-secondary whitespace-nowrap">
                {item.label}
              </span>
              {item.subLabel && (
                <span className="type-standard-10 text-price whitespace-nowrap">
                  {item.subLabel}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    )
  },
})

export default profileServiceGridBlock
