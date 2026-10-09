// 组件暗黑模式 D1（docs/superpowers/plans/2026-10-09-dark-mode.md）：阶段 6 的待确认项。
// tokens.darkPalette（暗色原始色与语义映射，等设计负责人认可）、tokens.darkDerived（按规则推出、对照表里没有的取值清单）
// 都按 P7 写现状、选项、建议、决定前的做法；detail 从源文件（*.dark.json 的 darkBasis 与说明）与构建产物（tokens.json）生成，
// digest 按 detail 计算——改了暗色取值却没重新 seed，tools/governance/test/repo-drift.test.ts 会报漂移。
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { run } from '../src/cli.js'
import { computeItemDigest } from '../src/digest.js'
import { itemSchema } from '../src/pending.js'
import { SEEDS } from '../src/seeds.js'

// 主会话 D1 修复轮裁定：对照表的夜间值一律按原值登记（含与已有原始色色差小于 2 的 neutral.25、675、850、950），共 16 个；
// D2 按夜间设计稿（色板对比 7768:8135、各业务页夜间稿）又登记 15 个（含 5 个带透明度的），共 31 个
const NEW_PRIMITIVES = [
  'color.neutral.25', 'color.neutral.400', 'color.neutral.650', 'color.neutral.675', 'color.neutral.800', 'color.neutral.850', 'color.neutral.950',
  'color.green.800', 'color.green.900', 'color.red.900', 'color.red.950', 'color.orange.800', 'color.orange.900', 'color.blue.900', 'color.blue.950',
  'color.rank-gold.850',
  'color.neutral.825', 'color.neutral.825-a0', 'color.member-gold.250', 'color.rank-gold.825', 'color.rank-gold.860', 'color.rank-gold.860-a30',
  'color.rank-gold.865', 'color.rank-gold.865-a30', 'color.rank-gold.875', 'color.red.350', 'color.red.350-a8', 'color.red.450', 'color.red.600',
  'color.red.600-a8', 'color.orange.350',
]
const RULE = [
  'color.text.inverse', 'color.icon.inverse', 'color.border.subtle', 'color.brand.pressed', 'color.member.pressed', 'color.member.subtle',
  'gradient.brand', 'gradient.promo-red', 'gradient.promo-red-strong', 'gradient.promo-orange', 'gradient.promo-yellow', 'gradient.member-green',
]
const UNRESOLVED = [
  'color.bg.mask', 'color.overlay.mask', 'color.status.warning-border', 'color.status.warning-subtle', 'color.member.text',
  'gradient.member-green-deep', 'gradient.member-gold',
]

/** 语义颜色的路径（D2 起 detail 里也有组件值的行，语义颜色的名单按这个前缀挑出来比） */
const isSemantic = (p: string) => p.startsWith('color.') || p.startsWith('gradient.')

const items = () => SEEDS[6] ?? []
const item = (id: string) => items().find((i) => i.id === id)!
/** detail 里以「路径：」开头的行（路径在行首，后面跟全角冒号） */
const linePaths = (detail: string, prefix = '') =>
  detail
    .split('\n')
    .filter((l) => l.startsWith(prefix))
    .map((l) => /^(?:\[[^\]]+\] )?([a-z][a-z0-9.-]+)：/.exec(l.slice(prefix.length))?.[1])
    .filter((p): p is string => p !== undefined)

