// 组件暗黑模式 D3（docs/superpowers/plans/2026-10-09-dark-mode.md；主会话补充说明 .superpowers/sdd/dark-mode/D3-notes.md 裁定 2、3）：
// 只在暗黑模式下才有颜色的两种图层。颜色都取设计变量（浅色全透明，夜间 16% / 60% 黑，见 packages/tokens 的 color.overlay.*），
// 显示与否由 dark-only.css 的开关决定（与颜色变量同一套主题选择器），不读 JS——浅色模式下不渲染（display: none）。
import { useContext, useLayoutEffect } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { NightDimHostContext } from './night-dim-host.js'
import './dark-only.css'

/**
 * 整屏夜间蒙层这一层本身：铺满最近的定位祖先（设备容器或骨架根节点），层级 z.night-dim（比轻提示还高），黑色 16%（color.overlay.night-dim）。
 * 不接收指针（下面的按钮照样点得到）、aria-hidden、没有内容（不进无障碍树）；浅色下不渲染。
 * 由 DeviceProvider 统一画（有骨架请求时），或在没有 DeviceProvider 时由 NightDim 就地画。
 */
export function NightDimLayer() {
  return <div data-part="night-dim" aria-hidden="true" className="ddmc-dark-only pointer-events-none absolute inset-0 z-night-dim bg-overlay-night-dim" />
}

/**
 * 页面骨架请求整屏夜间蒙层（设计负责人 2026-10-09：16% 黑蒙层由页面骨架统一加；Figma 对照表标题「配色方案(适用于全局叠加16%#000000）」）。
 * 一级页、二级页、半屏面板骨架各放一个：
 * - 在 DeviceProvider 里（页面渲染器 PageView、半屏面板示例）：向设备容器请求，自己不渲染任何节点——设备容器只画一层，
 *   页面骨架与打开的半屏面板同时请求也不会叠成两层；这一层盖在半屏面板与它的遮罩之上，与夜间稿里「全局遮罩」是屏帧最上面的图层一致；
 * - 不在 DeviceProvider 里（骨架示例单独渲染）：就地画一层，铺满骨架根节点（骨架根节点是定位元素）。
 * 组件自己不加这一层（只有页面骨架加）。
 */
export function NightDim() {
  const host = useContext(NightDimHostContext)
  // useLayoutEffect：请求在浏览器绘制之前生效，暗黑模式下第一帧就有蒙层，不闪一下
  useLayoutEffect(() => (host ? host.acquire() : undefined), [host])
  return host ? null : <NightDimLayer />
}

export interface ImageDimProps {
  /** 与底图一致的圆角等（如 `rounded-card`）；位置固定铺满最近的定位祖先 */
  className?: string
}

/**
 * 背景图压暗（Figma 对照表规则「背景图叠加60%的黑色」）：叠在用图片当背景的 <img> 之上、内容之下——放在底图后面、内容前面，
 * 由文档顺序决定层叠（不设层级）。黑色 60%（color.overlay.image-dim），不接收指针、aria-hidden，浅色下不渲染。
 * 只给「背景图」用：商品图、banner、广告位等内容图片不叠（色板对比「商品图片蒙层」夜间 0%）。
 */
export function ImageDim({ className }: ImageDimProps) {
  return (
    <div
      data-part="image-dim"
      aria-hidden="true"
      className={['ddmc-dark-only pointer-events-none absolute inset-0 bg-overlay-image-dim', className].filter(Boolean).join(' ')}
    />
  )
}

/**
 * 背景本身是 CSS 渐变（氛围渐变、渐变页头）时，在它上面多叠一层纯色的压暗：返回新的 `background` / `background-image` 取值。
 * 颜色是 color.overlay.image-dim——浅色全透明（叠了等于没叠，像素不变），夜间黑色 60%。不用额外的元素，也就不改动层叠与布局。
 */
export function withImageDim(background: string): string {
  return `linear-gradient(${vars.color.overlay.imageDim}, ${vars.color.overlay.imageDim}), ${background}`
}
