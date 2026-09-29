import type { ReactNode } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { StatusBar, TabBar, useDeviceScrollLocked } from '@ddmc-ds/ui'
import type { TabBarItemData } from '@ddmc-ds/ui'
import { defineTemplate } from '../../define.js'
import { primaryDef } from './primary.contract.js'

/** 内容区容器：`scrollContent` 为 true（默认）时是一个整体滚动容器；为 false 时只做
 * `flex-1 overflow-hidden` 的等高容器，把滚动交给内容里的楼层自己管（分类页就是这种：
 * 头部固定、左右两栏各自独立滚动，见 primary.contract.ts 的 `scrollContent` 说明）。 */
function ContentArea({ scrollable, children }: { scrollable: boolean; children?: ReactNode }) {
  const scrollLocked = useDeviceScrollLocked()
  if (!scrollable) {
    return <div className="flex-1 flex flex-col overflow-hidden min-h-0">{children}</div>
  }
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

    // ddds 默认布局是 **5 个 tab**，中间那个是 AI 广告位（`displayType: '全图片'`）：
    // `['首页', '分类', '吃什么', '购物车', '我的']`（ddds `src/components/底部导航/底部导航.tsx:9-10`
    // 与本仓库 `tab-bar/assets/icon-asset-keys.ts` 的 6 个资产键）。阶段 4–5 修复波 Track 5（评审 I4）
    // 之前这里只渲染了 4 个，把中间的 AI 位漏掉了。
    const tabItems: TabBarItemData[] = [
      { key: 'home', label: '首页', iconAsset: 'home' },
      { key: 'category', label: '分类', iconAsset: 'category' },
      { key: 'eat', label: '吃什么', variant: 'ai' },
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
        <ContentArea scrollable={props.scrollContent !== false}>
          {slots?.content}
        </ContentArea>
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
