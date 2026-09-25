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

/**
 * extraOccurrences：不来自 FigmaNode 树、但已经是普查取值记录的数据（如 ddds-source.ts 扫描旧仓库源码得到的
 * 结果）——additively 并入取值统计与候选阶梯，但不参与 stats（节点/屏计数）与 structures（候选组件），
 * 这两项本来就是「树」的概念，源码扫描没有对应的节点树。
 */
export function analyze(
  trees: SourceTree[],
  rules: SnapRules,
  structure: { minOccurrences: number; minNodes: number },
  extraOccurrences: Occurrence[] = [],
): AnalysisCore {
  const occurrences = [...extractOccurrences(trees), ...extraOccurrences]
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
