import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { colorKey } from '../src/color.js'
import { aggregate, buildCandidates, NUMERIC_GROUPS, scaleGroup } from '../src/cluster.js'
import { loadSnapRules, parseSnapRules } from '../src/rules.js'
import { occ } from './helpers.js'

const rules = parseSnapRules(JSON.parse(readFileSync(new URL('../snap-rules.json', import.meta.url), 'utf8')))

// final-fix E4：同 packages/page/test/content.test.ts 顶部注释的 D7 做法——每个 mkdtempSync 都要有
// 配对的清理，否则每次跑测试都会在系统临时目录下留一个不会自己消失的目录。
const createdDirs: string[] = []
function mkTmp(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  createdDirs.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of createdDirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

describe('取舍规则', () => {
  it('仓库里的规则文件符合方案 §4.4', () => {
    expect(rules.candidateMinCount).toBe(3)
    expect(rules.rules.color).toEqual({ mode: 'deltaE', max: 2, alphaTolerance: 0.01 })
    expect(rules.rules.spacing).toEqual({ mode: 'abs', max: 1 })
    expect(rules.rules.lineHeight).toEqual({ mode: 'abs', max: 1 })
    expect(rules.rules.fontSize).toEqual({ mode: 'exact' })
    expect(rules.rules.shadow).toEqual({ mode: 'exact' })
    expect(rules.rules.strokeWeight).toEqual({ mode: 'exact' })
  })
  it('格式错误时报出文件路径', () => {
    const dir = mkTmp('snap-rules-')
    const file = join(dir, 'bad.json')
    const bad = JSON.parse(JSON.stringify(rules))
    bad.rules.fontSize = { mode: 'abs', max: 1 }
    writeFileSync(file, JSON.stringify(bad))
    expect(() => loadSnapRules(file)).toThrow('取舍规则文件格式错误')
    expect(() => loadSnapRules(file)).toThrow(file)
  })
})

describe('aggregate', () => {
  it('按「分组 + 取值键」汇总，尺寸按属性分组，按次数降序，示例数量受限', () => {
    expect(scaleGroup({ category: 'size', prop: 'height' })).toBe('size.height')
    expect(scaleGroup({ category: 'color', prop: 'fill' })).toBe('color')
    const stats = aggregate(
      [
        ...occ({ category: 'size', prop: 'height', key: '44', value: 44 }, 3),
        ...occ({ category: 'color', prop: 'fill', key: '#000000', value: { hex: '#000000', alpha: 1 }, bound: 'variable', inInstance: true }),
        ...occ({ category: 'color', prop: 'text', key: '#000000', value: { hex: '#000000', alpha: 1 }, bound: 'style' }),
      ],
      2,
    )
    expect(stats.map((s) => [s.group, s.key, s.count])).toEqual([
      ['size.height', '44', 3],
      ['color', '#000000', 2],
    ])
    expect(stats[1]).toMatchObject({ inInstance: 1, boundVariable: 1, boundStyle: 1, props: { fill: 1, text: 1 } })
    expect(stats[0].samples).toHaveLength(2)
  })
})

describe('buildCandidates', () => {
  it('颜色：色差 < 2 且透明度一致的归为一组，出现次数不足的列为低频', () => {
    const { colors } = buildCandidates(
      aggregate([
        ...occ({ category: 'color', prop: 'fill', key: '#1A1A1A', value: { hex: '#1A1A1A', alpha: 1 } }, 10),
        ...occ({ category: 'color', prop: 'text', key: '#1B1B1B', value: { hex: '#1B1B1B', alpha: 1 }, bound: 'style' }, 2),
        ...occ({ category: 'color', prop: 'fill', key: '#1A1A1A@0.5', value: { hex: '#1A1A1A', alpha: 0.5 } }, 4),
        ...occ({ category: 'color', prop: 'fill', key: '#FF0000', value: { hex: '#FF0000', alpha: 1 } }, 1),
      ]),
      rules,
    )
    expect(colors.clusters.map((c) => [c.id, colorKey(c.representative), c.count, c.members.map((m) => m.key), c.boundRatio])).toEqual([
      ['color-01', '#1A1A1A', 12, ['#1A1A1A', '#1B1B1B'], 0.17],
      ['color-02', '#1A1A1A@0.5', 4, ['#1A1A1A@0.5'], 0],
    ])
    expect(colors.lowFrequency.map((c) => colorKey(c.representative))).toEqual(['#FF0000'])
  })

  it('数值：出现 ≥ 3 次的正数为候选档，其余（含负数）为低频，并给出基数分析', () => {
    const { numeric } = buildCandidates(
      aggregate([
        ...occ({ category: 'spacing', prop: 'itemSpacing', key: '3', value: 3 }, 5),
        ...occ({ category: 'spacing', prop: 'paddingLeft', key: '6', value: 6 }, 8),
        ...occ({ category: 'spacing', prop: 'itemSpacing', key: '9', value: 9 }, 4),
        ...occ({ category: 'spacing', prop: 'itemSpacing', key: '13', value: 13 }, 1),
        ...occ({ category: 'spacing', prop: 'itemSpacing', key: '-2', value: -2 }, 1),
        ...occ({ category: 'opacity', prop: 'layer', key: '0.5', value: 0.5 }, 3),
      ]),
      rules,
    )
    expect(numeric.map((s) => s.group)).toEqual(NUMERIC_GROUPS)
    const spacing = numeric.find((s) => s.group === 'spacing')!
    expect(spacing.steps).toEqual([{ value: 3, count: 5 }, { value: 6, count: 8 }, { value: 9, count: 4 }])
    expect(spacing.lowFrequency).toEqual([{ value: 13, count: 1 }, { value: -2, count: 1 }])
    expect(spacing.baseUnits).toEqual([{ base: 2, share: 0.44 }, { base: 3, share: 0.94 }, { base: 4, share: 0 }])
    expect(spacing.total).toBe(19)
    const opacity = numeric.find((s) => s.group === 'opacity')!
    expect(opacity.steps).toEqual([{ value: 0.5, count: 3 }])
    expect(opacity.baseUnits).toEqual([])
  })

  it('文字样式：组合候选按字号、字重降序编号，并给出字号、字重、行高、字族的分布', () => {
    const T = (w: number, size: number, lh: number, times: number) =>
      occ({ category: 'typography', prop: 'text', key: `PingFang SC|${w}|${size}|${lh}|0`, value: { fontFamily: 'PingFang SC', fontWeight: w, fontSize: size, lineHeight: lh, letterSpacing: 0 } }, times)
    const { typography } = buildCandidates(aggregate([...T(400, 14, 20, 3), ...T(500, 14, 20, 4), ...T(400, 12, 18, 1)]), rules)
    expect(typography.styles.map((s) => [s.id, s.value.fontWeight, s.value.fontSize, s.count])).toEqual([
      ['text-01', 500, 14, 4],
      ['text-02', 400, 14, 3],
    ])
    expect(typography.lowFrequencyStyles).toHaveLength(1)
    expect(typography.fontSizes).toEqual({ steps: [{ value: 14, count: 7 }], lowFrequency: [{ value: 12, count: 1 }] })
    expect(typography.fontWeights.steps).toEqual([{ value: 400, count: 4 }, { value: 500, count: 4 }])
    expect(typography.lineHeights).toEqual({ steps: [{ value: 20, count: 7 }], lowFrequency: [{ value: 18, count: 1 }] })
    expect(typography.fontFamilies.steps).toEqual([{ value: 'PingFang SC', count: 8 }])
  })

  it('阴影、渐变：只按完全一致分组', () => {
    const sh = (key: string, times: number) =>
      occ({ category: 'shadow', prop: 'effect', key, value: { type: 'DROP_SHADOW', x: 0, y: 2, blur: 8, spread: 0, color: { hex: '#000000', alpha: 0.1 } } }, times)
    const { shadows, gradients } = buildCandidates(aggregate([...sh('A', 3), ...sh('B', 1)]), rules)
    expect(shadows.items.map((i) => [i.id, i.key, i.count])).toEqual([['shadow-01', 'A', 3]])
    expect(shadows.lowFrequency.map((i) => i.key)).toEqual(['B'])
    expect(gradients).toEqual({ items: [], lowFrequency: [] })
  })
})
