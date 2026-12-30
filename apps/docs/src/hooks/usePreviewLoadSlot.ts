// 预览 iframe 排队加载（任务 9b）：组件页的示例预览（含「用法」里的组件预览）与页面总览的缩略图都经这一个队列，拿到名额才挂载 iframe，
// iframe load 之后把名额让给下一个。
//
// 为什么要排队：每个预览都是一个完整的预览应用（preview.html）。同源的 iframe 与外壳共用一个渲染进程，浏览器对一个渲染进程同时进行
// 的请求数有上限，超出的请求直接失败（net::ERR_INSUFFICIENT_RESOURCES），不会重试；预览应用的模块图里只要有一个文件没取到，整个应用
// 就不启动，iframe 留下一块空白。高屏上一次进入视口附近的预览有七八个（Button 页 1440×2000 下 9 个），一起开就会撞上这个上限。
// 上限按渲染进程（一个标签页）算，不按页面算，所以全站只有一个队列实例。
//
// 以 iframe 的 load 作为「加载完」：load 要等页面静态引入的整个模块图都下载、执行完才触发。这要求预览入口（main-preview.tsx 及它引入
// 的一切）没有 React.lazy、没有动态 import()——否则那部分请求发生在 load 之后，不受队列约束。test/preview-entry.test.ts 守着这一点。
import { createLoadQueue } from './load-queue.js'
import { useLoadSlot } from './useLoadSlot.js'
import type { LoadSlot } from './useLoadSlot.js'

/**
 * 同时加载的预览上限。实测（2026-09-30，Playwright 的 Chromium 153）：一个渲染进程最多同时挂着 1,350 个请求；一个预览应用生产构建
 * 一次请求约 245 个文件（236 个 JS chunk、8 个样式表，一开始就全部发出），开发服务器约 940 个模块、同时挂着的最多约 400 个。
 * 2026-12-28 重新测量 Button 页（1440×900）：单预览峰值 725、整页峰值 1,248，请求总数 4,998；
 * 模块图增大后，两路预览已接近 1,350 上限。取 1，先让一个预览完成再挂载下一个；重新测量整页峰值降至 767。
 * 维护规则：预览应用变大（多引入了依赖、拆出更多 chunk、开发服务器上模块变多）时，重新实测一个预览的请求数与同时挂着的峰值；
 * 两个一起加载接近上限时降到 1。
 */
export const MAX_LOADING_PREVIEWS = 1

/**
 * 一个名额最多占多久（毫秒）：一次加载卡住（服务器或连接挂住，load 永远不来）时，到时把名额让给后面的，不卸载这一个。
 * 正常情况下一个预览在开发服务器上第一次加载要 2～4 秒，生产环境不到 1 秒；这个值只兜底卡死的情况，不能短到把正常的慢加载也放行。
 */
export const PREVIEW_LOAD_MAX_HOLD_MS = 15_000

const previewLoads = createLoadQueue(MAX_LOADING_PREVIEWS, { maxHoldMs: PREVIEW_LOAD_MAX_HOLD_MS })

/** 排队等一个预览加载名额：wanted（进入视口附近）为真时排队，granted 为真时才挂载 iframe，iframe 的 onLoad 用返回的 onLoad */
export function usePreviewLoadSlot(wanted: boolean): LoadSlot {
  return useLoadSlot(previewLoads, wanted)
}
