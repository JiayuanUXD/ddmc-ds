// 快速入门（设计说明 2026-11-10）：读 docs/quick-start 下的 .md，顺序与分组由 src/data/start-order.ts 决定。
// 做法与指南完全相同（collectArticles），只有目录与顺序表不同。
import { START_ORDER } from '../src/data/start-order.js'
import { collectArticles } from './guides-source.js'
import type { ArticleKind, GuideSource } from './guides-source.js'

export const START_KIND: ArticleKind = { dir: 'docs/quick-start', orderName: 'START_GROUPS', orderFile: 'apps/docs/src/data/start-order.ts', noun: '文章' }

/** `onRead`：每读一篇就回调一次它的绝对路径，供插件记下读过哪些文件（见 virtual-module-deps.ts） */
export function collectStart(repoRoot: string, order: readonly string[] = START_ORDER, onRead?: (file: string) => void): GuideSource[] {
  return collectArticles(repoRoot, START_KIND, order, onRead)
}
