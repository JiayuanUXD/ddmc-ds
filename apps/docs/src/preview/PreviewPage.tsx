// 路由 `/preview/page/:id`：iframe 里渲染的整页预览，独立于文档站外壳。`PageView` 自己会包一层
// `DeviceProvider`（375×812），这里不需要再包一层。状态名从查询串 `?state=` 读取——外层 PagePreview
// 切换状态时改写的正是这个查询串。
import { PageView } from '@ddmc-ds/page'
import type { Issue } from '@ddmc-ds/page'
import { useParams, useSearchParams } from 'react-router'
import { contentSource, findPage } from '../data/content.js'
import { pageRegistry } from '../data/registry.js'

function handleIssue(issue: Issue): void {
  // 页面配置在 content/ 里维护，预期不会触发；保留一个可见的兜底而不是静默吞掉运行时问题。
  console.error(`[docs] ${issue.code} ${issue.path} ${issue.message}`)
}

export function PreviewPage() {
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const state = searchParams.get('state') ?? undefined
  const config = id ? findPage(id) : undefined

  if (!config) {
    return <p className="p-16 type-standard-14 text-secondary">未找到页面「{id}」。</p>
  }

  return <PageView config={config} registry={pageRegistry} content={contentSource} state={state} onIssue={handleIssue} />
}
