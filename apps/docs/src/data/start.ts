// 快速入门运行时数据：列表来自 virtual:ddmc-start；正文按 slug 按需加载，由 MDX 插件编译成 React 组件（与 data/guides.ts 同一套做法）。
// 外壳的 Sidebar、页面标题静态引入本文件，所以它是常驻文件：只能带文章列表（slug、标题）。正文经下面非 eager 的 glob
// 各自成为独立的按需 chunk，不进首屏；这里也不能引 @ddmc-ds/tokens、data/content.ts（test/shell-imports.test.ts 守着）。
import { start } from 'virtual:ddmc-start'
import type { GuideContent } from './guides.js'

const startLoaders = import.meta.glob('../../../../docs/quick-start/*.md') as Record<string, () => Promise<{ default: GuideContent }>>

export const allStart: { slug: string; title: string }[] = start

export function findStart(slug: string): { slug: string; title: string } | undefined {
  return allStart.find((a) => a.slug === slug)
}

export async function loadStart(slug: string): Promise<GuideContent | undefined> {
  const key = Object.keys(startLoaders).find((k) => k.endsWith(`/docs/quick-start/${slug}.md`))
  return key ? (await startLoaders[key]!()).default : undefined
}
