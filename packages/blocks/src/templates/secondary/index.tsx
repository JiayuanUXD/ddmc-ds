import type { ReactNode } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { HomeIndicator, NavBar, StatusBar, useDeviceScrollLocked } from '@ddmc-ds/ui'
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
function ScrollableContent({ children }: { children?: ReactNode }) {
  const scrollLocked = useDeviceScrollLocked()
  return (
    <div className="flex-1 overflow-x-hidden overflow-y-auto" style={{ scrollbarWidth: 'none', overflowY: scrollLocked ? 'hidden' : 'auto' }}>
      {children}
    </div>
  )
}

export const secondaryTemplate = defineTemplate({
  ...secondaryDef,
  render: (props, slots, ctx) => {
    const immersive = props.header === 'immersive'
    const standard = props.header === 'standard'
    const none = props.header === 'none'
    // 不传 onBack：阶段 1 的骨架契约（共享接口 C）没有给模板传 navigate/host 回调，页面配置也没有
    // "返回上一页"这个动作可挂（TemplateDef 本来就没有 events/ctx.emit，只有浮层骨架有
    // ctx.closeOverlay）。曾经用 window.history.back() 冒充一个真正接了线的返回按钮——单文件导出/
    // 预览环境里通常没有可退回的浏览历史，点了也不会有可见效果，是一个看起来能点、其实是空操作的
    // 假交互（P1-R11）。不传 onBack 后 NavBar 自己会把返回图标渲染成不可交互的 span（视觉不变），
    // 等后续阶段真的有"返回"这个页面级动作时再接上（见
    // packages/ui/src/pressable/rules.md 的规则 b）。
    const navBar = !none ? (
      <NavBar
        appearance={immersive ? 'immersive' : 'standard'}
        title={props.title}
        showCart={props.showCart}
        badge={props.badge}
        showShare={props.showShare}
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
        <ScrollableContent>{slots.content}</ScrollableContent>
        {immersive && (
          <div className="absolute inset-x-0 top-0 z-sticky">
            <StatusBar theme="light" />
            {navBar}
          </div>
        )}
        {none && (
          <div className="absolute inset-x-0 top-0 z-sticky pointer-events-none">
            <StatusBar theme="light" />
          </div>
        )}
        {slots.footer && <div className="shrink-0 bg-card">{slots.footer}</div>}
        <HomeIndicator />
      </div>
    )
  },
})
