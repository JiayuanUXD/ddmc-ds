// 「快速入门」栏目的目录：两组，每组按顺序列文章（slug）或外链。
// docs/quick-start 下每个 .md 都必须出现在这里，不能多也不能少（scripts/guides-source.ts 的 collectArticles 校验，scripts/start-source.ts）。
// 新增文章时在这里登记。外壳常驻文件（Sidebar、栏目标签、页面标题都引它），所以只放纯数据，不引任何运行时依赖。

/** 设计稿 UI Kits 文件（设计负责人 2026-11-10 提供，原样使用）：左侧目录里的「Figma」点了在新标签页打开它 */
export const FIGMA_UI_KITS_URL = 'https://www.figma.com/design/AJikPirZmrpaP59L6Gqhnn/DDMC-APP-UI-Kits?node-id=25699-12512&t=9feXNTTNAsvNq2a1-1'

export type StartItem = { slug: string } | { label: string; external: string }

export interface StartGroup {
  title: string
  items: StartItem[]
}

export const START_GROUPS: StartGroup[] = [
  {
    title: '概览',
    items: [{ slug: 'introduction' }, { slug: 'quick-start' }, { slug: 'design-principles' }, { slug: 'cli' }, { slug: 'npm' }, { label: 'Figma', external: FIGMA_UI_KITS_URL }],
  },
  {
    title: '面向智能体的 UI',
    items: [{ slug: 'agent-skills' }, { slug: 'agents-md' }, { slug: 'claude-md' }, { slug: 'design-md' }, { slug: 'llms-txt' }],
  },
]

/** 文章的先后顺序（外链不算），也是栏目标签指向的第一篇 */
export const START_ORDER: string[] = START_GROUPS.flatMap((group) => group.items.flatMap((item) => ('slug' in item ? [item.slug] : [])))
