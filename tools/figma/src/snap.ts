import { alphaWithin } from './cluster.js'
import { colorKey, deltaEHex, round2 } from './color.js'
import { typographyKey } from './extract/text.js'
import type { NumericRule, SnapRules } from './rules.js'
import { SCALE_GROUPS } from './types.js'
import type {
  Candidates, ColorValue, GroupCoverage, NumericScale, ScaleGroup, SnapDecision, SnapResult, TypographyValue, ValueStat,
} from './types.js'

type Verdict = Pick<SnapDecision, 'outcome' | 'target' | 'distance'>

const EXACT = (key: string): Verdict => ({ outcome: 'exact', target: key, distance: 0 })
const NONE: Verdict = { outcome: 'pending', target: null, distance: null }
const EPS = 1e-9

export function ratio(part: number, total: number): number {
  return total === 0 ? 1 : Math.round((part / total) * 10000) / 10000
}

function numericRuleFor(group: ScaleGroup, rules: SnapRules): NumericRule {
  switch (group) {
    case 'spacing':
      return rules.rules.spacing
    case 'radius':
      return rules.rules.radius
    case 'smoothing':
      return rules.rules.smoothing
    case 'blur':
      return rules.rules.blur
    case 'opacity':
      return rules.rules.opacity
    case 'size.strokeWeight':
      return rules.rules.strokeWeight
    default:
      return rules.rules.size // size.width / size.height
  }
}

function snapColor(s: ValueStat, reps: ColorValue[], repKeys: Set<string>, rules: SnapRules): Verdict {
  if (repKeys.has(s.key)) return EXACT(s.key)
  const v = s.value as ColorValue
  let best: { key: string; de: number } | null = null
  for (const r of reps) {
    if (!alphaWithin(r.alpha, v.alpha, rules.rules.color.alphaTolerance)) continue
    const de = deltaEHex(r.hex, v.hex)
    if (!best || de < best.de) best = { key: colorKey(r), de }
  }
  if (!best) return NONE
  return { outcome: best.de < rules.rules.color.max ? 'auto' : 'pending', target: best.key, distance: round2(best.de) }
}

function snapTypography(s: ValueStat, styles: TypographyValue[], styleKeys: Set<string>, rules: SnapRules): Verdict {
  if (styleKeys.has(s.key)) return EXACT(s.key)
  const v = s.value as TypographyValue
  let best: { key: string; diff: number } | null = null
  for (const c of styles) {
    // 方案 §4.4：字号、字重不自动归并——只在字族、字重、字号、字间距都相同时比较行高
    if (c.fontFamily !== v.fontFamily || c.fontWeight !== v.fontWeight || c.fontSize !== v.fontSize || c.letterSpacing !== v.letterSpacing) continue
    if (c.lineHeight === 'auto' || v.lineHeight === 'auto') continue
    const diff = Math.abs(c.lineHeight - v.lineHeight)
    if (!best || diff < best.diff) best = { key: typographyKey(c), diff }
  }
  if (!best) return NONE
  const rule = rules.rules.lineHeight
  const ok = rule.mode === 'abs' && best.diff <= rule.max + EPS
  return { outcome: ok ? 'auto' : 'pending', target: best.key, distance: round2(best.diff) }
}

function snapNumeric(s: ValueStat, scale: NumericScale | undefined, rule: NumericRule): Verdict {
  const v = s.value as number
  const steps = scale?.steps.map((x) => x.value) ?? []
  if (steps.includes(v)) return EXACT(s.key)
  if (steps.length === 0) return NONE
  let best = steps[0]
  for (const step of steps) if (Math.abs(step - v) < Math.abs(best - v)) best = step
  const diff = round2(Math.abs(best - v))
  // 0 和负值不自动归并：候选阶梯本身只由正数取值构成，非正值即便与某个候选很接近也只能待确认
  const ok = v > 0 && rule.mode === 'abs' && diff <= rule.max + EPS
  return { outcome: ok ? 'auto' : 'pending', target: String(best), distance: diff }
}

export function simulateSnap(stats: ValueStat[], candidates: Candidates, rules: SnapRules): SnapResult {
  const reps = candidates.colors.clusters.map((c) => c.representative)
  const repKeys = new Set(reps.map(colorKey))
  const styles = candidates.typography.styles.map((s) => s.value)
  const styleKeys = new Set(styles.map(typographyKey))
  const gradientKeys = new Set(candidates.gradients.items.map((i) => i.key))
  const shadowKeys = new Set(candidates.shadows.items.map((i) => i.key))

  const decisions: SnapDecision[] = stats.map((s) => {
    let verdict: Verdict
    switch (s.group) {
      case 'color':
        verdict = snapColor(s, reps, repKeys, rules)
        break
      case 'typography':
        verdict = snapTypography(s, styles, styleKeys, rules)
        break
      case 'gradient':
        verdict = gradientKeys.has(s.key) ? EXACT(s.key) : NONE
        break
      case 'shadow':
        verdict = shadowKeys.has(s.key) ? EXACT(s.key) : NONE
        break
      default:
        verdict = snapNumeric(s, candidates.numeric.find((scale) => scale.group === s.group), numericRuleFor(s.group, rules))
    }
    return { group: s.group, key: s.key, count: s.count, ...verdict }
  })

  const coverage: GroupCoverage[] = []
  for (const group of SCALE_GROUPS) {
    const list = decisions.filter((d) => d.group === group)
    if (list.length === 0) continue
    const sum = (outcome: SnapDecision['outcome']): number =>
      list.filter((d) => d.outcome === outcome).reduce((total, d) => total + d.count, 0)
    const exact = sum('exact')
    const auto = sum('auto')
    const pending = sum('pending')
    const total = exact + auto + pending
    coverage.push({ group, total, exact, auto, pending, coverage: ratio(exact + auto, total) })
  }
  const total = coverage.reduce((sum, c) => sum + c.total, 0)
  const covered = coverage.reduce((sum, c) => sum + c.exact + c.auto, 0)
  return { decisions, coverage, overall: ratio(covered, total) }
}
