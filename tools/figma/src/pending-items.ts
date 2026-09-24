import type { PendingItem } from '@ddmc-ds/governance'
import { GROUP_LABELS, groupAnchor, structureTitle } from './labels.js'
import { pct } from './report-md.js'
import type { AnalysisResult, ScaleGroup } from './types.js'

function list(values: (number | string)[], limit = 20): string {
  if (values.length === 0) return '无'
  const shown = values.slice(0, limit).join(' / ')
  return values.length > limit ? `${shown} 等 ${values.length} 档` : shown
}

/** 由普查结果生成阶段 0 的待确认项：各类候选阶梯（每类一条，批量确认）与每组候选组件 */
export function censusItems(r: AnalysisResult, reportRef: string): PendingItem[] {
  const items: PendingItem[] = []
  const coverage = (group: ScaleGroup): string => pct(r.snap.coverage.find((c) => c.group === group)?.coverage ?? 0)
  const ref = (anchor: string): string => `${reportRef}#${anchor}`

  const colors = r.candidates.colors
  if (colors.clusters.length + colors.lowFrequency.length > 0) {
    items.push({
      id: 'scale.color',
      phase: 0,
      kind: 'scale',
      title: '候选色板',
      summary: `${colors.clusters.length} 个候选色，低频 ${colors.lowFrequency.length} 个；候选覆盖率 ${coverage('color')}`,
      ref: ref(groupAnchor('color')),
    })
  }

  const t = r.candidates.typography
  if (t.styles.length + t.lowFrequencyStyles.length > 0) {
    items.push({
      id: 'scale.textStyles',
      phase: 0,
      kind: 'scale',
      title: '候选文字样式',
      summary:
        `${t.styles.length} 个组合；字号 ${list(t.fontSizes.steps.map((s) => s.value))}；` +
        `字重 ${list(t.fontWeights.steps.map((s) => s.value))}；行高 ${list(t.lineHeights.steps.map((s) => s.value))}；` +
        `候选覆盖率 ${coverage('typography')}`,
      ref: ref(groupAnchor('typography')),
    })
  }

  for (const scale of r.candidates.numeric) {
    if (scale.total === 0) continue
    const best = [...scale.baseUnits].sort((a, b) => b.share - a.share || b.base - a.base)[0]
    const base = best && best.share > 0 ? `；以 ${best.base} 为基数覆盖 ${pct(best.share)}` : ''
    items.push({
      id: `scale.${scale.group}`,
      phase: 0,
      kind: 'scale',
      title: `候选${GROUP_LABELS[scale.group]}阶梯`,
      summary: `候选：${list(scale.steps.map((s) => s.value))}${base}；候选覆盖率 ${coverage(scale.group)}`,
      ref: ref(groupAnchor(scale.group)),
    })
  }

  const exact: ['gradient' | 'shadow', number, number][] = [
    ['gradient', r.candidates.gradients.items.length, r.candidates.gradients.lowFrequency.length],
    ['shadow', r.candidates.shadows.items.length, r.candidates.shadows.lowFrequency.length],
  ]
  for (const [group, count, low] of exact) {
    if (count + low === 0) continue
    items.push({
      id: `scale.${group}`,
      phase: 0,
      kind: 'scale',
      title: `候选${GROUP_LABELS[group]}`,
      summary: `${count} 个候选，低频 ${low} 个；候选覆盖率 ${coverage(group)}`,
      ref: ref(groupAnchor(group)),
    })
  }

  for (const g of r.structures.candidates) {
    const detached = g.detachedFrom ? `；与库组件「${g.detachedFrom}」结构一致` : ''
    items.push({
      id: g.id,
      phase: 0,
      kind: 'component',
      title: `候选组件：${structureTitle(g.names)}`,
      summary: `出现 ${g.count} 次，分布在 ${g.frames} 屏：${g.screens.join('、')}${detached}`,
      ref: ref(`component-${g.hash}`),
    })
  }
  return items
}
