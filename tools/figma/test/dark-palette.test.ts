// 组件暗黑模式 D1（docs/superpowers/plans/2026-10-09-dark-mode.md）：暗色原始色补齐里写进说明的色差，在这里按本仓库的 ΔE2000 实现复算。
// 规则（计划 D1、补充裁定 2）：对照表（Figma J8ggVhfJYKHceGctw21hOo 7256:28010）的夜间值在原始色层没有时，与已有原始色色差 ΔE2000 < 2
// （自动合并阈值，snap-rules.json 的 color.max）就复用那个原始色、写明 ΔE；否则按取值插进色阶登记新档位，写明与最近原始色的 ΔE。
// 取值与出处本身由 packages/tokens/test/dark-mode.test.ts 钉住；这里只核对说明里的色差是真的。
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SEEDS } from '@ddmc-ds/governance'
import { loadTokenManifest } from '@ddmc-ds/tokens/manifest'
import { describe, expect, it } from 'vitest'
import { deltaEHex } from '../src/color.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const MERGE_MAX = (JSON.parse(readFileSync(join(REPO_ROOT, 'tools/figma/snap-rules.json'), 'utf8')) as { rules: { color: { max: number } } }).rules.color.max
const FIGMA_KEY = 'J8ggVhfJYKHceGctw21hOo'

const manifest = loadTokenManifest(join(REPO_ROOT, 'packages/tokens/dist/tokens.json'))
const primitives = manifest.tokens.filter((t) => t.tier === 'primitive' && t.type === 'color' && /^#[0-9A-F]{6}$/i.test(String(t.value)))
const valueOf = new Map(primitives.map((t) => [t.path, String(t.value)]))

/** 说明里写色差的固定句式：「#夜间值 与 color.<原始色> (#取值) 色差 ΔE2000 = N.NN」 */
const REUSE_CLAIM = /(#[0-9A-F]{6}) 与 (color\.[a-z0-9.-]+) \((#[0-9A-F]{6})\) 色差 ΔE2000 = (\d+\.\d{2})/g
/** 新档位说明里写最近原始色的固定句式：「与最近的原始色 color.<原始色> (#取值) 色差 ΔE2000 = N.NN」 */
const NEAREST_CLAIM = /与最近的原始色 (color\.[a-z0-9.-]+) \((#[0-9A-F]{6})\) 色差 ΔE2000 = (\d+\.\d{2})/

/** semantic/color.dark.json 的全部条目：路径、引用、说明 */
function darkEntries(): { path: string; value: string; description: string }[] {
  const out: { path: string; value: string; description: string }[] = []
  const walk = (node: unknown, prefix: string[]): void => {
    if (!node || typeof node !== 'object') return
    const n = node as Record<string, unknown>
    if ('$value' in n) {
      out.push({ path: prefix.join('.'), value: JSON.stringify(n.$value), description: String(n.$description ?? '') })
      return
    }
    for (const [k, v] of Object.entries(n)) if (!k.startsWith('$')) walk(v, [...prefix, k])
  }
  walk(JSON.parse(readFileSync(join(REPO_ROOT, 'packages/tokens/src/semantic/color.dark.json'), 'utf8')), [])
  return out
}

describe('暗色原始色补齐的色差（暗黑模式 D1）', () => {
  it('复用：说明里写的「夜间值与已有原始色的色差」按 ΔE2000 复算一致且小于合并阈值，这一条确实引用那个原始色', () => {
    const claims = darkEntries().flatMap((e) => [...e.description.matchAll(REUSE_CLAIM)].map((m) => ({ entry: e, night: m[1]!, path: m[2]!, hex: m[3]!, de: m[4]! })))
    // 对照表里 4 个夜间值落在已有原始色的合并阈值内：#F9F9F9（文字·主要、图标·主要）、#0C0C0C（页面底）、#1F1F1F（卡片底）被语义颜色用到，
    // 说明写在 color.dark.json 里；#515151 语义颜色没用到，见下一条
    expect(new Set(claims.map((c) => c.night))).toEqual(new Set(['#F9F9F9', '#0C0C0C', '#1F1F1F']))
    for (const c of claims) {
      expect(valueOf.get(c.path), `${c.entry.path}：${c.path} 的取值`).toBe(c.hex)
      expect(deltaEHex(c.night, c.hex).toFixed(2), `${c.entry.path}：${c.night} 与 ${c.path}`).toBe(c.de)
      expect(Number(c.de)).toBeLessThan(MERGE_MAX)
      expect(c.entry.value, `${c.entry.path} 应该引用 ${c.path}`).toBe(JSON.stringify(`{${c.path}}`))
    }
  })

  it('新登记的暗色原始色：说明写出处与最近原始色的色差，复算一致且不小于合并阈值（否则应该复用）', () => {
    const added = primitives.filter((t) => (t.description ?? '').includes(FIGMA_KEY))
    expect(added.map((t) => t.path).sort()).toEqual([
      'color.blue.900', 'color.blue.950', 'color.green.800', 'color.green.900', 'color.neutral.400', 'color.neutral.650',
      'color.neutral.800', 'color.orange.800', 'color.orange.900', 'color.rank-gold.850', 'color.red.900', 'color.red.950',
    ])
    for (const t of added) {
      const value = String(t.value)
      const nearest = primitives
        .filter((o) => o.path !== t.path)
        .map((o) => ({ path: o.path, hex: String(o.value), de: deltaEHex(value, String(o.value)) }))
        .sort((a, b) => a.de - b.de)[0]!
      const claim = NEAREST_CLAIM.exec(t.description ?? '')
      expect(claim, `${t.path} 的说明要写与最近原始色的色差`).not.toBeNull()
      expect([claim![1], claim![2], claim![3]], t.path).toEqual([nearest.path, nearest.hex, nearest.de.toFixed(2)])
      expect(nearest.de, `${t.path} 与 ${nearest.path} 色差小于合并阈值，应该复用`).toBeGreaterThanOrEqual(MERGE_MAX)
    }
  })

  it('#515151（#CCCCCC 的夜间值，语义颜色没用到）复用 color.neutral.700：写在治理项 tokens.darkPalette 里，色差复算一致且小于合并阈值', () => {
    // 不写进 neutral.700 自己的说明：那是浅色原始色，改说明会改动 Figma 回写的浅色部分
    const palette = (SEEDS[6] ?? []).find((i) => i.id === 'tokens.darkPalette')
    expect(palette, '缺治理项 tokens.darkPalette').toBeDefined()
    const claim = [...(palette!.detail ?? '').matchAll(REUSE_CLAIM)].find((m) => m[1] === '#515151')
    expect(claim, 'tokens.darkPalette 要写 #515151 复用 color.neutral.700').toBeDefined()
    expect([claim![2], claim![3]]).toEqual(['color.neutral.700', valueOf.get('color.neutral.700')])
    expect(deltaEHex('#515151', claim![3]!).toFixed(2)).toBe(claim![4])
    expect(Number(claim![4])).toBeLessThan(MERGE_MAX)
    // 其余三条复用（语义颜色用到的）在 tokens.darkPalette 里同样写着，与 color.dark.json 的说明一致
    for (const night of ['#F9F9F9', '#0C0C0C', '#1F1F1F']) expect([...(palette!.detail ?? '').matchAll(REUSE_CLAIM)].some((m) => m[1] === night), night).toBe(true)
  })
})
