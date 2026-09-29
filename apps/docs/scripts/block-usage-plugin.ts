// 楼层与骨架的真实用法（方案 §5.2「用法」）：在 content/pages/*/page.json 里找到每个楼层（按 type）、
// 每个骨架（按 template.type 对应的注册表键）的第一处使用，原样截出那一段配置并记下出处。
// 页面按 id 排序后逐个扫描，结果稳定。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { loadNodeContracts } from './contracts-node.js'
import { createDepTracker } from './virtual-module-deps.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
export const BLOCK_USAGE_VIRTUAL_ID = 'virtual:ddmc-block-usage'
const RESOLVED_ID = '\0' + BLOCK_USAGE_VIRTUAL_ID

export interface BlockUsage {
  /** 出处，相对仓库根，如 content/pages/product-detail/page.json */
  file: string
  /** 那一段配置，JSON.stringify(条目, null, 2) */
  snippet: string
}

interface EntryLike {
  type?: string
  [key: string]: unknown
}
interface SurfaceLike {
  template?: EntryLike
  slots?: Record<string, EntryLike[]>
}
interface PageLike extends SurfaceLike {
  overlays?: Record<string, SurfaceLike>
}

/** `onRead`：每读一个 page.json 就回调一次它的绝对路径，供插件记下读过哪些文件（见 virtual-module-deps.ts） */
export async function collectBlockUsage(repoRoot: string, onRead?: (file: string) => void): Promise<Record<string, BlockUsage>> {
  const { templateKeyByName } = await loadNodeContracts()
  const templateNameByKey = new Map([...templateKeyByName].map(([name, key]) => [key, name]))
  const result: Record<string, BlockUsage> = {}
  const record = (name: string | undefined, file: string, value: unknown) => {
    if (!name || result[name]) return
    result[name] = { file, snippet: JSON.stringify(value, null, 2) }
  }
  const pagesDir = join(repoRoot, 'content/pages')
  const ids = readdirSync(pagesDir)
    .filter((id) => existsSync(join(pagesDir, id, 'page.json')))
    .sort()
  for (const id of ids) {
    const file = `content/pages/${id}/page.json`
    onRead?.(join(repoRoot, file))
    const page = JSON.parse(readFileSync(join(repoRoot, file), 'utf8')) as PageLike
    const visit = (surface: SurfaceLike) => {
      if (surface.template?.type) record(templateNameByKey.get(surface.template.type), file, surface.template)
      for (const entries of Object.values(surface.slots ?? {})) for (const entry of entries) record(entry.type, file, entry)
    }
    visit(page)
    for (const overlay of Object.values(page.overlays ?? {})) visit(overlay)
  }
  return result
}

export function blockUsagePlugin(): Plugin {
  const deps = createDepTracker()
  return {
    name: 'ddmc-docs-block-usage',
    resolveId(id) {
      if (id === BLOCK_USAGE_VIRTUAL_ID) return RESOLVED_ID
    },
    async load(id) {
      if (id !== RESOLVED_ID) return
      // 开发服务器：读过的每个 page.json 记下来，在下面的 transform() 里登记为依赖（为什么不在这里登记，
      // 见 virtual-module-deps.ts），改页面配置后这个虚拟模块重新求值。
      // 已知限制（实测）：开发服务器运行期间新建的页面目录不会被算进来，新的 page.json 还没有被登记，
      // 需要重启开发服务器。
      const usage = await deps.track((record) => collectBlockUsage(REPO_ROOT, record))
      return `export const blockUsage = ${JSON.stringify(usage)}\n`
    },
    transform(_code, id) {
      if (id === RESOLVED_ID) deps.register(this)
    },
  }
}
