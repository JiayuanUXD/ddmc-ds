import { deltaEHex, round2 } from './color.js'
import type { SnapRules } from './rules.js'
import type {
  Candidates, ColorCluster, ColorValue, Distribution, ExactCandidates, NumericScale, Occurrence, ScaleGroup,
  TypographyCandidates, TypographyValue, ValueStat,
} from './types.js'

export const NUMERIC_GROUPS: ScaleGroup[] = ['spacing', 'radius', 'smoothing', 'size.width', 'size.height', 'size.strokeWeight', 'blur', 'opacity']
const PX_GROUPS = new Set<ScaleGroup>(['spacing', 'radius', 'size.width', 'size.height'])
const BASES = [2, 3, 4]

export const pad = (i: number): string => String(i).padStart(2, '0')

/** 透明度比较留出浮点误差 */
export function alphaWithin(a: number, b: number, tolerance: number): boolean {
  return Math.abs(a - b) <= tolerance + 1e-9
}

export function scaleGroup(o: Pick<Occurrence, 'category' | 'prop'>): ScaleGroup {
  return o.category === 'size' ? (`size.${o.prop}` as ScaleGroup) : o.category
}

export function aggregate(occurrences: Occurrence[], sampleLimit = 5): ValueStat[] {
  const map = new Map<string, ValueStat>()
  for (const o of occurrences) {
    const group = scaleGroup(o)
    const id = `${group}|${o.key}`
    let s = map.get(id)
    if (!s) {
      s = { group, key: o.key, value: o.value, count: 0, inInstance: 0, boundVariable: 0, boundStyle: 0, props: {}, samples: [] }
      map.set(id, s)
    }
    s.count++
    if (o.inInstance) s.inInstance++
    if (o.bound === 'variable') s.boundVariable++
    if (o.bound === 'style') s.boundStyle++
    s.props[o.prop] = (s.props[o.prop] ?? 0) + 1
    if (s.samples.length < sampleLimit) s.samples.push(o.source)
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
}

function distribution<T>(entries: { value: T; count: number }[], min: number, compare: (a: T, b: T) => number): Distribution<T> {
  return {
    steps: entries.filter((e) => e.count >= min).sort((a, b) => compare(a.value, b.value)),
    lowFrequency: entries.filter((e) => e.count < min).sort((a, b) => b.count - a.count || compare(a.value, b.value)),
  }
}

function tally<T>(pairs: [T, number][]): { value: T; count: number }[] {
  const m = new Map<T, number>()
  for (const [v, c] of pairs) m.set(v, (m.get(v) ?? 0) + c)
  return [...m.entries()].map(([value, count]) => ({ value, count }))
}

const byNumber = (a: number, b: number): number => a - b

function compareLineHeight(a: number | 'auto', b: number | 'auto'): number {
  if (a === b) return 0
  if (a === 'auto') return -1
  if (b === 'auto') return 1
  return a - b
}

function isMultiple(v: number, base: number): boolean {
  const q = v / base
  return Math.abs(q - Math.round(q)) < 1e-6
}

function buildColors(stats: ValueStat[], rules: SnapRules): Candidates['colors'] {
  const { max, alphaTolerance } = rules.rules.color
  type Draft = { representative: ColorValue; members: ColorCluster['members']; count: number; bound: number }
  const drafts: Draft[] = []
  // stats 已按次数降序：每个取值并入第一个「色差 < max 且透明度一致」的组，否则自成一组
  for (const s of stats) {
    if (s.group !== 'color') continue
    const v = s.value as ColorValue
    const bound = s.boundVariable + s.boundStyle
    const target = drafts.find(
      (d) => alphaWithin(d.representative.alpha, v.alpha, alphaTolerance) && deltaEHex(d.representative.hex, v.hex) < max,
    )
    if (target) {
      target.members.push({ key: s.key, count: s.count, deltaE: round2(deltaEHex(target.representative.hex, v.hex)) })
      target.count += s.count
      target.bound += bound
    } else {
      drafts.push({ representative: v, members: [{ key: s.key, count: s.count, deltaE: 0 }], count: s.count, bound })
    }
  }
  drafts.sort((a, b) => b.count - a.count)
  const toCluster = (d: Draft, id: string): ColorCluster => ({
    id,
    representative: d.representative,
    members: d.members,
    count: d.count,
    boundRatio: round2(d.bound / d.count),
  })
  const min = rules.candidateMinCount
  return {
    clusters: drafts.filter((d) => d.count >= min).map((d, i) => toCluster(d, `color-${pad(i + 1)}`)),
    lowFrequency: drafts.filter((d) => d.count < min).map((d, i) => toCluster(d, `color-lf-${pad(i + 1)}`)),
  }
}

function buildNumeric(stats: ValueStat[], rules: SnapRules): NumericScale[] {
  return NUMERIC_GROUPS.map((group) => {
    const entries = stats.filter((s) => s.group === group).map((s) => ({ value: s.value as number, count: s.count }))
    const positive = entries.filter((e) => e.value > 0)
    const nonPositive = entries.filter((e) => e.value <= 0)
    const positiveTotal = positive.reduce((sum, e) => sum + e.count, 0)
    const dist = distribution(positive, rules.candidateMinCount, byNumber)
    const baseUnits =
      PX_GROUPS.has(group) && positiveTotal > 0
        ? BASES.map((base) => ({
            base,
            share: round2(positive.filter((e) => isMultiple(e.value, base)).reduce((sum, e) => sum + e.count, 0) / positiveTotal),
          }))
        : []
    return {
      group,
      steps: dist.steps,
      lowFrequency: [...dist.lowFrequency, ...nonPositive],
      baseUnits,
      total: entries.reduce((sum, e) => sum + e.count, 0),
    }
  })
}

function buildTypography(stats: ValueStat[], rules: SnapRules): TypographyCandidates {
  const min = rules.candidateMinCount
  const typo = stats.filter((s) => s.group === 'typography')
  const lh = (v: TypographyValue): number => (v.lineHeight === 'auto' ? 0 : v.lineHeight)
  const compareStyle = (a: TypographyValue, b: TypographyValue): number =>
    b.fontSize - a.fontSize || b.fontWeight - a.fontWeight || lh(a) - lh(b)
  const pick = <T>(f: (v: TypographyValue) => T): { value: T; count: number }[] =>
    tally(typo.map((s) => [f(s.value as TypographyValue), s.count] as [T, number]))
  return {
    styles: typo
      .filter((s) => s.count >= min)
      .map((s) => ({ value: s.value as TypographyValue, count: s.count }))
      .sort((a, b) => compareStyle(a.value, b.value))
      .map((e, i) => ({ id: `text-${pad(i + 1)}`, ...e })),
    lowFrequencyStyles: typo.filter((s) => s.count < min).map((s) => ({ value: s.value as TypographyValue, count: s.count })),
    fontSizes: distribution(pick((v) => v.fontSize), min, byNumber),
    fontWeights: distribution(pick((v) => v.fontWeight), min, byNumber),
    lineHeights: distribution(pick((v) => v.lineHeight), min, compareLineHeight),
    fontFamilies: distribution(pick((v) => v.fontFamily), min, (a, b) => a.localeCompare(b)),
  }
}

function buildExact<T>(stats: ValueStat[], group: 'gradient' | 'shadow', min: number): ExactCandidates<T> {
  const entries = stats.filter((s) => s.group === group)
  return {
    items: entries.filter((s) => s.count >= min).map((s, i) => ({ id: `${group}-${pad(i + 1)}`, key: s.key, value: s.value as T, count: s.count })),
    lowFrequency: entries.filter((s) => s.count < min).map((s) => ({ key: s.key, value: s.value as T, count: s.count })),
  }
}

export function buildCandidates(stats: ValueStat[], rules: SnapRules): Candidates {
  return {
    colors: buildColors(stats, rules),
    typography: buildTypography(stats, rules),
    numeric: buildNumeric(stats, rules),
    gradients: buildExact(stats, 'gradient', rules.candidateMinCount),
    shadows: buildExact(stats, 'shadow', rules.candidateMinCount),
  }
}
