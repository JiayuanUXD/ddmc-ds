// 外壳当前解析出来的深浅色（组件暗黑模式 D5）：读外壳 <html data-theme>，它变了就重新渲染。
// 用在跟着主题换内容的地方——总览页按主题只加载一套缩略图（浅色或暗色），设计变量页、组件页「设计变量」一节的取值写当前主题的取值。
// 只认 <html data-theme> 这一个出处（首绘前脚本、ThemeToggle 都写它；测试也直接改它），不另外读选择与系统配色，与样式表看到的主题永远一致。
import { useSyncExternalStore } from 'react'
import type { ResolvedTheme } from './theme.js'

function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => observer.disconnect()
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
