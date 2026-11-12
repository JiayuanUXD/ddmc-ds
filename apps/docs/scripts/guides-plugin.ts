// virtual:ddmc-guides：左侧目录与指南页需要的指南列表（slug、标题）。正文本身由 MDX 插件按需编译。
// 这个模块是外壳常驻的一部分（Sidebar 经 data/guides.ts 引它），所以只带 slug 与标题；小节标题只给搜索索引用
// （scripts/search-index-plugin.ts），正文更不能进来。
// 快速入门的文章列表 virtual:ddmc-start 是同一套做法（scripts/start-plugin.ts），共用这里的 articleListPlugin。
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { collectGuides } from './guides-source.js'
import { createDepTracker } from './virtual-module-deps.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
export const GUIDES_VIRTUAL_ID = 'virtual:ddmc-guides'

export interface ArticleListOptions {
  /** 插件名 */
  name: string
  /** 虚拟模块的说明符，如 virtual:ddmc-guides */
  virtualId: string
  /** 虚拟模块导出的变量名 */
  exportName: string
  /** 读文章列表；读过的每个文件都要用 record 报告 */
  collect: (repoRoot: string, record: (file: string) => void) => { slug: string; title: string }[]
}

/** 文章列表（slug、标题）的虚拟模块：外壳常驻，所以只带 slug 与标题 */
export function articleListPlugin({ name, virtualId, exportName, collect }: ArticleListOptions): Plugin {
  const resolvedId = '\0' + virtualId
  const deps = createDepTracker()
  return {
    name,
    resolveId(id) {
      if (id === virtualId) return resolvedId
    },
    async load(id) {
      if (id !== resolvedId) return
      // 开发服务器：读过的每个文件记下来，在下面的 transform() 里登记为依赖（为什么不在这里登记，见
      // virtual-module-deps.ts），改了文章的标题后这个虚拟模块重新求值，左侧目录即时刷新。
      // 已知限制（与导航索引、搜索索引相同）：开发服务器运行期间新增的文章文件不会出现，它还没有被登记，
      // 需要重启开发服务器（新增文章还要先在顺序表里登记，否则 collect 报错）。
      const list = await deps.track((record) => collect(REPO_ROOT, record).map(({ slug, title }) => ({ slug, title })))
      return `export const ${exportName} = ${JSON.stringify(list)}\n`
    },
    transform(_code, id) {
      if (id === resolvedId) deps.register(this)
    },
  }
}

export function guidesPlugin(): Plugin {
  return articleListPlugin({
    name: 'ddmc-docs-guides',
    virtualId: GUIDES_VIRTUAL_ID,
    exportName: 'guides',
    collect: (repoRoot, record) => collectGuides(repoRoot, undefined, record),
  })
}
