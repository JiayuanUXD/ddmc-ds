// 搜索索引（方案 §6、§8）：构建时生成，第一次打开搜索弹窗时才动态加载，不进首屏。
// 设计变量复用文档站设计变量页自己的数据与格式化（data/tokens.ts），链接与取值文本和页面上看到的一致。
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { tsImport } from 'tsx/esm/api'
import type { Plugin } from 'vite'
import type { TokenEntry } from '../src/data/tokens.js'
import type { SearchDoc } from '../src/search/search-core.js'
import { loadNodeContracts } from './contracts-node.js'
import { collectGuides } from './guides-source.js'
import { collectPageNav } from './nav-index-plugin.js'
import { collectStart } from './start-source.js'
import { createDepTracker } from './virtual-module-deps.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
export const SEARCH_INDEX_VIRTUAL_ID = 'virtual:ddmc-search-index'
const RESOLVED_ID = '\0' + SEARCH_INDEX_VIRTUAL_ID

interface TokensModule {
  allCategorizedTokens: TokenEntry[]
  categoryRouteFor: (token: TokenEntry) => string | undefined
  formatTokenValue: (token: TokenEntry, theme?: 'light' | 'dark') => string
  hasDarkValue: (token: TokenEntry) => boolean
}

/** `onRead`：每读一个文件就回调一次它的绝对路径，供插件记下读过哪些文件（见 virtual-module-deps.ts） */
export async function buildSearchDocs(repoRoot: string, onRead?: (file: string) => void): Promise<SearchDoc[]> {
  const { all } = await loadNodeContracts()
  const docs: SearchDoc[] = all.map((c) => ({
    group: c.layer === 'block' ? 'block' : 'component',
    title: c.label,
    subtitle: c.name,
    href: `/components/${c.name}`,
    keywords: [c.name, c.summary],
  }))

  // 设计变量清单来自文档站自己的 data/tokens.ts（它又读 packages/tokens/dist/tokens.json），两个文件都登记
  const tokensModuleFile = join(repoRoot, 'apps/docs/src/data/tokens.ts')
  onRead?.(tokensModuleFile)
  onRead?.(join(repoRoot, 'packages/tokens/dist/tokens.json'))
  const tokens = (await tsImport(pathToFileURL(tokensModuleFile).href, import.meta.url)) as TokensModule
  for (const token of tokens.allCategorizedTokens) {
    const category = tokens.categoryRouteFor(token)
    if (!category) continue
    // 可搜索文字：路径与取值。夜间取值与浅色不同的，夜间取值也收进来（设计变量页两个都写着）：设计负责人 2026-10-14 去掉了设计变量页的页内搜索，
    // 它按浅色、深色两个取值都能找，这里补上夜间取值，按取值查找不丢（只加取值，标题、副标题、链接与分组、排序规则都不变）。
    // 取值单独放在 values（浅色在前，夜间在后；评审修复，2026-10-14）：与 keywords 一样参与匹配，搜索弹窗靠它写出命中的是哪个取值（search-core.ts 的 valueHits）
    const values = [tokens.formatTokenValue(token, 'light')]
    if (tokens.hasDarkValue(token)) values.push(tokens.formatTokenValue(token, 'dark'))
    docs.push({
      group: 'token',
      title: token.label,
      subtitle: token.path,
      href: `/tokens/${category}#token-${token.path}`,
      keywords: [token.path],
      values,
    })
  }

  for (const page of collectPageNav(repoRoot, onRead)) {
    const file = join(repoRoot, 'content/pages', page.id, 'page.json')
    onRead?.(file)
    const config = JSON.parse(readFileSync(file, 'utf8')) as { states?: Record<string, unknown> }
    docs.push({ group: 'page', title: page.title, subtitle: page.id, href: `/pages/${page.id}`, keywords: [page.id, ...Object.keys(config.states ?? {})] })
  }

  // 指南（方案 §6）：按标题与各小节标题搜，不搜正文；每个指南文件都登记（collectGuides 逐篇报告）
  for (const guide of collectGuides(repoRoot, undefined, onRead)) {
    docs.push({ group: 'guide', title: guide.title, subtitle: '指南', href: `/guides/${guide.slug}`, keywords: guide.headings })
  }

  // 快速入门：同指南，按标题与小节标题搜；左侧目录里的外链「Figma」不是文章，不收
  for (const article of collectStart(repoRoot, undefined, onRead)) {
    docs.push({ group: 'start', title: article.title, subtitle: '快速入门', href: `/start/${article.slug}`, keywords: article.headings })
  }
  return docs
}

export function searchIndexPlugin(): Plugin {
  const deps = createDepTracker()
  return {
    name: 'ddmc-docs-search-index',
    resolveId(id) {
      if (id === SEARCH_INDEX_VIRTUAL_ID) return RESOLVED_ID
    },
    async load(id) {
      if (id !== RESOLVED_ID) return
      // 开发服务器：读过的每个 page.json、每个指南文件、设计变量模块与它读取的 tokens.json 记下来，在下面的
      // transform() 里登记为依赖（为什么不在这里登记，见 virtual-module-deps.ts），改动后这个虚拟模块重新求值，
      // 搜索结果即时刷新。已知限制（与导航索引相同）：开发服务器运行期间新建的页面目录、新增的指南文件不会出现在
      // 搜索里，它们还没有被登记，需要重启开发服务器；契约源码不在登记范围内。
      const docs = await deps.track((record) => buildSearchDocs(REPO_ROOT, record))
      return `export const searchDocs = ${JSON.stringify(docs)}\n`
    },
    transform(_code, id) {
      if (id === RESOLVED_ID) deps.register(this)
    },
  }
}
