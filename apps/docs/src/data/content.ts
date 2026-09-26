// 页面内容：页面配置 + ContentSource（mocks/assets），全部经 `import.meta.glob` 在构建时静态收集
// （共享接口 D）。不用 `@ddmc-ds/page/node` 的 `loadContent`——那是 node-only（用 node:fs），文档站是
// 浏览器应用，改用 Vite 的 `import.meta.glob` 做等价的事：mocks 按文件名分组、assets 给出可用的
// URL、pages 按目录名给出页面 id。
//
// 从 `@ddmc-ds/page/core`（节点安全核心，不含 PageView/actions）导入而不是主入口 `@ddmc-ds/page`
// （阶段 2 任务 7 修复：Sidebar/TopNav 常驻引用本模块的 `pageSummaries`，若从主入口导入，
// `PageView.js` 里的 `@ddmc-ds/ui` 主入口（antd-mobile）会被迫拖进首屏——本模块只需要 schema/
// 类型，`/core` 已经是专门给"会打进浏览器 bundle 但不需要渐染"的场景准备的入口）。
import { pageConfigSchema } from '@ddmc-ds/page/core'
import type { ContentSource, PageConfig } from '@ddmc-ds/page/core'

const mockModules = import.meta.glob('../../../../content/mocks/*.json', { eager: true, import: 'default' }) as Record<string, unknown>
const pageModules = import.meta.glob('../../../../content/pages/*/page.json', { eager: true, import: 'default' }) as Record<
  string,
  unknown
>
const assetModules = import.meta.glob('../../../../content/assets/**', { eager: true, query: '?url', import: 'default' }) as Record<
  string,
  string
>

/** 取 glob key 里 marker 之后的部分（如 "…/content/assets/product/x.jpg" → "product/x.jpg"）；
 * 用子串查找而不是数固定几层 "../"，不用在每次调整目录深度时同步改这里 */
function keyAfter(path: string, marker: string): string {
  const idx = path.indexOf(marker)
  return idx === -1 ? path : path.slice(idx + marker.length)
}

const mocks: Record<string, unknown> = {}
for (const [path, value] of Object.entries(mockModules)) {
  const name = keyAfter(path, 'content/mocks/').replace(/\.json$/, '')
  mocks[name] = value
}

const assetUrls = new Map<string, string>()
for (const [path, url] of Object.entries(assetModules)) {
  assetUrls.set(keyAfter(path, 'content/assets/'), url)
}

/** 页面预览需要的 ContentSource：mocks 已按文件名分组好，assetUrl 查表返回 Vite 处理后的 URL */
export const contentSource: ContentSource = {
  mocks,
  assetUrl: (path) => assetUrls.get(path),
}

export interface PageSummary {
  id: string
  config: PageConfig
}

/** 全部页面配置，id 取自 content/pages/<id>/page.json 的目录名；单个页面解析失败时跳过并打印提示，
 * 不让文档站因某一页 JSON 有问题而整体起不来 */
export const pageSummaries: PageSummary[] = Object.entries(pageModules)
  .map(([path, raw]) => {
    const id = keyAfter(path, 'content/pages/').split('/')[0]!
    const parsed = pageConfigSchema.safeParse(raw)
    if (!parsed.success) {
      console.error(`[docs] 页面配置解析失败：${id}`, parsed.error)
      return null
    }
    return { id, config: parsed.data }
  })
  .filter((s): s is PageSummary => s !== null)
  .sort((a, b) => a.id.localeCompare(b.id))

export function findPage(id: string): PageConfig | undefined {
  return pageSummaries.find((s) => s.id === id)?.config
}
