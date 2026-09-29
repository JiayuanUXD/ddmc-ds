import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Badge, Icon, OptionalPressable } from '@ddmc-ds/ui'
import type { IconName } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { profileOrderBeltDef } from './profile-order-belt.contract.js'

export const profileOrderBeltBlock = defineBlock({
  ...profileOrderBeltDef,
  render: (props, ctx) => {
    const onOrderStatusPress = ctx.handler('orderStatusPress')
    const onAllOrdersPress = ctx.handler('allOrdersPress')

    return (
      <div
        className="bg-card rounded-card flex flex-col"
        style={{
          marginLeft: vars.space['9'],
          marginRight: vars.space['9'],
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
          paddingTop: vars.space['10'],
          paddingBottom: vars.space['10'],
          gap: vars.space['12'],
        }}
      >
        {/* 头部：标题与查看全部 */}
        <div className="flex items-center justify-between">
          <span className="type-header-16 text-primary">{props.title}</span>
          <OptionalPressable
            onPress={onAllOrdersPress}
            className="hit-area-min-y flex items-center cursor-pointer bg-transparent p-0 text-secondary"
            style={{ position: 'relative', gap: vars.space['2'] }}
          >
            <span className="type-standard-12 text-secondary">{props.allOrdersText}</span>
            <Icon name="Right" size={12} />
          </OptionalPressable>
        </div>

        {/* 5项状态横向排列 */}
        <div className="flex items-center justify-around">
          {props.items.map((item) => (
            <OptionalPressable
              key={item.key}
              onPress={onOrderStatusPress && (() => onOrderStatusPress({ key: item.key, label: item.label }))}
              className="hit-area-min flex flex-col items-center cursor-pointer bg-transparent p-0 relative"
              style={{ gap: vars.space['4'] }}
            >
              <div className="relative">
                <Icon name={item.icon as IconName} size={24} className="text-primary" />
                {Boolean(item.badge && item.badge > 0) && (
                  <div className="absolute -top-1 -right-2">
                    <Badge count={item.badge} size="small" />
                  </div>
                )}
              </div>
              <span className="type-standard-12 text-secondary whitespace-nowrap">
                {item.label}
              </span>
            </OptionalPressable>
          ))}
        </div>
      </div>
    )
  },
})

export default profileOrderBeltBlock
