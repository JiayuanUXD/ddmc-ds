// 手机外壳（设计负责人 2026-10-13：「设备框画布是否可以只在 app 页面上显示，也许可以增加用户的真实感，而在组件上显示设备框好像没有意义吧」）。
// App 页面预览——文档站页面详情 /pages/:id、页面总览卡片、单文件导出查看器——三处用同一个外壳：iPhone 刘海屏真机外观（黑色机身、圆角屏幕、
// 顶部刘海、左侧静音键与两个音量键、右侧电源键）。组件预览不加。
//
// 展示用的内部导出：只从子路径 `@ddmc-ds/ui/device-shell` 导出，不进包的主入口，不登记组件契约，不进组件清单与 AI 上下文。
// 放在 ui 包（device 目录，与设备容器 DeviceProvider 放在一起），是因为文档站与导出查看器都要用，依赖方向 tokens ← ui ← … ← apps 上
// 两个 app 共同能依赖、又最靠下的是 ui；尺寸与颜色是 app 层的 device-shell.* 设计变量，只在 device-shell.css 里引用（见该文件头注释）。
//
// 外壳是展示层：加在屏幕外面，屏幕里的内容保持自己的尺寸（页面预览是参考机型 layout.screen，390×844；导出查看器切到 375 对照屏宽时外壳跟着变窄），
// 不改页面本身——页面的截图基准不受影响。状态栏、底部横条仍是页面自己画的。
import type { ReactNode } from 'react'
import './device-shell.css'

export interface DeviceShellProps {
  /** 屏幕里的内容：页面预览（文档站是预览 iframe，导出查看器是 PageView）。外壳不给它设尺寸，屏幕就是内容的大小 */
  children: ReactNode
  /** 外框上额外的类名（宿主排版用） */
  className?: string
}

/** 侧键：左侧从上到下是静音键、音量加、音量减，右侧是电源键（位置、长度见 device-shell.css 与 device-shell.* 设计变量） */
const BUTTONS = [
  { name: 'silent', side: 'left' },
  { name: 'volume-up', side: 'left' },
  { name: 'volume-down', side: 'left' },
  { name: 'power', side: 'right' },
] as const

export function DeviceShell({ children, className }: DeviceShellProps) {
  return (
    <div data-ddmc-device-shell="" className={className ? `ddmc-device-shell ${className}` : 'ddmc-device-shell'}>
      <div data-part="body" className="ddmc-device-shell-body">
        <div data-part="screen" className="ddmc-device-shell-screen">
          <div data-part="content" className="ddmc-device-shell-content">
            {children}
          </div>
          <div data-part="notch" aria-hidden="true" className="ddmc-device-shell-notch" />
        </div>
      </div>
      {BUTTONS.map(({ name, side }) => (
        <span key={name} data-part="button" data-button={name} data-side={side} aria-hidden="true" className="ddmc-device-shell-button" />
      ))}
    </div>
  )
}
