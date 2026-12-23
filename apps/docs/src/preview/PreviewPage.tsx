// `preview.html?kind=page&id=...&shell=1&state=...`：iframe 里渲染的整页预览，独立于文档站外壳。
// `PageView` 自己会包一层 `DeviceProvider`（layout.screen，390×844，D-7），这里不需要再包一层。
//
// `shell=1`：这个预览放在手机外壳的屏幕里（页面详情、页面总览卡片的外壳画在父文档里，设计负责人 2026-10-14 起是 iPhone 16 Pro 外观、去掉顶部的灵动岛）。
// 父文档的样式与 React 上下文都进不了 iframe，所以由地址告诉预览：带 shell=1（参数名与写法见 page-preview-src.ts）就把页面放进 InDeviceShell（@ddmc-ds/ui/device-shell），
// 用来给页面套外壳上下文（InDeviceShell）。2026-10-28 起状态栏不再画灵动岛、外壳内外视觉一致，带不带 shell=1 都一样。
//
// 阶段 2 任务 7：id/state 都改从查询参数读，不再是 `/preview/page/:id` 路径参数 + `?state=` 混合
// 的写法——原因见 PreviewComponent.tsx 顶部注释（独立构建入口，避开 Vitest 浏览器模式下
// `React.lazy` 经全新页面导航时的 `wrapDynamicImport` 报错）。
import { useRef } from 'react'
import { PageView } from '@ddmc-ds/page'
import { InDeviceShell } from '@ddmc-ds/ui/device-shell'
import type { Issue } from '@ddmc-ds/page/core'
import { useSearchParams } from 'react-router'
import { contentSource } from '../data/content-source.js'
import { findPage } from '../data/content.js'
import { pageRegistry } from '../data/demos.js'
import { isInShell } from './page-preview-src.js'

function handleIssue(issue: Issue): void {
  // 页面配置在 content/ 里维护，预期不会触发；保留一个可见的兜底而不是静默吞掉运行时问题。
  console.error(`[docs] ${issue.code} ${issue.path} ${issue.message}`)
}

export function PreviewPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigationStack = useRef<string[]>([])
  const id = searchParams.get('id')
  const state = searchParams.get('state') ?? undefined
  const inShell = isInShell(searchParams)
  const config = id ? findPage(id) : undefined

  if (!config) {
    return <p className="p-16 type-standard-14 text-secondary">未找到页面「{id}」。</p>
  }

  const view = <PageView config={config} registry={pageRegistry} content={contentSource} state={state} onIssue={handleIssue} onNavigate={(to, options) => {
    // 只保存页面来源，不保存演示状态，避免返回时重新打开已关闭的弹窗。
    const destination = options?.back ? navigationStack.current.pop() ?? to : to
    if (!options?.back && id) navigationStack.current.push(id)
    setSearchParams(previous => {
      const next = new URLSearchParams(previous)
      next.set('id', destination)
      next.delete('state')
      return next
    })
  }} />
  return inShell ? <InDeviceShell>{view}</InDeviceShell> : view
}
