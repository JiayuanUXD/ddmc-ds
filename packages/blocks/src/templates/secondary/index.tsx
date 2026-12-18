import type { ReactNode } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { HomeIndicator, NavBar, NightDim, StatusBar, useDeviceScrollLocked, withImageDim } from '@ddmc-ds/ui'
import { defineTemplate } from '../../define.js'
import { secondaryDef } from './secondary.contract.js'

/**
 * Track C（ddmc-ds 仓库 fix-wave.md）：Dialog 打开时锁 `document.body` 挡不住这个模板自己的可滚动
 * 内容区——它是一个独立的滚动上下文，body 的 `overflow:hidden` 不会连带锁住它（见
 * `packages/ui/src/dialog/Dialog.tsx`、`packages/ui/src/device/DeviceProvider.tsx`）。
 * `useDeviceScrollLocked()` 读取"当前是否至少有一个浮层请求了锁定"，读到 true 时把这里的
 * `overflow-y` 从 `auto` 切成 `hidden`。
 *
 * 单独拆成一个函数组件，不直接在 `secondaryTemplate.render`（一个按 `TemplateDef` 约定被当普通
 * 函数调用、而不是当 JSX 组件渲染的函数——文档站/导出/`content/pages` 的示例都直接
 * `secondaryTemplate.render(props, slots, ctx)` 调用，调用点不一定处于某个组件的渲染期间）里调用
 * Hook：Hook 只能在 React 真正把一个函数当组件调用（出现在 JSX 树里被 reconcile）时使用，
 * `render` 本身不满足这个前提，直接在里面调用 `useDeviceScrollLocked()` 会报
 * "Invalid hook call"。包一层真正的组件（`<ScrollableContent>`，以 JSX 元素形式出现在
 * `render` 返回的树里）就满足这个前提——React 在 reconcile 这棵树时会正常把它当组件调用。
 */
function ScrollableContent({ children, indicatorOverlay }: { children?: ReactNode; indicatorOverlay?: boolean }) {
  const scrollLocked = useDeviceScrollLocked()
  return (
    <div data-part="secondary-scroll-content" className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto" style={{ scrollbarWidth: 'none', overflowY: scrollLocked ? 'hidden' : 'auto', paddingBottom: indicatorOverlay ? vars.layout.safeArea.bottom : undefined }}>
      {children}
    </div>
  )
}

/**
 * 渐变页头（接手 T12，Figma AJikPirZmrpaP59L6Gqhnn 提单页帧 25720:188895）：背景层绝对定位在内容最上方（`absolute inset-x-0 top-0`，
 * 高 secondary-template.header-backdrop-height、渐变 secondary-template.header-backdrop，不接收指针），头部与插槽内容用 `relative` 包住——
 * 后出现的定位元素画在上面，所以头部与所有楼层都在背景之上；整个外层在可滚动内容区里，背景随内容一起滚动（与一级页 HeroLayer 同样做法）。
 * 帧里头部（25720:188898：StatusBar 25720:188899 + 标题行 25720:188900）是内容列 Frame 59 的第一项、和卡片一起排版，所以这里也把头部放进内容流，
 * 楼层从标题栏下方开始。标题行在帧里高 44，组件值 `nav-bar.height` 2026-10-28 起也是 44，头部 59 + 44 = 103 与帧一致
 *（治理项 rules.navBarHeightConflict 结案）。
 * 组件暗黑模式 D3：渐变页头是「背景图」，暗黑模式下在渐变上再叠一层 60% 黑（withImageDim，对照表规则「背景图叠加60%的黑色」），
 * 浅色下这一层全透明、像素不变。
 */
