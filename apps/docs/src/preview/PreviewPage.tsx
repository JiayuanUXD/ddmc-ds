// `preview.html?kind=page&id=...&state=...`：iframe 里渲染的整页预览，独立于文档站外壳。
// `PageView` 自己会包一层 `DeviceProvider`（layout.screen，390×844，D-7），这里不需要再包一层。
//
// 阶段 2 任务 7：id/state 都改从查询参数读，不再是 `/preview/page/:id` 路径参数 + `?state=` 混合
// 的写法——原因见 PreviewComponent.tsx 顶部注释（独立构建入口，避开 Vitest 浏览器模式下
// `React.lazy` 经全新页面导航时的 `wrapDynamicImport` 报错）。
import { PageView } from '@ddmc-ds/page'
import type { Issue } from '@ddmc-ds/page/core'
import { useSearchParams } from 'react-router'
import { contentSource } from '../data/content-source.js'
import { findPage } from '../data/content.js'
import { pageRegistry } from '../data/demos.js'

function handleIssue(issue: Issue): void {
  // 页面配置在 content/ 里维护，预期不会触发；保留一个可见的兜底而不是静默吞掉运行时问题。
  console.error(`[docs] ${issue.code} ${issue.path} ${issue.message}`)
}

export function PreviewPage() {
  const [searchParams] = useSearchParams()
  const id = searchParams.get('id')
  const state = searchParams.get('state') ?? undefined
  const config = id ? findPage(id) : undefined

  if (!config) {
    return <p className="p-16 type-standard-14 text-secondary">未找到页面「{id}」。</p>
  }

  return <PageView config={config} registry={pageRegistry} content={contentSource} state={state} onIssue={handleIssue} />
}
