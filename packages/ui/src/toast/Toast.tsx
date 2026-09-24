import type { CSSProperties } from 'react'
import { useEffect } from 'react'
import { Toast as AntdToast } from 'antd-mobile'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { useDeviceContainer } from '../device/index.js'
import { toastContract } from './toast.contract.js'

export interface ToastProps {
  /** 是否显示 */
  visible: boolean
  /** 显示文案 */
  content: string
  /** 自动关闭时延（ms），默认 2000ms；传 0 永不自动关闭 */
  duration?: number
  /** 消失后回调，用于把调用方的 visible 重置为 false */
  onClose?: () => void
}

const markers = componentMarkers(toastContract)

/**
 * 声明式 Toast：只供示例/文档使用，内部转发到 `showToast` 同一套 antd-mobile `Toast.show`/`close`
 * API（生产代码应直接调用 `showToast()`，不需要挂这个组件）。
 *
 * 已知限制：antd-mobile 的 `Toast.show` 是纯函数式 API，其 `ToastShowProps` 没有暴露
 * `className`/自定义属性的入口，实际弹出的气泡 DOM 无法附加 `data-ddmc-component` 观测标记。
 * 这里把标记加在一个不渲染任何内容的占位 `<span>` 上，代表这个组件在树中的逻辑位置，
 * 不代表气泡本身的 DOM 节点——与 `Sheet`（`Popup` 支持把 data-* 转发到根节点）不同。
 */
export function Toast({ visible, content, duration, onClose }: ToastProps) {
  const container = useDeviceContainer()

  useEffect(() => {
    if (!visible) return
    const handler = AntdToast.show({
      content,
      duration,
      getContainer: () => container,
      maskStyle: { '--z-index': vars.z.toast } as CSSProperties,
      afterClose: onClose,
    })
    return () => handler.close()
  }, [visible, content, duration, container, onClose])

  return <span {...markers} style={{ display: 'none' }} />
}
