import { useId } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { statusBarMeta } from './status-bar.meta.js'

export type StatusBarTheme = 'light' | 'dark'

export interface StatusBarProps {
  /** 显示的时间文字，默认 "9:41" */
  time?: string
  /** compact为搜索2026参考稿的44px状态栏；默认59px保持原样 */
  density?: 'default' | 'compact'
  /** light=白色图标（适用深色/彩色背景，默认），dark=深色图标（适用白色/浅色背景） */
  theme?: StatusBarTheme
  className?: string
}

// 模拟 iOS 系统状态栏图标（信号/WiFi/电池），不是应用图标，不使用 <Icon>（见 rules.md 的决策说明）。
// 图形与尺寸按设计稿导出（Figma AJikPirZmrpaP59L6Gqhnn 19359:28308：信号 1510:16290、WiFi 1510:16291、电池 1510:16295），
// 只把设计稿里的白色替换成 currentColor 跟随 theme，路径与不透明度保持不变。
function SignalIcon({ color }: { color: string }) {
  return (
    <svg width="18" height="12" viewBox="0 0 18 12" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ color }}>
      <path d="M10 3C10 2.44772 10.4477 2 11 2H12C12.5523 2 13 2.44772 13 3V11C13 11.5523 12.5523 12 12 12H11C10.4477 12 10 11.5523 10 11V3Z" fill="currentColor" />
      <path d="M15 1C15 0.447715 15.4477 0 16 0H17C17.5523 0 18 0.447715 18 1V11C18 11.5523 17.5523 12 17 12H16C15.4477 12 15 11.5523 15 11V1Z" fill="currentColor" />
      <path d="M5 6.5C5 5.94772 5.44772 5.5 6 5.5H7C7.55228 5.5 8 5.94772 8 6.5V11C8 11.5523 7.55228 12 7 12H6C5.44772 12 5 11.5523 5 11V6.5Z" fill="currentColor" />
      <path d="M0 9C0 8.44772 0.447715 8 1 8H2C2.55228 8 3 8.44772 3 9V11C3 11.5523 2.55228 12 2 12H1C0.447715 12 0 11.5523 0 11V9Z" fill="currentColor" />
    </svg>
  )
}

function WifiIcon({ color }: { color: string }) {
  return (
    <svg width="17" height="12" viewBox="0 0 17 12" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ color }}>
      <path
        d="M6.11523 8.9187C7.53496 7.69314 9.61439 7.69328 11.0342 8.9187C11.1056 8.98464 11.1474 9.07822 11.1494 9.17651C11.1514 9.27475 11.1136 9.36939 11.0449 9.43823L8.82129 11.7283C8.75618 11.7955 8.6678 11.8337 8.5752 11.8337C8.48248 11.8337 8.3933 11.7956 8.32812 11.7283L6.10449 9.43823C6.03589 9.36936 5.998 9.27472 6 9.17651C6.00204 9.07822 6.04375 8.98459 6.11523 8.9187ZM3.10938 6.17847C6.16845 3.27387 10.9058 3.27387 13.9648 6.17847C14.0339 6.24657 14.0732 6.34025 14.0742 6.43823C14.0751 6.53611 14.0373 6.63051 13.9697 6.69995L12.6846 8.02515C12.5521 8.16043 12.338 8.16374 12.2021 8.03198C11.1977 7.10356 9.89123 6.58957 8.53613 6.5896C7.18182 6.59017 5.87596 7.10407 4.87207 8.03198C4.7362 8.16373 4.52209 8.1605 4.38965 8.02515L3.10449 6.69995C3.03673 6.63059 2.99917 6.53617 3 6.43823C3.00091 6.34027 3.04038 6.24656 3.10938 6.17847ZM0.107422 3.44214C4.79927 -1.14747 12.2007 -1.14741 16.8926 3.44214C16.9605 3.51033 16.9994 3.60369 17 3.70093C17.0005 3.79802 16.9625 3.8918 16.8955 3.96069L15.6094 5.28589C15.4768 5.42187 15.2616 5.42358 15.127 5.28979C13.3393 3.55503 10.9666 2.58776 8.5 2.58765C6.03337 2.58776 3.66078 3.55502 1.87305 5.28979C1.7385 5.42369 1.52304 5.42204 1.39062 5.28589L0.103516 3.96069C0.036546 3.89177 -0.00049922 3.79799 0 3.70093C0.00062672 3.60369 0.0394563 3.51028 0.107422 3.44214Z"
        fill="currentColor"
      />
    </svg>
  )
}

