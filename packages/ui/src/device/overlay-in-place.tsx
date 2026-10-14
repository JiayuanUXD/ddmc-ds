// 「浮层就地展示」（设计负责人 2026-10-14：「弹窗组件画布内的设备和透明遮罩去掉，仅保留弹窗本身即可」，同日追加「其他浮层组件也一起改」）。
// 文档站的组件画布（组件页的示例预览 iframe、「全部组件」页缩略图的取景页）给浮层示例套上这个上下文：示例源码照旧是真实用法
// （`<DeviceProvider><Dialog visible … /></DeviceProvider>` 这样，代码面板里展示的就是它，照抄能用），只是在画布里——
// - DeviceProvider 按内容定高（同 size="content"），不再是整屏 390×844；
// - Dialog、Sheet、Toast、Menu 把组件自己画的东西（弹窗卡片、半屏面板、提示气泡、菜单卡片与三角箭头）就地渲染在自己所在的位置：
//   不 portal 到设备容器、不画遮罩、不锁滚动、不抢焦点、不登记 Escape（Menu 也不监听点外部关闭，Toast 也不自动消失）——这些是真浮层的行为，在画布里只会添乱；
//   画出来的东西（结构、样式、观测标记、role 等）与真实浮层相同。各组件怎么就地画见各自的组件头注释。
// 不在这个上下文里时（页面、各包截图基准、导出、业务代码）它们的行为都不变。
// ImageViewer 不读它：它本身就是整屏组件（黑底是它自己的界面，不是半透明遮罩），文档画布照旧整屏展示（主会话裁定）——别把它放进这个上下文
// （设备容器会按内容定高，而它的内容全挂在设备容器上、绝对定位，容器高度会变成 0）。要让别的浮层组件加入，先让组件自己支持就地展示，
// 再加进文档站的清单（apps/docs/src/preview/in-place-overlays.ts）。
// 只给文档画布用的内部机制：不是组件契约的属性，不进包的主入口、组件清单与 AI 上下文——只从子路径 @ddmc-ds/ui/overlay-in-place 导出
// （同手机外壳的 InDeviceShell，见 in-device-shell.tsx）。拆成两个模块（评审 Minor 1）：上下文本身与读取它的 useOverlayInPlace 在 overlay-in-place-context.ts，
// DeviceProvider 与上面四个组件引入那一个；这里是提供上下文的 OverlayInPlace，并引入就地展示的样式 overlay-in-place.css（Sheet 面板改回文档流、Toast 气泡居中）。
// 只有文档画布引入这个模块，业务页面、导出页面不带这些样式。
import type { ReactNode } from 'react'
import { OverlayInPlaceContext } from './overlay-in-place-context.js'
import './overlay-in-place.css'

export { useOverlayInPlace } from './overlay-in-place-context.js'

/** 里面的浮层就地展示（文档画布用）：设备容器按内容定高，Dialog、Sheet、Toast、Menu 只画组件本身 */
export function OverlayInPlace({ children }: { children?: ReactNode }) {
  return <OverlayInPlaceContext.Provider value={true}>{children}</OverlayInPlaceContext.Provider>
}
