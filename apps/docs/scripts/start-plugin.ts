// virtual:ddmc-start：「快速入门」栏目的文章列表（slug、标题），与 virtual:ddmc-guides 同一套做法（articleListPlugin）。
// 外壳常驻（Sidebar 经 data/start.ts 引它），只带 slug 与标题；正文由 MDX 插件按需编译，小节标题只给搜索索引用。
import type { Plugin } from 'vite'
import { articleListPlugin } from './guides-plugin.js'
import { collectStart } from './start-source.js'

export const START_VIRTUAL_ID = 'virtual:ddmc-start'

export function startPlugin(): Plugin {
  return articleListPlugin({
    name: 'ddmc-docs-start',
    virtualId: START_VIRTUAL_ID,
    exportName: 'start',
    collect: (repoRoot, record) => collectStart(repoRoot, undefined, record),
  })
}