function BatteryIcon({ color }: { color: string }) {
  // 设计稿的电池描边用了 SVG mask：mask id 必须唯一，同一页面放多个状态栏时不能撞（useId 里的冒号去掉）
  const maskId = `status-bar-battery-mask-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  return (
    <svg width="28" height="13" viewBox="0 0 28 13" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ color }}>
      <mask id={maskId} fill="white">
        <path
          d="M0 4C0 1.79086 1.79086 0 4 0H21C23.2091 0 25 1.79086 25 4V9C25 11.2091 23.2091 13 21 13H4C1.79086 13 0 11.2091 0 9V4Z"
          fillRule="evenodd"
          clipRule="evenodd"
        />
      </mask>
      <path
        opacity="0.35"
        d="M4 13H21C23.2091 13 25 11.2091 25 9V4C25 1.79086 23.2091 0 21 0H4C1.79086 0 0 1.79086 0 4V9C0 11.2091 1.79086 13 4 13Z"
        strokeWidth="2.11017"
        stroke="currentColor"
        mask={`url(#${maskId})`}
      />
      <path opacity="0.4" d="M26 5V9.22034C26.8491 8.86291 27.4012 8.0314 27.4012 7.11017C27.4012 6.18894 26.8491 5.35744 26 5" fill="currentColor" />
      <path d="M2 4C2 2.89543 2.89543 2 4 2H21C22.1046 2 23 2.89543 23 4V9C23 10.1046 22.1046 11 21 11H4C2.89543 11 2 10.1046 2 9V4Z" fill="currentColor" />
    </svg>
  )
}

const markers = componentMarkers(statusBarMeta)

/**
 * iOS 状态栏 mockup：仅用于设计稿还原/预览截图，真实 App 内由系统渲染，不要在业务页面里使用。
 *
 * 按设计稿（Figma AJikPirZmrpaP59L6Gqhnn 19359:28308）还原：宽度固定为参考机型 390（layout.screen.width），
 * 高 59；时间在左侧 1/3 居中，右侧信号/WiFi/电池一组居中、间距 8，图标图形与设计稿一致。
 * 2026-10-28 设计负责人要求去掉灵动岛（黑色圆角背景）：中间只保留设计稿里的 125px 占位间距
 * （status-bar.island-gap），时间与图标位置不变，不放黑色胶囊。外壳内外都不再画胶囊，也不再有差别。
 */
export function StatusBar({ time = '9:41', theme = 'light', density = 'default', className }: StatusBarProps) {
  const color = theme === 'dark' ? vars.color.text.primary : vars.color.text.inverse

  return (
    <div
      {...markers}
      className={['flex items-stretch', className].filter(Boolean).join(' ')}
      style={{ width: vars.layout.screen.width, height: density === 'compact' ? vars.size['44'] : vars.statusBar.height }}
    >
      <div className="flex flex-1 items-center justify-center">
        <span style={{ font: vars.statusBar.timeText, letterSpacing: vars.statusBar.timeTextLetterSpacing, color }}>{time}</span>
      </div>

      <div aria-hidden style={{ width: vars.statusBar.islandGap }} />

      <div className="flex flex-1 items-center justify-center gap-8">
        <SignalIcon color={color} />
        <WifiIcon color={color} />
        <BatteryIcon color={color} />
      </div>
    </div>
  )
}
