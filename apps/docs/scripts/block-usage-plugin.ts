// 楼层与骨架的真实用法（方案 §5.2「用法」）：在 content/pages/*/page.json 里找到每个楼层（按 type）、
// 每个骨架（按 template.type 对应的注册表键）的一处使用，原样截出那一段配置并记下出处。
// 挑哪一处（设计负责人 2026-09-30 决定 D10，跟进计划 F6）：页面正文（页面顶层的 template 与 slots）里的用法优先于浮层
// （overlays.<名>）里的——浮层里的楼层往往是为浮层裁过的写法，读者照着搭页面时要的是正文里的；同一级里取第一处，
// 页面按 id 排序后逐个扫描（页面内先正文、后各浮层按书写顺序），结果稳定。只在浮层里用到的照样记浮层里的那一处。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { BlockUsage } from 'virtual:ddmc-block-usage'
import type { Plugin } from 'vite'
import { loadNodeContracts } from './contracts-node.js'
import { createDepTracker } from './virtual-module-deps.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
export const BLOCK_USAGE_VIRTUAL_ID = 'virtual:ddmc-block-usage'
const RESOLVED_ID = '\0' + BLOCK_USAGE_VIRTUAL_ID

// 产出的类型 BlockUsage 只在 src/virtual-modules.d.ts 里声明一份（浏览器端 import 的就是它），这里只引用、不再另写一份：
// 产出的形状对不上它，这个文件就编译不过。
type UsageWhere = BlockUsage['where']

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

/** 用法出自哪一级，数字小的优先：页面正文 > 浮层（D10） */
const SURFACE_RANK = { page: 0, overlay: 1 } as const

/** `onRead`：每读一个 page.json 就回调一次它的绝对路径，供插件记下读过哪些文件（见 virtual-module-deps.ts） */
export async function collectBlockUsage(repoRoot: string, onRead?: (file: string) => void): Promise<Record<string, BlockUsage>> {
  const { templateKeyByName } = await loadNodeContracts()
  const templateNameByKey = new Map([...templateKeyByName].map(([name, key]) => [key, name]))
  const result: Record<string, BlockUsage> = {}
  /** 已记下的那一处出自哪一级：数字小的优先（见 SURFACE_RANK） */
  const rankOf = new Map<string, number>()
  const record = (name: string | undefined, file: string, value: unknown, where: UsageWhere, rank: number) => {
    if (!name) return
    const recorded = rankOf.get(name)
    // 同一级只留第一处；更优先的一级出现时换掉（D10）
    if (recorded !== undefined && recorded <= rank) return
    rankOf.set(name, rank)
    result[name] = { file, snippet: JSON.stringify(value, null, 2), where }
  }
  const pagesDir = join(repoRoot, 'content/pages')
  const ids = readdirSync(pagesDir)
    .filter((id) => existsSync(join(pagesDir, id, 'page.json')))
    .sort()
  for (const id of ids) {
    const file = `content/pages/${id}/page.json`
    onRead?.(join(repoRoot, file))
    const page = JSON.parse(readFileSync(join(repoRoot, file), 'utf8')) as PageLike
    // 页面自己（overlay 不传）和它的每个浮层各是一个「面」，各有自己的 template 与 slots：骨架记下它在哪个面上，
    // 页面顶层的 template 与浮层的 overlays.<名>.template 不是一回事
    const visit = (surface: SurfaceLike, overlay?: string) => {
      const rank = overlay === undefined ? SURFACE_RANK.page : SURFACE_RANK.overlay
      if (surface.template?.type) {
        const where: UsageWhere = overlay === undefined ? { kind: 'page-template' } : { kind: 'overlay-template', overlay }
        record(templateNameByKey.get(surface.template.type), file, surface.template, where, rank)
      }
      for (const entries of Object.values(surface.slots ?? {})) for (const entry of entries) record(entry.type, file, entry, { kind: 'block' }, rank)
    }
    visit(page)
    for (const [overlay, surface] of Object.entries(page.overlays ?? {})) visit(surface, overlay)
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
      // 需要重启开发服务器。骨架契约名与注册表键的对应来自契约源码（经 loadNodeContracts() 读），契约源码不在登记
      // 范围内：改了骨架注册表或契约名也要重启开发服务器。
      const usage = await deps.track((record) => collectBlockUsage(REPO_ROOT, record))
      return `export const blockUsage = ${JSON.stringify(usage)}\n`
    },
    transform(_code, id) {
      if (id === RESOLVED_ID) deps.register(this)
    },
  }
}
