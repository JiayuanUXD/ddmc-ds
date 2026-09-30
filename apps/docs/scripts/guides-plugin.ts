// virtual:ddmc-guides：左侧目录与指南页需要的指南列表（slug、标题）。正文本身由 MDX 插件按需编译。
// 这个模块是外壳常驻的一部分（Sidebar 经 data/guides.ts 引它），所以只带 slug 与标题；小节标题只给搜索索引用
// （scripts/search-index-plugin.ts），正文更不能进来。
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { collectGuides } from './guides-source.js'
import { createDepTracker } from './virtual-module-deps.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
export const GUIDES_VIRTUAL_ID = 'virtual:ddmc-guides'
const RESOLVED_ID = '\0' + GUIDES_VIRTUAL_ID

export function guidesPlugin(): Plugin {
  const deps = createDepTracker()
  return {
    name: 'ddmc-docs-guides',
    resolveId(id) {
      if (id === GUIDES_VIRTUAL_ID) return RESOLVED_ID
    },
    async load(id) {
      if (id !== RESOLVED_ID) return
      // 开发服务器：读过的每个指南文件记下来，在下面的 transform() 里登记为依赖（为什么不在这里登记，见
      // virtual-module-deps.ts），改了指南的标题后这个虚拟模块重新求值，左侧目录即时刷新。
      // 已知限制（与导航索引、搜索索引相同）：开发服务器运行期间新增的指南文件不会出现，它还没有被登记，
      // 需要重启开发服务器（新增指南还要先在 src/data/guides-order.ts 登记，否则 collectGuides 报错）。
      const guides = await deps.track((record) => collectGuides(REPO_ROOT, undefined, record).map(({ slug, title }) => ({ slug, title })))
      return `export const guides = ${JSON.stringify(guides)}\n`
    },
    transform(_code, id) {
      if (id === RESOLVED_ID) deps.register(this)
    },
  }
}
