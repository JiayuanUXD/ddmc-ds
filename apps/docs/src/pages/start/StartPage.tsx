// 路由 `/start/:slug`（设计说明 2026-11-10）：按需加载并渲染「快速入门」栏目里的一篇文章。与指南页共用 ArticlePage。
import { allStart, loadStart } from '../../data/start.js'
import { ArticlePage } from '../guides/ArticlePage.js'
import type { ArticleLoader } from '../guides/ArticlePage.js'

/** `load` 只给测试换掉加载函数用；路由里渲染的 <StartPage /> 不传，走真实的按需加载 */
export function StartPage({ load = loadStart }: { load?: ArticleLoader } = {}) {
  return <ArticlePage articles={allStart} load={load} noun="文章" />
}
