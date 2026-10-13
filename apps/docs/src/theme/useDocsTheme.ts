// 外壳当前解析出来的深浅色（组件暗黑模式 D5）：读外壳 <html data-theme>，它变了就重新渲染。
// 用在跟着主题换内容的地方——总览页按主题只加载一套缩略图（浅色或暗色），设计变量页、组件页「设计变量」一节的取值写当前主题的取值。
// 只认 <html data-theme> 这一个出处（首绘前脚本、ThemeToggle 都写它；测试也直接改它），不另外读选择与系统配色，与样式表看到的主题永远一致。
import { useSyncExternalStore } from 'react'
import type { ResolvedTheme } from './theme.js'

// 所有订阅者共用一个观察者（D5 评审 Minor 5：设计变量页一页几百行都订阅，原来每个实例各建一个）：第一个订阅者到来时建，最后一个离开时断开
const listeners = new Set<() => void>()
let observer: MutationObserver | undefined

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange)
  if (!observer) {
    observer = new MutationObserver(() => {
      for (const listener of [...listeners]) listener()
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  }
  return () => {
    listeners.delete(onChange)
    if (listeners.size === 0 && observer) {
      observer.disconnect()
      observer = undefined
    }
  }
}

function snapshot(): ResolvedTheme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

/** 服务端渲染（node 里的 SSR 测试）没有文档：按浅色 */
function serverSnapshot(): ResolvedTheme {
  return 'light'
}

export function useDocsTheme(): ResolvedTheme {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot)
}
