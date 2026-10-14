// 「浮层就地展示」的上下文本身（评审 Minor 1，2026-10-14 从 overlay-in-place.tsx 拆出来）：只有 createContext 与读取它的 useOverlayInPlace。
// DeviceProvider 与 Dialog、Sheet、Toast、Menu 引入这一个——它不带任何样式，业务页面、导出页面里这些组件只多出读上下文的几行代码。
// 提供上下文的 OverlayInPlace 与就地展示的样式（overlay-in-place.css）在 overlay-in-place.tsx，只从子路径 @ddmc-ds/ui/overlay-in-place 导出，
// 只有文档画布引入；为什么要有这个上下文、各组件怎么就地画，见 overlay-in-place.tsx 的头注释。
import { createContext, useContext } from 'react'

/** 是否在「浮层就地展示」里（文档画布）；默认 false。只由 overlay-in-place.tsx 的 OverlayInPlace 提供 true */
export const OverlayInPlaceContext = createContext(false)

/** 是否在「浮层就地展示」的上下文里 */
export function useOverlayInPlace(): boolean {
  return useContext(OverlayInPlaceContext)
}
