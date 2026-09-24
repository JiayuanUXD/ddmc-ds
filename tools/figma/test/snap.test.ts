import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { aggregate, buildCandidates } from '../src/cluster.js'
import { parseSnapRules } from '../src/rules.js'
import { ratio, simulateSnap } from '../src/snap.js'
import type { Occurrence, TypographyValue } from '../src/types.js'
import { occ } from './helpers.js'

const rules = parseSnapRules(JSON.parse(readFileSync(new URL('../snap-rules.json', import.meta.url), 'utf8')))

const C = (hex: string, alpha: number, times: number) =>
  occ({ category: 'color', prop: 'fill', key: alpha === 1 ? hex : `${hex}@${alpha}`, value: { hex, alpha } }, times)
const S = (v: number, times: number) => occ({ category: 'spacing', prop: 'itemSpacing', key: String(v), value: v }, times)
const T = (w: number, size: number, lh: number, times: number) => {
  const value: TypographyValue = { fontFamily: 'F', fontWeight: w, fontSize: size, lineHeight: lh, letterSpacing: 0 }
  return occ({ category: 'typography', prop: 'text', key: `F|${w}|${size}|${lh}|0`, value }, times)
}
const G = (key: string, times: number) =>
  occ({ category: 'gradient', prop: 'fill', key, value: { type: 'GRADIENT_LINEAR', stops: [] } }, times)

function simulate(occurrences: Occurrence[]) {
  const stats = aggregate(occurrences)
  const result = simulateSnap(stats, buildCandidates(stats, rules), rules)
  const by = (key: string) => result.decisions.find((d) => d.key === key)!
  return { result, by }
}

describe('simulateSnap', () => {
  it('颜色：与代表色一致为 exact；色差 < 2 自动归并；否则待确认；透明度对不上时没有可比候选', () => {
    const { by } = simulate([
      ...C('#1A1A1A', 1, 10),
      ...C('#1B1B1B', 1, 1),
      ...C('#1A1A1A', 0.5, 4),
      ...C('#FF0000', 1, 1),
      ...C('#1A1A1A', 0.3, 1),
    ])
    expect(by('#1A1A1A')).toMatchObject({ outcome: 'exact', target: '#1A1A1A', distance: 0 })
    expect(by('#1B1B1B')).toMatchObject({ outcome: 'auto', target: '#1A1A1A' })
    expect(by('#1B1B1B').distance).toBeLessThan(2)
    expect(by('#1A1A1A@0.5')).toMatchObject({ outcome: 'exact' })
    expect(by('#FF0000')).toMatchObject({ outcome: 'pending', target: '#1A1A1A' })
    expect(by('#1A1A1A@0.3')).toMatchObject({ outcome: 'pending', target: null, distance: null })
  })

  it('间距：离候选档 ≤ 1px 自动归并，更远的待确认，并给出分组覆盖率', () => {
    const { by, result } = simulate([...S(12, 5), ...S(13, 1), ...S(16, 1)])
    expect(by('12')).toMatchObject({ outcome: 'exact' })
    expect(by('13')).toMatchObject({ outcome: 'auto', target: '12', distance: 1 })
    expect(by('16')).toMatchObject({ outcome: 'pending', target: '12', distance: 4 })
    expect(result.coverage.find((c) => c.group === 'spacing')).toEqual({
      group: 'spacing', total: 7, exact: 5, auto: 1, pending: 1, coverage: 0.8571,
    })
  })

  it('文字样式：只有行高相差 ≤ 1px 才自动归并；字重不同一律待确认', () => {
    const { by } = simulate([...T(400, 14, 20, 3), ...T(400, 14, 21, 1), ...T(400, 14, 22.5, 1), ...T(500, 14, 20, 1)])
    expect(by('F|400|14|20|0')).toMatchObject({ outcome: 'exact' })
    expect(by('F|400|14|21|0')).toMatchObject({ outcome: 'auto', target: 'F|400|14|20|0', distance: 1 })
    expect(by('F|400|14|22.5|0')).toMatchObject({ outcome: 'pending', target: 'F|400|14|20|0', distance: 2.5 })
    expect(by('F|500|14|20|0')).toMatchObject({ outcome: 'pending', target: null })
  })

  it('渐变：只接受与候选完全一致', () => {
    const { by } = simulate([...G('X', 3), ...G('Y', 1)])
    expect(by('X').outcome).toBe('exact')
    expect(by('Y')).toMatchObject({ outcome: 'pending', target: null })
  })

  it('总体覆盖率按出现次数加权；没有数据时为 1', () => {
    const { result } = simulate([...S(12, 3), ...S(20, 1)])
    expect(result.overall).toBe(0.75)
    expect(ratio(0, 0)).toBe(1)
  })
})
