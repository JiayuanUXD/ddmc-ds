import { readFileSync } from 'node:fs'
import { mergeItems } from '@ddmc-ds/governance'
import { describe, expect, it } from 'vitest'
import { analyze } from '../src/analyze.js'
import { censusItems } from '../src/pending-items.js'
import { parseSnapRules } from '../src/rules.js'
import type { AnalysisResult, FigmaNode } from '../src/types.js'
import { n, tree } from './helpers.js'

const rules = parseSnapRules(JSON.parse(readFileSync(new URL('../snap-rules.json', import.meta.url), 'utf8')))

const spacingNode = (id: string, value: number): FigmaNode => n('FRAME', id, { layoutMode: 'HORIZONTAL', itemSpacing: value })

function buildResult(values: number[]): AnalysisResult {
  const frame = n('FRAME', '1:1', { name: '屏一', children: values.map((v, i) => spacingNode(`1:${i + 2}`, v)) })
  const core = analyze([tree([frame])], rules, { minOccurrences: 3, minNodes: 3 })
  return { ...core, generatedAt: '2026-09-24T00:00:00.000Z', sources: [], images: {} }
}

describe('censusItems：digest 与 detail', () => {
  it('digest 是 12 位十六进制；候选阶梯的内容（含低频列表）变化时 digest 也跟着变', () => {
    const a = censusItems(buildResult([12, 12, 12]), 'governance/census/2026-09-24/report.html', 0)
    const b = censusItems(buildResult([12, 12, 12, 16]), 'governance/census/2026-09-24/report.html', 0)
    const spacingA = a.find((i) => i.id === 'scale.spacing')!
    const spacingB = b.find((i) => i.id === 'scale.spacing')!
    expect(spacingA.digest).toMatch(/^[0-9a-f]{12}$/)
    expect(spacingA.detail).toBeTruthy()
    expect(spacingA.digest).not.toBe(spacingB.digest)
    expect(spacingA.detail).not.toBe(spacingB.detail)
  })

  it('内容完全一样时 digest 也一样（幂等）', () => {
    const a = censusItems(buildResult([12, 12, 12]), 'ref', 0).find((i) => i.id === 'scale.spacing')!
    const b = censusItems(buildResult([12, 12, 12]), 'ref', 0).find((i) => i.id === 'scale.spacing')!
    expect(a.digest).toBe(b.digest)
    expect(a.detail).toBe(b.detail)
  })

  it('phase 参数写入每一条生成的待确认项', () => {
    const items = censusItems(buildResult([12, 12, 12]), 'ref', 2)
    expect(items.length).toBeGreaterThan(0)
    expect(items.every((i) => i.phase === 2)).toBe(true)
  })
})

describe('已决定的候选阶梯内容变化后，与 mergeItems 集成时会被重新提请确认', () => {
  it('spacing 候选内容变化时，已经 accepted 的 scale.spacing 被重新放回待确认列表', () => {
    const before = censusItems(buildResult([12, 12, 12]), 'ref', 0)
    const spacingBefore = before.find((i) => i.id === 'scale.spacing')!
    const decisions = {
      version: 1 as const,
      decisions: [{ ...spacingBefore, status: 'accepted' as const, note: '', decidedAt: '2026-09-24' }],
    }

    const after = censusItems(buildResult([12, 12, 12, 16]), 'ref', 0)
    const merged = mergeItems({ version: 1, items: [] }, decisions, after, { replaceKinds: ['scale', 'component'] })
    expect(merged.reraised).toContain('scale.spacing')
    expect(merged.file.items.map((i) => i.id)).toContain('scale.spacing')
  })

  it('spacing 候选内容不变时，已经 accepted 的 scale.spacing 不会重新出现', () => {
    const before = censusItems(buildResult([12, 12, 12]), 'ref', 0)
    const spacingBefore = before.find((i) => i.id === 'scale.spacing')!
    const decisions = {
      version: 1 as const,
      decisions: [{ ...spacingBefore, status: 'accepted' as const, note: '', decidedAt: '2026-09-24' }],
    }
    const after = censusItems(buildResult([12, 12, 12]), 'ref', 0)
    const merged = mergeItems({ version: 1, items: [] }, decisions, after, { replaceKinds: ['scale', 'component'] })
    expect(merged.reraised).toEqual([])
    expect(merged.file.items.map((i) => i.id)).not.toContain('scale.spacing')
  })
})
