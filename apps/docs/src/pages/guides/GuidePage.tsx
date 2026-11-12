// 路由 `/guides/:slug`（方案 §7.2）：按需加载并渲染一篇指南。加载、竞态、失败的处理都在 ArticlePage.tsx（快速入门页共用）。
import { allGuides, loadGuide } from '../../data/guides.js'
import { ArticlePage } from './ArticlePage.js'
import type { ArticleLoader } from './ArticlePage.js'

export type GuideLoader = ArticleLoader

/** `load` 只给测试换掉加载函数用（模拟加载失败、控制加载时机）；路由里渲染的 <GuidePage /> 不传，走真实的按需加载 */
export function GuidePage({ load = loadGuide }: { load?: GuideLoader } = {}) {
  return <ArticlePage articles={allGuides} load={load} noun="指南" />
}