describe('阶段 6 固定项（组件暗黑模式 D1）', () => {
  it('SEEDS[6] 恰好是 tokens.darkPalette、tokens.darkDerived；都符合 itemSchema，phase 是 6，kind 是 scale', () => {
    expect(items().map((i) => i.id)).toEqual(['tokens.darkPalette', 'tokens.darkDerived'])
    for (const i of items()) {
      expect(itemSchema.safeParse(i).success, i.id).toBe(true)
      expect(i.phase).toBe(6)
      expect(i.kind).toBe('scale')
    }
  })

  it('说明写了现状、选项、建议与决定前的做法（P7），并点名设计依据 Figma J8ggVhfJYKHceGctw21hOo 7256:28010', () => {
    for (const i of items()) {
      for (const word of ['现状', '选项', '建议', '决定前', 'Figma J8ggVhfJYKHceGctw21hOo 7256:28010']) expect(i.summary, `${i.id} 缺「${word}」`).toContain(word)
    }
  })

  it('detail 非空，digest 按 detail 计算（内容会随 D2 补组件值的暗色取值而变，改了 detail 才会重新提请确认）', () => {
    for (const i of items()) {
      expect(i.detail, `${i.id} 缺 detail`).toBeTruthy()
      expect(i.digest, i.id).toBe(computeItemDigest({ detail: i.detail }))
    }
  })

  it('tokens.darkPalette：列出新登记的 31 个暗色原始色，以及按对照表取值的 32 个语义颜色（白天 → 夜间），不列推出来的', () => {
    const detail = item('tokens.darkPalette').detail!
    expect(linePaths(detail, '原始色 ')).toEqual(NEW_PRIMITIVES.slice().sort())
    const semantic = linePaths(detail, '语义 ')
    expect(semantic).toHaveLength(32)
    for (const p of [...RULE, ...UNRESOLVED]) expect(semantic, p).not.toContain(p)
    expect(detail).toContain('color.text.primary：浅色 #1A1A1A（{color.neutral.900}）→ 夜间 #F9F9F9（{color.neutral.25}）')
    expect(detail).toContain('color.bg.page：浅色 #F5F5F5（{color.neutral.50}）→ 夜间 #0C0C0C（{color.neutral.950}）')
    expect(detail).toContain('color.bg.card：浅色 #FFFFFF（{color.white.1000}）→ 夜间 #1F1F1F（{color.neutral.850}）')
    // 语义颜色一条都不复用已有原始色（新原始色自己的说明里会写「按原值登记、不复用」，不在这里查）
    for (const l of detail.split('\n').filter((x) => x.startsWith('语义 '))) expect(l).not.toContain('复用')
    expect(item('tokens.darkPalette').summary).toContain('31 个')
  })

  // 组件暗黑模式 D2：组件值按对照表取的 16 个、按夜间设计稿取的 77 个也列在 tokens.darkPalette（取值来自设计稿，等设计负责人认可）；
  // 按规则推出与推不出的组件值不列在这里（列在 tokens.darkDerived）
  it('tokens.darkPalette：另列按对照表取夜间值的 16 个组件值、按夜间设计稿取夜间值的 77 个组件值，各有小标题与个数', () => {
    const detail = item('tokens.darkPalette').detail!
    const component = linePaths(detail, '组件值 ')
    expect(component).toHaveLength(16 + 77)
    expect(new Set(component).size).toBe(component.length)
    expect(detail).toMatch(/按对照表取夜间值的设计变量（48 个，语义颜色 32、组件值 16）/)
    expect(detail).toMatch(/按夜间设计稿取夜间值的组件值（77 个）/)
    expect(detail).toContain('组件值 product-card.tag-orange-bg：浅色 #FFF8F2（{color.orange.50}）→ 夜间 #392A1C（{color.orange.900}）')
    expect(detail).toContain('组件值 coupon-card.stamp-color：浅色 #F0CB72（{color.member-gold.300}）→ 夜间 #F3DB98（{color.member-gold.250}）')
    // 按夜间稿取、白天取值又在对照表里的（不可选中的加购按钮 #CCCCCC 夜间不变），写出被偏离的那一行
    expect(detail).toMatch(/组件值 cart-button\.disabled-fill：[^\n]*（对照表有 #CCCCCC → #515151，按夜间稿没照它取）/)
    expect(item('tokens.darkPalette').summary).toMatch(/77 个组件值按夜间设计稿/)
  })

  // D2 起组件值按规则推出的 48 个、推不出的 35 个也列在这里；语义颜色的名单不变
  it('tokens.darkDerived：列出对照表里没有的 19 个语义颜色（按规则推出 12、推不出 7）与 83 个组件值（按规则推出 48、推不出 35），每条带推导理由', () => {
    const detail = item('tokens.darkDerived').detail!
    const rule = linePaths(detail, '[按规则推出] ')
    const unresolved = linePaths(detail, '[推不出] ')
    expect(rule.filter(isSemantic).sort()).toEqual(RULE.slice().sort())
    expect(unresolved.filter(isSemantic).sort()).toEqual(UNRESOLVED.slice().sort())
    expect(rule.filter((p) => !isSemantic(p))).toHaveLength(48)
    expect(unresolved.filter((p) => !isSemantic(p))).toHaveLength(35)
    for (const line of detail.split('\n').filter((l) => l.startsWith('['))) expect(line.split('：').slice(2).join('：').length, line).toBeGreaterThan(20)
    expect(item('tokens.darkDerived').summary).toMatch(/语义颜色按规则推出 12 个、推不出 7 个/)
    expect(item('tokens.darkDerived').summary).toMatch(/组件值按规则推出 48 个、推不出 35 个/)
  })

  // D1 评审 M2：3 条的白天取值对照表里有，只是按用途故意没照表取——摘要单独点出来，免得设计负责人当成「表里没有」略过；
  // 「色差小于 2」只用来把浅色取值归到对照表的某一行（color.member.subtle），夜间值仍取那一行的原值，与「暗色色板不按色差复用」不矛盾
  // D2 起组件值也有 8 条：横条、灵动岛、键盘文字、按钮与加号的禁用填充、轮播选中点按用途保持原值，分割线与标签底按规则取 6 号色
  it('tokens.darkDerived：摘要单独点出对照表里有、按用途故意没照表取的语义颜色 3 条与组件值 8 条，detail 里这 11 行写出被偏离的那一行；写清色差小于 2 只用于找对照表的行', () => {
    const i = item('tokens.darkDerived')
    expect(i.summary).toContain('语义颜色 3 条')
    expect(i.summary).toContain('组件值 8 条')
    for (const p of ['color.text.inverse', 'color.icon.inverse', 'color.border.subtle']) expect(i.summary, p).toContain(p)
    const lines = i.detail!.split('\n')
    for (const [p, row] of [['color.text.inverse', '#FFFFFF → #1F1F1F'], ['color.icon.inverse', '#FFFFFF → #1F1F1F'], ['color.border.subtle', '#F5F5F5 → #0C0C0C']]) {
      const line = lines.find((l) => l.includes(` ${p}：`))
      expect(line, p).toBeDefined()
      expect(line, p).toContain(`对照表有 ${row}，按用途没照它取`)
    }
    expect(lines.filter((l) => l.includes('按用途没照它取'))).toHaveLength(3 + 8)
    for (const p of ['home-indicator.bar-color-light', 'search-bar.divider-bg', 'notification.tag-bg']) expect(i.summary, p).toContain(p)
    expect(i.summary).toMatch(/色差小于 2[^。]*归到对照表[^。]*原值/)
  })

  it('import 不读文件：只有访问 SEEDS[6] 才生成（与阶段 1 的 tokens.provisional 一样懒加载）', async () => {
    vi.resetModules()
    const buildPhase6 = vi.fn(() => {
      throw new Error('不应该在 import 阶段就被调用')
    })
    vi.doMock('../src/seeds-phase6.js', () => ({ buildPhase6 }))
    try {
      const { SEEDS: fresh } = await import('../src/seeds.js')
      expect(buildPhase6).not.toHaveBeenCalled()
      expect(fresh[0]!.length).toBeGreaterThan(0)
      expect(buildPhase6).not.toHaveBeenCalled()
      expect(() => fresh[6]).toThrow('不应该在 import 阶段就被调用')
    } finally {
      vi.doUnmock('../src/seeds-phase6.js')
      vi.resetModules()
    }
  })

  it('pnpm governance seed --phase 6 之后，check --phase 6 列出这两项并以非零退出', () => {
    const root = mkdtempSync(join(tmpdir(), 'gov-phase6-'))
    try {
      const logs: string[] = []
      const out = { log: (s: string) => logs.push(s), error: (s: string) => logs.push(s) }
      expect(run(['check', '--phase', '6'], root, out, () => '2026-10-09')).toBe(1)
      expect(logs.join('\n')).toContain('尚未写入阶段 6 的固定待确认项')
      logs.length = 0
      expect(run(['seed', '--phase', '6'], root, out, () => '2026-10-09')).toBe(0)
      logs.length = 0
      expect(run(['check', '--phase', '6'], root, out, () => '2026-10-09')).toBe(1)
      const text = logs.join('\n')
      expect(text).toContain('阶段 6 还有 2 条待确认')
      expect(text).toContain('tokens.darkPalette')
      expect(text).toContain('tokens.darkDerived')
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})
