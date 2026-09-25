import type { CSSProperties } from 'react'
import { Toast as AntdToast } from 'antd-mobile'
import { vars } from '@ddmc-ds/tokens'
import { getDeviceContainer } from '../device/index.js'
import './toast.css'

export interface ShowToastOptions {
  /** 自动关闭时延（ms），默认 2000ms（antd-mobile 自带默认值）；传 0 永不自动关闭 */
  duration?: number
}

/**
 * 轻提示：封装 antd-mobile `Toast.show`。挂载到当前设备容器（`DeviceProvider` 记录的容器，没有
 * 挂载中的 `DeviceProvider` 时退回 `document.body`），而不是 antd-mobile 默认的 `document.body`
 * ——预览、导出裁切时表现正确。`--z-index` 显式设为 `var(--z-toast)`，确保高于 `Sheet`
 * （`var(--z-sheet)`），半屏面板打开时弹出的轻提示不会被面板盖住。
 *
 * 页面配置里的 `{ action: 'toast', text }` 动作（共享接口 D）直接对应这个函数的 `text` 参数。
 *
 * 命名说明：brief 原定文件名是 `toast.ts`，与同目录 `Toast.tsx`（声明式组件）仅大小写不同——
 * macOS 默认的大小写不敏感文件系统下，TypeScript 的 `.js` 后缀解析（依次探测 .ts/.tsx）会把
 * `./Toast.js` 误解析到这个文件而不是 `Toast.tsx`（`tsc` 报 TS1149/TS1261），因此改名为
 * `show-toast.ts` 避免与 `Toast.tsx` 大小写冲突；导出内容不变。
 */
export function showToast(text: string, options?: ShowToastOptions): void {
  AntdToast.show({
    content: text,
    duration: options?.duration,
    getContainer: () => getDeviceContainer(),
    maskStyle: { '--z-index': vars.z.toast } as CSSProperties,
    maskClassName: 'ddmc-toast',
  })
}

/** 立即关闭当前正在显示的轻提示（如果有） */
export function clearToast(): void {
  AntdToast.clear()
}
