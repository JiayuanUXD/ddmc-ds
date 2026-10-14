// 组件画布里「就地展示」的浮层组件（设计负责人 2026-10-14：「弹窗组件画布内的设备和透明遮罩去掉，仅保留弹窗本身即可」，同日追加「其他浮层组件也一起改」）。
// 组件页的示例预览（src/preview/PreviewComponent.tsx）与「全部组件」页缩略图的取景页（scripts/thumbnail-capture/main.tsx）给这些契约的示例套上
// @ddmc-ds/ui/overlay-in-place 的 OverlayInPlace：示例源码不变（代码面板里仍是 <DeviceProvider><Dialog visible … /></DeviceProvider> 这样的真实写法），
// 画布里没有整屏容器与遮罩，只有组件自己画的东西（弹窗卡片、半屏面板、提示气泡、菜单卡片），预览 iframe 的高度跟着它走。
// 只放组件自己支持就地展示的契约（见 packages/ui/src/device/overlay-in-place.tsx）。ImageViewer 本身是整屏组件（黑底是它自己的界面），不在这里，
// 照旧整屏展示（主会话裁定）；骨架（SheetTemplate 等）走整屏分支，也不在这里。
//
// 每个契约记它在预览画布里的排法：
// - 'padded'：与普通组件一样，四周留预览内边距（24），组件水平居中——弹窗卡片、提示气泡、菜单卡片；
// - 'full-width'：宽度就是设备宽（layout.screen.width），左右不留内边距、上下照样留——半屏面板（设计负责人要求「宽度仍是设备宽 390」）。
export type InPlaceCanvas = 'padded' | 'full-width'

export const IN_PLACE_OVERLAYS: Readonly<Record<string, InPlaceCanvas>> = {
  Dialog: 'padded',
  Toast: 'padded',
  Menu: 'padded',
  Sheet: 'full-width',
}

/**
 * 这个契约的预览舞台、缩略区要不要换成浮层画布（设计负责人 2026-10-14 决定浮层画布用页面底色，docs.color.preview-stage-overlay）：清单里的契约给
 * 舞台（.docs-example-preview）与缩略区（.docs-overview-thumb）写 data-overlay-stage，样式在 styles/component-page.css、styles/overview.css。返回要展开到元素上的属性
 */
export function overlayStageProps(contractName: string): { 'data-overlay-stage'?: '' } {
  return inPlaceCanvasOf(contractName) ? { 'data-overlay-stage': '' } : {}
}

/** 这个契约的示例要不要就地展示、怎么排；不在清单里的返回 undefined（只认清单自己的键，name=constructor 这类查询参数不会顺着原型链查到东西） */
export function inPlaceCanvasOf(contractName: string | null | undefined): InPlaceCanvas | undefined {
  return contractName != null && Object.hasOwn(IN_PLACE_OVERLAYS, contractName) ? IN_PLACE_OVERLAYS[contractName] : undefined
}
