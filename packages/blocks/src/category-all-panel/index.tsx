import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { categoryAllPanelDef } from './category-all-panel.contract.js'

export const categoryAllPanelBlock = defineBlock({
  ...categoryAllPanelDef,
  render: (props, ctx) => {
    const onSelect = ctx.handler('select')
    const onCollapse = ctx.handler('collapse')

    return (
      <div
        className="bg-card flex flex-col"
        style={{ paddingLeft: vars.space['12'], paddingRight: vars.space['12'], paddingTop: vars.space['8'], gap: vars.space['16'] }}
      >
        {props.groups.map((group) => (
          <div key={group.title} className="flex flex-col" style={{ gap: vars.space['10'] }}>
            <span className="type-header-14 text-primary">{group.title}</span>
            <div className="grid grid-cols-5" style={{ gap: vars.space['8'] }}>
              {group.items.map((item) => {
                const active = item.id === props.selectedId
                return (
                  <OptionalPressable
                    key={item.id}
                    onPress={onSelect && (() => onSelect({ id: item.id, name: item.name }))}
                    className="flex flex-col items-center text-center cursor-pointer"
                    style={{ minHeight: vars.size['44'], gap: vars.space['4'] }}
                  >
                    <img
                      src={item.icon}
                      alt={item.name}
                      className="object-cover bg-page"
                      style={{
                        width: vars.size['44'],
                        height: vars.size['44'],
                        borderRadius: vars.radius.full,
                        boxShadow: active ? `inset 0 0 0 ${vars.size['2']} ${vars.color.brand.default}` : undefined,
                      }}
                    />
                    <span
                      className={[
                        'type-standard-11 truncate max-w-full',
                        active ? 'bg-brand text-inverse' : 'text-primary',
                      ].join(' ')}
                      style={{
                        borderRadius: vars.radius.full,
                        paddingLeft: vars.space['4'],
                        paddingRight: vars.space['4'],
                      }}
                    >
                      {item.name}
                    </span>
                  </OptionalPressable>
                )
              })}
            </div>
          </div>
        ))}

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

export default categoryAllPanelBlock
