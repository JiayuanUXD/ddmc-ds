import { vars } from '@ddmc-ds/tokens'
import { HomeIndicator, NavBar, StatusBar } from '@ddmc-ds/ui'
import { defineTemplate } from '../../define.js'
import { secondaryDef } from './secondary.contract.js'

export const secondaryTemplate = defineTemplate({
  ...secondaryDef,
  render: (props, slots, ctx) => {
    const immersive = props.header === 'immersive'
    // 不传 onBack：阶段 1 的骨架契约（共享接口 C）没有给模板传 navigate/host 回调，页面配置也没有
    // "返回上一页"这个动作可挂（TemplateDef 本来就没有 events/ctx.emit，只有浮层骨架有
    // ctx.closeOverlay）。曾经用 window.history.back() 冒充一个真正接了线的返回按钮——单文件导出/
    // 预览环境里通常没有可退回的浏览历史，点了也不会有可见效果，是一个看起来能点、其实是空操作的
    // 假交互（P1-R11）。不传 onBack 后 NavBar 自己会把返回图标渲染成不可交互的 span（视觉不变），
    // 等后续阶段真的有"返回"这个页面级动作时再接上（见
    // packages/ui/src/pressable/rules.md 的规则 b）。
    const navBar = (
      <NavBar
        appearance={immersive ? 'immersive' : 'standard'}
        title={props.title}
        showCart={props.showCart}
        cartBadge={props.cartBadge}
        showShare={props.showShare}
      />
    )
    return (
      <div
        {...ctx.markers}
        className="relative flex flex-col overflow-hidden bg-page"
        style={{ width: vars.layout.screen.width, height: vars.layout.screen.height }}
      >
        {!immersive && (
          <div className="shrink-0 bg-card">
            <StatusBar theme="dark" />
            {navBar}
          </div>
        )}
        <div className="flex-1 overflow-x-hidden overflow-y-auto" style={{ scrollbarWidth: 'none' }}>
          {slots.content}
        </div>
        {immersive && (
          <div className="absolute inset-x-0 top-0 z-sticky">
            <StatusBar theme="light" />
            {navBar}
          </div>
        )}
        {slots.footer && <div className="shrink-0 bg-card">{slots.footer}</div>}
        <HomeIndicator />
      </div>
    )
  },
})
