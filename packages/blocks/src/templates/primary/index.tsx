import { CartSessionProvider, useCartSession } from '../../cart-session.js'
import type { ReactNode } from 'react'
import type { z } from 'zod'
import type { primaryProps } from './primary.contract.js'
import type { TemplateContext } from '../../define.js'
import type { TemplateMarkers } from '../../define.js'
import { vars } from '@ddmc-ds/tokens'
import { ImageDim, NightDim, StatusBar, TabBar, useDeviceScrollLocked } from '@ddmc-ds/ui'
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
    <div data-part="primary-scroll-content" className="flex-1 overflow-x-hidden overflow-y-auto" style={{ scrollbarWidth: 'none', overflowY: scrollLocked ? 'hidden' : 'auto' }}>
      {children}
    </div>
  )
}

/**
 * 首页头图（接手 T8，复验收重要-8、§3 C2；Figma AJikPirZmrpaP59L6Gqhnn 19356:26329）：头图层绝对定位在内容最上方
 * （`absolute inset-x-0 top-0`，图片 + 黑色渐变遮罩，不接收指针），插槽内容用 `relative` 包住——后出现的定位元素画在上面，
 * 所以所有楼层都在头图之上，不需要负 z-index；整个外层在可滚动内容区里，头图随内容一起滚动。
 * 组件暗黑模式 D3：头图是「背景图」，暗黑模式下在头图与遮罩之上再叠一层 60% 黑（ImageDim，对照表规则「背景图叠加60%的黑色」，
 * 首页夜间帧「背景图」上的蒙版同为 60%），浅色下不渲染。
 */
function HeroLayer({ image, scrollable, children }: { image: string; scrollable: boolean; children?: ReactNode }) {
  const fill = scrollable ? '' : ' flex flex-1 flex-col min-h-0'
  return (
    <div className={`relative${fill}`}>
      <div data-part="hero-background" className="pointer-events-none absolute inset-x-0 top-0" aria-hidden="true" style={{ height: vars.primaryTemplate.heroHeight }}>
        <img src={image} alt="" className="block h-full w-full object-cover" style={{ objectPosition: 'center top' }} />
        <div className="absolute inset-0" style={{ background: vars.primaryTemplate.heroMask }} />
        <ImageDim />
      </div>
      <div className={`relative${fill}`}>{children}</div>
    </div>
  )
}

/** Tab 标识 → 目标页面（整体评审 I-1）：有页面的写 content/pages/ 下的页面 id，AI 位没有页面写中文页名 */
const TAB_PAGES: Record<string, string> = { home: 'home', category: 'category', eat: '吃什么', cart: 'cart', mine: 'profile', store: 'supermarket' }

export const primaryTemplate = defineTemplate({
  ...primaryDef,
  render: (props, slots, ctx) => props.interactiveCart ? <CartSessionProvider><PrimaryContent props={props} slots={slots} ctx={ctx}/></CartSessionProvider> : <PrimaryContent props={props} slots={slots} ctx={ctx}/>,
})

function PrimaryContent({props,slots,ctx}:{props:z.infer<typeof primaryProps>;slots:Record<string,ReactNode>;ctx:TemplateContext<NonNullable<typeof primaryDef.events>> & {markers:TemplateMarkers}}) {
 const session=useCartSession()

    const isImmersive = props.header === 'immersive'
    const isStandard = props.header === 'standard'
    const onTabChange = ctx.handler?.('tabChange')

    // 底部导航固定 **5 个 tab**：`['首页', '分类', '吃什么', '购物车', '我的']`，全部走
    // `iconAsset` 精确复刻路径（设计负责人 2026-10-27 决定：底部导航统一用精确复刻版本，五个 tab 的
    // 选中/未选中都用原始分层图，不再用通用线性图标；中间的「吃什么」也不再是 AI 广告位——`variant:'ai'`
    // 仍保留在 TabBar 组件能力里，只是五个一级页默认不再使用）。
    const tabItems: TabBarItemData[] = [
      { key: 'home', label: '首页', iconAsset: 'home' },
      { key: 'category', label: '分类', iconAsset: 'category' },
      props.middleTab === 'store' ? { key: 'store', label: '叮咚便利', iconAsset: 'store' } : { key: 'eat', label: '吃什么', iconAsset: 'eat' },
      {
        key: 'cart',
        label: '购物车',
        iconAsset: 'cart',
        // 接手 T4（CONVENTIONS §7）：badge 已是 Badge 数据形状，原样交给 TabBar（原来 cartBadge 是 number | string，要在这里换算）
        badge: session ? {count:Object.values(session.lines).filter(line=>!line.gift&&line.available!==false).reduce((sum,line)=>sum+(session.quantities[line.id]??line.quantity),0)} : props.badge,
      },
      { key: 'mine', label: '我的', iconAsset: 'mine' },
    ]

    return (
      <div
        {...ctx.markers}
        className="relative flex flex-col overflow-hidden bg-page"
        style={{ width: vars.layout.screen.width, height: vars.layout.screen.height }}
      >
        {props.pageBackgroundImage&&(
          <div data-part="page-background" className="absolute inset-x-0 top-0 pointer-events-none" aria-hidden>
            <img src={props.pageBackgroundImage} alt="" className="block w-full h-auto"/>
            <ImageDim/>
            {props.pageBackgroundFade&&<div className="absolute inset-x-0 bottom-0 h-1/2" style={{background:`linear-gradient(to bottom, transparent, ${vars.color.bg.page})`}}/>}
          </div>
        )}
        <div className="relative flex flex-col flex-1 min-h-0">
        {isStandard && (
          <div data-part="primary-status-bar" className={`shrink-0${props.pageBackgroundImage?'':' bg-card'}`}>
            <StatusBar theme={props.statusBarTheme ?? 'dark'} />
          </div>
        )}
        {isImmersive && (
          <div className="absolute inset-x-0 top-0 z-sticky pointer-events-none">
            <StatusBar theme={props.statusBarTheme ?? 'dark'} />
          </div>
        )}
        <ContentArea scrollable={props.scrollContent !== false}>
          {props.heroImage ? (
            <HeroLayer image={props.heroImage} scrollable={props.scrollContent !== false}>
              {slots?.content}
            </HeroLayer>
          ) : (
            slots?.content
          )}
        </ContentArea>
        {slots?.footer && <div className="shrink-0">{slots.footer}</div>}
        {props.showTabBar !== false && (
          <div data-part="primary-tab-bar" className="shrink-0">
            <TabBar
              items={tabItems}
              value={props.activeTab ?? 'home'}
              onChange={
                onTabChange
                  ? ({ key }) => {
                      // 点当前已选中的 Tab 不发事件：已经在这一页，不提示跳转（整体评审 I-1）
                      if (key === (props.activeTab ?? 'home')) return
                      onTabChange({ key, page: TAB_PAGES[key] ?? key })
                    }
                  : undefined
              }
              showHomeIndicator={true}
            />
          </div>
        )}
        {/* 组件暗黑模式 D3：整屏 16% 黑蒙层由页面骨架统一加（放在最后，盖住状态栏到横条）；在 DeviceProvider 里由设备容器统一画一层，浅色下不渲染 */}
        </div>
        <NightDim />
      </div>
    )
}
