import { walk } from '../walk.js'
import { extractEffects } from './effects.js'
import { extractLayout, isAutoLayout } from './layout.js'
import { extractPaints } from './paint.js'
import { extractText } from './text.js'
import type { CensusStats, FigmaNode, Occurrence, SourceStats, SourceTree, WalkContext } from '../types.js'

export type Extractor = (node: FigmaNode, ctx: WalkContext, out: Occurrence[]) => void

export const EXTRACTORS: Extractor[] = [extractPaints, extractEffects, extractText, extractLayout]

/** 组件集、分区是 Figma 的组织性容器：自身的填充、描边、圆角、间距是画布摆放痕迹，不算设计取值，但仍要继续遍历子节点 */
const ORGANISATIONAL_TYPES = new Set(['COMPONENT_SET', 'SECTION'])

export function extractOccurrences(trees: SourceTree[], extractors: Extractor[] = EXTRACTORS): Occurrence[] {
  const out: Occurrence[] = []
  for (const tree of trees) {
    walk(tree, (node, ctx) => {
      if (ORGANISATIONAL_TYPES.has(node.type)) return
      for (const extract of extractors) extract(node, ctx, out)
    })
  }
  return out
}

const CONTAINER_TYPES = new Set(['FRAME', 'COMPONENT'])

/** 各页面的节点数、屏数，以及实例外容器的自动布局使用情况 */
export function collectStats(trees: SourceTree[]): CensusStats {
  const sources: SourceStats[] = []
  let containers = 0
  let autoLayoutContainers = 0
  for (const tree of trees) {
    let nodes = 0
    const frames = new Set<string>()
    walk(tree, (node, ctx) => {
      nodes++
      if (ctx.frame) frames.add(ctx.frame.id)
      const visibleChildren = (node.children ?? []).filter((c) => c.visible !== false).length
      if (!ctx.inInstance && CONTAINER_TYPES.has(node.type) && visibleChildren >= 2) {
        containers++
        if (isAutoLayout(node)) autoLayoutContainers++
      }
    })
    sources.push({ fileKey: tree.fileKey, fileName: tree.fileName, role: tree.role, pageName: tree.pageName, frames: frames.size, nodes })
  }
  return { sources, totalNodes: sources.reduce((sum, s) => sum + s.nodes, 0), containers, autoLayoutContainers }
}