function HeaderBackdrop({ header, children, pinHeader }: { header: ReactNode; children?: ReactNode; pinHeader?: boolean }) {
  return (
    <div className="relative">
      <div
        data-part="header-backdrop"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0"
        style={{ height: vars.secondaryTemplate.headerBackdropHeight, backgroundImage: withImageDim(vars.secondaryTemplate.headerBackdrop) }}
      />
      <div className="relative">
        <div data-part="secondary-backdrop-navigation" className={pinHeader ? 'sticky top-0 z-sticky' : undefined} style={pinHeader ? { backgroundImage: withImageDim(vars.secondaryTemplate.headerBackdrop), backgroundSize: '100% ' + vars.secondaryTemplate.headerBackdropHeight } : undefined}>{header}</div>
        {children}
      </div>
    </div>
  )
}

export const secondaryTemplate = defineTemplate({
  ...secondaryDef,
  render: (props, slots, ctx) => {
    const immersive = props.header === 'immersive'
    const backdrop = immersive && props.headerBackdrop === true
    const standard = props.header === 'standard'
    const none = props.header === 'none'
    const onBack = ctx.handler?.('back')
    const onCartPress = ctx.handler?.('cart')
    const onSharePress = ctx.handler?.('share')
    const onServicePress = ctx.handler?.('service')
    const navBar = !none ? (
      <NavBar
        appearance={immersive ? 'immersive' : 'standard'}
        title={props.title}
        showCart={props.showCart}
        badge={props.badge}
        showShare={props.showShare}
        showService={props.showService}
        onBack={onBack ? () => onBack() : undefined}
        onCartPress={onCartPress ? () => onCartPress() : undefined}
        onSharePress={onSharePress ? () => onSharePress() : undefined}
        onServicePress={onServicePress ? () => onServicePress() : undefined}
      />
    ) : null
    return (
      <div
        {...ctx.markers}
        className="relative flex flex-col overflow-hidden bg-page"
        style={{ width: vars.layout.screen.width, height: vars.layout.screen.height }}
      >
        {standard && (
          <div className="shrink-0 bg-card">
            <StatusBar theme="dark" />
            {navBar}
          </div>
        )}
        {slots.header && <div data-part="secondary-fixed-header" className="relative z-sticky shrink-0">{slots.header}</div>}
        <ScrollableContent indicatorOverlay={props.homeIndicatorOverlay}>
          {backdrop ? (
            <HeaderBackdrop
              pinHeader={props.pinHeader}
              header={
                <>
                  <StatusBar theme="light" />
                  {navBar}
                </>
              }
            >
              {slots.content}
            </HeaderBackdrop>
          ) : (
            slots.content
          )}
        </ScrollableContent>
        {immersive && !backdrop && (
          <div className="absolute inset-x-0 top-0 z-sticky">
            {/* 沉浸式页头的可读性保护：顶部 60%→透明的压暗层，盖住状态栏与标题栏（组件值
                secondary-template.header-scrim，无 Figma 出处、待设计负责人确认）。
                有渐变页头（headerBackdrop）时不再叠，那层品牌绿渐变本身已经提供了对比。 */}
            <div
              data-part="header-scrim"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{ backgroundImage: vars.secondaryTemplate.headerScrim }}
            />
            <StatusBar theme="light" />
            {navBar}
          </div>
        )}
        {none && props.showStatusBar !== false && (
          <div className="absolute inset-x-0 top-0 z-sticky pointer-events-none">
            <StatusBar density={props.statusBarDensity} theme={props.statusBarTheme ?? 'light'} />
          </div>
        )}
        {slots.footer && <div data-part="secondary-fixed-footer" className="shrink-0 bg-card">{slots.footer}</div>}
        {/* 横条不传 mode：跟随页面主题（浅色黑条、暗黑模式白条） */}
        <HomeIndicator className={props.homeIndicatorOverlay ? 'pointer-events-none absolute inset-x-0 bottom-0 z-sticky bg-transparent' : slots.footer ? 'shrink-0 bg-card' : 'shrink-0'} />
        {/* 组件暗黑模式 D3：整屏 16% 黑蒙层由页面骨架统一加（放在最后，盖住状态栏到横条）；在 DeviceProvider 里由设备容器统一画一层，浅色下不渲染 */}
        <NightDim />
      </div>
    )
  },
})
