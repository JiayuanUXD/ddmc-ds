import { walk } from '../walk.js'
import { extractEffects } from './effects.js'
import { extractPaints } from './paint.js'
import type { FigmaNode, Occurrence, SourceTree, WalkContext } from '../types.js'

export type Extractor = (node: FigmaNode, ctx: WalkContext, out: Occurrence[]) => void

export const EXTRACTORS: Extractor[] = [extractPaints, extractEffects]

export function extractOccurrences(trees: SourceTree[], extractors: Extractor[] = EXTRACTORS): Occurrence[] {
  const out: Occurrence[] = []
  for (const tree of trees) {
    walk(tree, (node, ctx) => {
      for (const extract of extractors) extract(node, ctx, out)
    })
  }
  return out
}
