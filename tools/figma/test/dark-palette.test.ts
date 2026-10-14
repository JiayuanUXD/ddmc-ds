// 组件暗黑模式 D1（docs/superpowers/plans/2026-10-09-dark-mode.md）：暗色原始色补齐里写进说明的色差，在这里按本仓库的 ΔE2000 实现复算。
// 规则（计划 D1；主会话 D1 修复轮裁定）：对照表（Figma J8ggVhfJYKHceGctw21hOo 7256:28010）是设计稿明确指定的夜间取值，原始色层没有的一律按原值
// 登记新档位，写明与最近原始色的 ΔE——「ΔE2000 < 2 复用已有原始色」（snap-rules.json 的 color.max）只适用于普查里的浅色近似值，不适用于这里；
// 与最近原始色色差小于 2 的，说明里要写明为什么不复用。取值与出处本身由 packages/tokens/test/dark-mode.test.ts 钉住；这里只核对说明里的色差是真的。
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

/** D1 第一版「复用已有原始色」的句式：「#夜间值 与 color.<原始色> (#取值) 色差 ΔE2000 = N.NN」——裁定之后不应再出现 */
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
  it('不按色差复用：color.dark.json 与治理项 tokens.darkPalette 里没有「复用已有原始色」的条目，语义颜色的夜间取值都引用暗色原始色或原有取值', () => {
    for (const e of darkEntries()) {
      expect([...e.description.matchAll(REUSE_CLAIM)], e.path).toEqual([])
      expect(e.description, e.path).not.toContain('复用')
    }
    const palette = (SEEDS[6] ?? []).find((i) => i.id === 'tokens.darkPalette')
    expect(palette, '缺治理项 tokens.darkPalette').toBeDefined()
    expect([...(palette!.detail ?? '').matchAll(REUSE_CLAIM)]).toEqual([])
  })

  // D2 又按夜间设计稿登记了 10 个不透明的暗色原始色（另有 5 个带透明度的，不在这里比色差）；它们插进来之后，D1 的 neutral.800、blue.950、
  // rank-gold.850 的最近原始色变了，说明随之更新，neutral.800 与新的 neutral.825 色差 1.90，也进了「小于合并阈值、按原值登记」的名单
  // D4 再按优惠券夜间稿登记 1 个不透明的（color.rank-gold.125 #FFF4CB，会员券面额文字；另有 2 个带透明度的绿，不在这里比色差）
  // 设计负责人 2026-10-14 决定金色标签描边按夜间稿取 #7B5A1F，登记 color.rank-gold.810：它插进来之后，rank-gold.850（#735520，色差 2.38）与
  // yellow.800（#8A650F，5.78）的最近原始色都变成它，说明随之更新
  it('暗黑模式登记的 31 个不透明原始色（D1 16 个、D2 13 个、D4 1 个、2026-10-14 1 个）：说明写与最近原始色的色差，按 ΔE2000 复算一致；色差小于合并阈值的 8 个，说明写明按原值登记、为什么不复用', () => {
    const added = primitives.filter((t) => (t.description ?? '').includes(FIGMA_KEY))
    expect(added.map((t) => t.path).sort()).toEqual([
      'color.blue.900', 'color.blue.950', 'color.green.800', 'color.green.900', 'color.member-gold.250', 'color.neutral.25', 'color.neutral.400',
      'color.neutral.650', 'color.neutral.675', 'color.neutral.800', 'color.neutral.825', 'color.neutral.850', 'color.neutral.950', 'color.orange.350',
      'color.orange.800', 'color.orange.900', 'color.rank-gold.125', 'color.rank-gold.250', 'color.rank-gold.550', 'color.rank-gold.810', 'color.rank-gold.825', 'color.rank-gold.850', 'color.rank-gold.860',
      'color.rank-gold.865', 'color.rank-gold.875', 'color.red.350', 'color.red.450', 'color.red.600', 'color.red.900', 'color.red.950', 'color.yellow.800',
    ])
    const belowMerge: string[] = []
    for (const t of added) {
      const value = String(t.value)
      const nearest = primitives
        .filter((o) => o.path !== t.path)
        .map((o) => ({ path: o.path, hex: String(o.value), de: deltaEHex(value, String(o.value)) }))
        .sort((a, b) => a.de - b.de)[0]!
      const claim = NEAREST_CLAIM.exec(t.description ?? '')
      expect(claim, `${t.path} 的说明要写与最近原始色的色差`).not.toBeNull()
      expect([claim![1], claim![2], claim![3]], t.path).toEqual([nearest.path, nearest.hex, nearest.de.toFixed(2)])
      if (nearest.de < MERGE_MAX) {
        belowMerge.push(t.path)
        expect(t.description, `${t.path} 与 ${nearest.path} 色差小于合并阈值，说明要写明按原值登记、不复用`).toMatch(/按原值登记[^。]*不复用/)
        expect(t.description, `${t.path} 要写明理由：对照表是设计稿明确指定的取值`).toContain('设计稿明确指定')
      }
    }
    expect(belowMerge.sort()).toEqual([
      'color.neutral.25', 'color.neutral.675', 'color.neutral.800', 'color.neutral.825', 'color.neutral.850', 'color.neutral.950', 'color.rank-gold.860', 'color.rank-gold.865',
    ])
  })
})
