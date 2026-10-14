import type { CSSProperties } from 'react'
import { useEffect, useRef } from 'react'
import { AutoCenter, Toast as AntdToast } from 'antd-mobile'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { useDeviceContainer } from '../device/index.js'
import { useOverlayInPlace } from '../device/overlay-in-place-context.js'
import { toastMeta } from './toast.meta.js'
import './toast.css'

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

const markers = componentMarkers(toastMeta)

/**
 * 声明式 Toast：只供示例/文档使用，内部转发到 `showToast` 同一套 antd-mobile `Toast.show`/`close`
 * API（生产代码应直接调用 `showToast()`，不需要挂这个组件）。
 *
 * 已知限制：antd-mobile 的 `Toast.show` 是纯函数式 API，其 `ToastShowProps` 没有暴露
 * `className`/自定义属性的入口，实际弹出的气泡 DOM 无法附加 `data-ddmc-component` 观测标记。
 * 这里把标记加在一个不渲染任何内容的占位 `<span>` 上，代表这个组件在树中的逻辑位置，
 * 不代表气泡本身的 DOM 节点——与 `Sheet`（`Popup` 支持把 data-* 转发到根节点）不同。
 *
 * `onClose` 不放进 effect 的依赖数组：内联箭头函数（`<Toast onClose={() => ...}>`）每次渲染都是
 * 新的函数身份，放进依赖数组会导致父组件任何无关的重渲染都触发这个 effect 的清理+重建——
 * 清理会调用 `handler.close()` 关掉正在显示的 Toast，重建又立刻重新 `show()` 一次，
 * 表现为无关状态变化时 Toast 反复重启。改成用 ref 保存"最新一次渲染传入的 onClose"，
 * effect 只依赖真正决定"要不要显示/显示什么"的 `visible`/`content`/`duration`/`container`，
 * `afterClose` 读 ref 的当前值——这样关闭时调用的永远是最新一次渲染传入的回调，不是挂载时那次的
 * 陈旧闭包，同时也不会因为回调身份变化而重启。
 *
 * 文档画布的「浮层就地展示」（`device/overlay-in-place.tsx`，设计负责人 2026-10-14）：在那个上下文里不调 `Toast.show`（没有 antd 的遮罩与整屏包层、
 * 不自动消失、不调 onClose），就地画一个气泡：DOM 照 antd 气泡那一段写（`.adm-toast-main.adm-toast-main-text` 里一个 `AutoCenter`，外面一层带
 * `adm-toast-mask ddmc-toast` 类名的盒子——toast.css 与 antd 自己的气泡样式都靠这两个祖先类名选中气泡），外观的样式规则与真实气泡是同一份；
 * 只是这层盒子不是 antd 的 `Mask`（没有 `adm-mask`，不铺满、不定位），再加 `ddmc-toast-in-place` 让气泡在文档流里居中（`device/overlay-in-place.css`，只随文档画布的 Provider 引入）。
 * 观测标记的占位 `<span>` 照旧。
 */
export function Toast({ visible, content, duration, onClose }: ToastProps) {
  const inPlace = useOverlayInPlace()
  const container = useDeviceContainer()
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!visible || inPlace) return
    const handler = AntdToast.show({
      content,
      duration,
      getContainer: () => container,
      maskStyle: { '--z-index': vars.z.toast } as CSSProperties,
      maskClassName: 'ddmc-toast',
      afterClose: () => onCloseRef.current?.(),
    })
    return () => handler.close()
  }, [visible, content, duration, container, inPlace])

  const placeholder = <span {...markers} style={{ display: 'none' }} />
  if (!inPlace || !visible) return placeholder
  return (
    <>
      {placeholder}
      <div className="adm-toast-mask ddmc-toast ddmc-toast-in-place">
        <div className="adm-toast-main adm-toast-main-text">
          <AutoCenter>{content}</AutoCenter>
        </div>
      </div>
    </>
  )
}
