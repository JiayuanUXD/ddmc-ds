import type { ReactNode } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { StatusBar, TabBar, useDeviceScrollLocked } from '@ddmc-ds/ui'
import type { TabBarItemData } from '@ddmc-ds/ui'
import { defineTemplate } from '../../define.js'
import { primaryDef } from './primary.contract.js'

function ScrollableContent({ children }: { children?: ReactNode }) {
  const scrollLocked = useDeviceScrollLocked()
  return (
    <div className="flex-1 overflow-x-hidden overflow-y-auto" style={{ scrollbarWidth: 'none', overflowY: scrollLocked ? 'hidden' : 'auto' }}>
      {children}
    </div>
  )
}

export const primaryTemplate = defineTemplate({
  ...primaryDef,
  render: (props, slots, ctx) => {
    const isImmersive = props.header === 'immersive'
    const isStandard = props.header === 'standard'
    const onTabChange = ctx.handler?.('tabChange')

    const tabItems: TabBarItemData[] = [
      { key: 'home', label: '首页', iconAsset: 'home' },
      { key: 'category', label: '分类', iconAsset: 'category' },
      {
        key: 'cart',
        label: '购物车',
        iconAsset: 'cart',
        badge: props.cartBadge != null ? { count: typeof props.cartBadge === 'number' ? props.cartBadge : Number(props.cartBadge) || 0 } : undefined,
      },
      { key: 'mine', label: '我的', iconAsset: 'mine' },
    ]

    return (
      <div
        {...ctx.markers}
        className="relative flex flex-col overflow-hidden bg-page"
        style={{ width: vars.layout.screen.width, height: vars.layout.screen.height }}
      >
        {isStandard && (
          <div className="shrink-0 bg-card">
            <StatusBar theme={props.statusBarTheme ?? 'dark'} />
          </div>
        )}
        {isImmersive && (
          <div className="absolute inset-x-0 top-0 z-sticky pointer-events-none">
            <StatusBar theme={props.statusBarTheme ?? 'dark'} />
          </div>
        )}
        <ScrollableContent>
          {slots?.content}
        </ScrollableContent>
        {slots?.footer && <div className="shrink-0">{slots.footer}</div>}
        {props.showTabBar !== false && (
          <div className="shrink-0">
            <TabBar
              items={tabItems}
              value={props.activeTab ?? 'home'}
              onChange={onTabChange ? (payload) => onTabChange(payload) : undefined}
              showHomeIndicator={true}
            />
          </div>
        )}
      </div>
    )
  },
})

export default primaryTemplate
