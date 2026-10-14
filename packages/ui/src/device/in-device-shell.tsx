// 「在手机外壳的屏幕里」（设计负责人 2026-10-14：「页面的设备外壳用iPhone 16pro的，且去掉顶部的灵动岛」）。
// 手机外壳 DeviceShell 给屏幕里的内容套上这个上下文；页面状态栏 StatusBar 读它，在外壳里隐藏自己画的灵动岛胶囊（visibility: hidden，保留占位，
// 时间与信号、Wi-Fi、电池图标的位置不变）。外壳以外（组件预览、各包截图基准、导出查看器的窄视口）没有这个上下文，胶囊照旧。
// 外壳画在别的文档里时（文档站：外壳在父文档、页面在预览 iframe 里，React 上下文传不进 iframe），由那份文档自己套上 InDeviceShell。
// 只给外壳用的内部机制：不是组件契约的属性，不进包的主入口——InDeviceShell 与 DeviceShell 一起只从子路径 @ddmc-ds/ui/device-shell 导出，
// StatusBar 在包内直接读 useInDeviceShell。
import type { ReactNode } from 'react'
import { createContext, useContext } from 'react'

const InDeviceShellContext = createContext(false)

/** 里面的内容在手机外壳的屏幕里。DeviceShell 自己已经套上了；外壳画在别的文档里（文档站的预览 iframe）时，由页面那一侧套上 */
export function InDeviceShell({ children }: { children?: ReactNode }) {
  return <InDeviceShellContext.Provider value={true}>{children}</InDeviceShellContext.Provider>
}

/** 是否在手机外壳的屏幕里 */
export function useInDeviceShell(): boolean {
  return useContext(InDeviceShellContext)
}
