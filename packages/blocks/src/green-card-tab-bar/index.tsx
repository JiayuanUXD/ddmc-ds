import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { greenCardTabBarDef } from './green-card-tab-bar.contract.js'

const TABS = [
  { key: 'home' as const, label: '绿卡首页', icon: 'Home' as const },
  { key: 'price' as const, label: '专享价', icon: 'Vip' as const },
  { key: 'bill' as const, label: '省钱账单', icon: 'Receipt' as const },
  { key: 'mine' as const, label: '我的绿卡', icon: 'User' as const },
]

export const greenCardTabBarBlock = defineBlock({
  ...greenCardTabBarDef,
  render: (props, ctx) => {
    const onTabChange = ctx.handler('tabChange')

    return (
      <div
        className="bg-card grid grid-cols-4"
        style={{
          borderTop: `${vars.size['1']} solid ${vars.color.border.divider}`,
          paddingTop: vars.space['6'],
          paddingBottom: vars.space['6'],
        }}
      >
        {TABS.map((tab) => {
          const active = tab.key === props.activeTab
          return (
            <OptionalPressable
              key={tab.key}
              onPress={onTabChange && (() => onTabChange({ tab: tab.key }))}
              className="flex flex-col items-center justify-center text-center cursor-pointer"
              style={{
                minHeight: vars.size['44'],
                gap: vars.space['3'],
                color: active ? vars.color.member.gold : vars.color.text.primary,
              }}
            >
              <Icon name={tab.icon} size={24} />
              <span className="type-standard-10">{tab.label}</span>
            </OptionalPressable>
          )
        })}
      </div>
    )
  },
})

export default greenCardTabBarBlock
