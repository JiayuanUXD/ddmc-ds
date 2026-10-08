// 运行时给正文里没有 id 的二、三级标题补 id（跟进计划 F4，补充说明裁定 3）。文档站自己渲染的标题都带 id（React 写的各节标题用
// DocsHeading 算好的 id，指南在构建期由 rehypeHeadingIds 写好，使用规则是 rules-<序号>）；这里只兜底别处来的标题，用的是与指南构建期
// 同一个 slug 函数（heading-slug.ts），重名加 -2、-3，并让开页面上已经被占用的 id。
// 外壳（Shell）一直挂着它，所以补 id 不再依赖本页目录是否显示（1280 以下没有本页目录）；本页目录收集条目时也先调一次。
import { createSlugger } from './heading-slug.js'

/** 要有 id 的标题：二、三级标题，外加组件页使用规则里降级成四级的标题（它们自带 rules-<序号>，见 pages/components/rules-markdown.ts） */
export const ANCHORED_HEADINGS = 'h2, h3, h4[id^="rules-"]'

export function ensureHeadingIds(root: ParentNode): void {
  const missing = [...root.querySelectorAll<HTMLHeadingElement>(ANCHORED_HEADINGS)].filter((heading) => !heading.id)
  if (missing.length === 0) return
  // 文档里已经有的 id（root 不在文档里时，root 里面的也要算上）
  const taken = new Set([...root.querySelectorAll('[id]')].map((element) => element.id))
  const slug = createSlugger((id) => taken.has(id) || document.getElementById(id) !== null)
  for (const heading of missing) {
    heading.id = slug(heading.textContent ?? '')
    taken.add(heading.id)
  }
}
