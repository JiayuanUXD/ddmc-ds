// 指南运行时数据：列表来自 virtual:ddmc-guides；正文按 slug 按需加载，由 MDX 插件编译成 React 组件。
// 外壳的 Sidebar 静态引入本文件，所以它是常驻文件：只能带指南列表（slug、标题）。正文经下面非 eager 的 glob
// 各自成为独立的按需 chunk，不进首屏；这里也不能引 @ddmc-ds/tokens、data/content.ts（test/shell-imports.test.ts 守着）。
import type { ComponentType } from 'react'
import { guides } from 'virtual:ddmc-guides'

const guideLoaders = import.meta.glob('../../../../docs/guides/*.{md,mdx}') as Record<string, () => Promise<{ default: ComponentType }>>

export const allGuides: { slug: string; title: string }[] = guides

export async function loadGuide(slug: string): Promise<ComponentType | undefined> {
  const key = Object.keys(guideLoaders).find((k) => k.endsWith(`/docs/guides/${slug}.mdx`) || k.endsWith(`/docs/guides/${slug}.md`))
  return key ? (await guideLoaders[key]!()).default : undefined
}
