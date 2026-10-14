import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { useInDeviceShell } from '../device/in-device-shell.js'
import { statusBarMeta } from './status-bar.meta.js'

export type StatusBarTheme = 'light' | 'dark'

export interface StatusBarProps {
  /** 显示的时间文字，默认 "9:41" */
  time?: string
  /** light=白色图标（适用深色/彩色背景，默认），dark=深色图标（适用白色/浅色背景） */
  theme?: StatusBarTheme
  className?: string
}

// 模拟 iOS 系统状态栏图标（信号/WiFi/电池），不是应用图标，不使用 <Icon>（见 rules.md 的决策说明）。
// 内部坐标均为 SVG 无单位数值，原样保留。
function SignalIcon({ color }: { color: string }) {
  return (
    <svg width="17" height="12" viewBox="0 0 17 12" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="9" width="3" height="3" rx="1" fill={color} />
      <rect x="4.5" y="6" width="3" height="6" rx="1" fill={color} />
      <rect x="9" y="3" width="3" height="9" rx="1" fill={color} />
      <rect x="13.5" y="0" width="3" height="12" rx="1" fill={color} />
    </svg>
  )
}

function WifiIcon({ color }: { color: string }) {
  return (
    <svg width="16" height="12" viewBox="0 0 16 12" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="8" cy="10.5" r="1.5" fill={color} />
      <path d="M4.636 7.136a4.95 4.95 0 0 1 6.728 0" stroke={color} strokeWidth="1.5" strokeLinecap="round" fill="none" />
      <path d="M1.757 4.257a8.485 8.485 0 0 1 12.486 0" stroke={color} strokeWidth="1.5" strokeLinecap="round" fill="none" />
    </svg>
  )
}

function BatteryIcon({ color }: { color: string }) {
  return (
    <svg width="28" height="13" viewBox="0 0 28 13" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="0.5" y="0.5" width="23" height="12" rx="3.5" stroke={color} strokeOpacity="0.35" />
      <rect x="2" y="2" width="20" height="9" rx="2" fill={color} />
      <path d="M25 4.5L25 8.5" stroke={color} strokeOpacity="0.4" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

const markers = componentMarkers(statusBarMeta)

/**
 * iOS 状态栏 mockup：仅用于设计稿还原/预览截图，真实 App 内由系统渲染，不要在业务页面里使用。
 *
 * 正中的灵动岛胶囊（data-part="dynamic-island"）：放在 App 页面预览的手机外壳里时不可见、保留占位（设计负责人 2026-10-14：页面的设备外壳用 iPhone 16 Pro 的，
 * 且去掉顶部的灵动岛），时间与信号、Wi-Fi、电池图标的位置不变。在不在外壳里由外壳给的上下文决定（../device/in-device-shell.tsx），不是属性；
 * 外壳以外（组件预览、截图基准）照旧显示。
 */
export function StatusBar({ time = '9:41', theme = 'light', className }: StatusBarProps) {
  const color = theme === 'dark' ? vars.color.text.primary : vars.color.text.inverse
  const inDeviceShell = useInDeviceShell()

  return (
    <div {...markers} className={['relative flex w-full items-stretch', className].filter(Boolean).join(' ')} style={{ height: vars.statusBar.height }}>
      <div className="flex flex-1 items-center justify-center">
        <span style={{ font: vars.statusBar.timeText, letterSpacing: vars.statusBar.timeTextLetterSpacing, color }}>{time}</span>
      </div>

      <div className="flex shrink-0 items-start" style={{ paddingTop: vars.space['10'] }}>
        <div
          data-part="dynamic-island"
          className="rounded-full"
          style={{
            width: vars.statusBar.pillWidth,
            height: vars.statusBar.pillHeight,
            background: vars.statusBar.pillBg,
            visibility: inDeviceShell ? 'hidden' : undefined,
          }}
        />
      </div>

      <div className="flex flex-1 items-center justify-center gap-8">
        <SignalIcon color={color} />
        <WifiIcon color={color} />
        <BatteryIcon color={color} />
      </div>
    </div>
  )
}
