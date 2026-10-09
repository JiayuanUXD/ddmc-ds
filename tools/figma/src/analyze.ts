import { aggregate, buildCandidates } from './cluster.js'
import { collectStats, extractOccurrences } from './extract/index.js'
import { analyzeStructures } from './fingerprint.js'
import type { SnapRules } from './rules.js'
import { simulateSnap } from './snap.js'
import type { AnalysisCore, FrameUnbound, Occurrence, SourceTree } from './types.js'

/** 按屏统计未绑定变量或样式的取值；实例内部的取值由组件负责，不计入各屏 */
export function unboundByFrame(occurrences: Occurrence[], limit = 50): FrameUnbound[] {
  const map = new Map<string, FrameUnbound>()
  for (const o of occurrences) {
    if (o.inInstance || !o.source.frameId) continue
    const id = `${o.source.fileKey}|${o.source.frameId}`
    let f = map.get(id)
    if (!f) {
      f = { fileKey: o.source.fileKey, pageName: o.source.pageName, frameId: o.source.frameId, frameName: o.source.frameName ?? '', total: 0, unbound: 0 }
      map.set(id, f)
    }
    f.total++
    if (o.bound === null) f.unbound++
  }
  return [...map.values()].sort((a, b) => b.unbound - a.unbound || a.frameName.localeCompare(b.frameName)).slice(0, limit)
}

export function analyze(trees: SourceTree[], rules: SnapRules, structure: { minOccurrences: number; minNodes: number }): AnalysisCore {
  const occurrences = extractOccurrences(trees)
  const values = aggregate(occurrences)
  const candidates = buildCandidates(values, rules)
  return {
    stats: collectStats(trees),
    occurrenceCount: occurrences.length,
    boundCount: occurrences.filter((o) => o.bound !== null).length,
    values,
    candidates,
    snap: simulateSnap(values, candidates, rules),
    structures: analyzeStructures(trees, structure),
    unboundFrames: unboundByFrame(occurrences),
  }
}
