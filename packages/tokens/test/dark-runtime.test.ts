// 组件暗黑模式 D3（docs/superpowers/plans/2026-10-09-dark-mode.md，主会话补充说明 .superpowers/sdd/dark-mode/D3-notes.md 裁定 2–4）：
// 运行时要用到的设计变量——整屏 16% 黑蒙层、背景图 60% 黑、蒙层的层级、跟随页面主题的横条颜色。
// 设计依据（Figma J8ggVhfJYKHceGctw21hOo，节点逐个用 Figma API 核对过，见 docs/superpowers/reports/2026-10-09-dark-mode-evidence/D3/）：
// - 对照表 7256:28010 的标题「配色方案(适用于全局叠加16%#000000）」与规则「背景图叠加60%的黑色」；
// - 色板对比 7768:8135 的「蒙层」三行：页面背景图蒙层 7768:8352 白天 0% → 夜间 60%、商品图片蒙层 7768:8360 夜间 0%、全局遮罩 7768:8368 白天 0% → 夜间 16%；
// - 夜间帧最上层的「全局遮罩」（如 2102:33468，盖在底部弹框 2102:33453 与它的遮罩 2102:33452 之上）。
// 浅色取值是全透明：组件里这两层只在暗黑模式下显示（packages/ui 的 ddmc-dark-only），浅色下既不渲染、颜色也是透明。
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { loadTokenManifest, type TokenEntry } from '../src/manifest.js'

const PKG_ROOT = fileURLToPath(new URL('..', import.meta.url))
const SRC = join(PKG_ROOT, 'src')
const DIST = join(PKG_ROOT, 'dist')
const DARK_KEY = 'J8ggVhfJYKHceGctw21hOo'

interface Leaf {
  $type?: string
  $value: unknown
  $description?: string
  $extensions?: { 'com.ddmc'?: { label?: string; provisional?: boolean; darkBasis?: string; darkSpecOverride?: string; darkDesignOverride?: string } }
}

/** 源文件里某个路径的叶子 */
function leafOf(rel: string, path: string): Leaf | undefined {
  let node: unknown = JSON.parse(readFileSync(join(SRC, rel), 'utf8'))
  for (const k of path.split('.')) node = node && typeof node === 'object' ? (node as Record<string, unknown>)[k] : undefined
  return node as Leaf | undefined
}

const manifest = loadTokenManifest(join(DIST, 'tokens.json'))
const byPath = new Map(manifest.tokens.map((t) => [t.path, t]))
const entry = (p: string): TokenEntry => {
  const e = byPath.get(p)
  expect(e, `缺设计变量 ${p}`).toBeDefined()
  return e!
}
const lightOf = (e: TokenEntry): unknown => e.modes?.light ?? e.value
const darkOf = (e: TokenEntry): unknown => e.modes?.dark ?? e.value

/** tokens.css 的顶层块：选择器（@media 写成「条件 选择器」）→ 声明行 */
function cssBlocks(): Map<string, string[]> {
  const css = readFileSync(join(DIST, 'tokens.css'), 'utf8')
  const out = new Map<string, string[]>()
  for (const m of css.matchAll(/^(\S[^{\n]*?) \{\n([\s\S]*?)^\}\n/gm)) {
    let head = m[1]!
    let body = m[2]!
    if (head.startsWith('@media')) {
      const inner = /^ {2}(\S[^{\n]*?) \{\n([\s\S]*?)^ {2}\}\n$/m.exec(body)!
      head = `${head} ${inner[1]}`
      body = inner[2]!
    }
    const lines = body.split('\n').filter(Boolean).map((l) => l.trim())
    // 两个 [data-theme="dark"] 块：第一个是文档站外壳（app 层级），第二个是组件与语义
    out.set(out.has(head) ? `${head}#2` : head, lines)
  }
  return out
}

describe('夜间专用图层的设计变量（组件暗黑模式 D3）', () => {
  const LAYERS = [
    {
      path: 'color.overlay.night-dim',
      label: '遮罩·夜间整屏蒙层',
      dark: 'rgba(0,0,0,0.16)',
      darkAlias: '{color.neutral.1000-a16}',
      nodes: ['7768:8368', '2102:33468'],
      rule: '16%',
    },
    {
      path: 'color.overlay.image-dim',
      label: '遮罩·背景图压暗',
      dark: 'rgba(0,0,0,0.6)',
      darkAlias: '{color.neutral.1000-a60}',
      nodes: ['7768:8352', '1119:36097'],
      rule: '背景图叠加60%的黑色',
    },
  ] as const

  for (const l of LAYERS) {
    it(`${l.path}：浅色全透明 rgba(0,0,0,0)（{color.neutral.1000-a0}），夜间 ${l.dark}（${l.darkAlias}）；中文标签「${l.label}」、暂定`, () => {
      const e = entry(l.path)
      expect(e.tier).toBe('semantic')
      expect(e.type).toBe('color')
      expect(lightOf(e)).toBe('rgba(0,0,0,0)')
      expect(darkOf(e)).toBe(l.dark)
      expect(e.label).toBe(l.label)
      expect(e.provisional).toBe(true)
      expect(leafOf('semantic/color.light.json', l.path)?.$value).toBe('{color.neutral.1000-a0}')
      expect(leafOf('semantic/color.dark.json', l.path)?.$value).toBe(l.darkAlias)
    })

    it(`${l.path}：夜间取值标「按规则推出」（darkBasis rule），说明写对照表的规则与 Figma 节点（${l.nodes.join('、')}）`, () => {
      const dark = leafOf('semantic/color.dark.json', l.path)!
      expect(dark.$extensions?.['com.ddmc']?.darkBasis).toBe('rule')
      expect(dark.$extensions?.['com.ddmc']?.provisional).toBe(true)
      expect(dark.$extensions?.['com.ddmc']?.darkSpecOverride).toBeUndefined()
      const d = dark.$description ?? ''
      expect(d).toMatch(/^按规则推出：/)
      expect(d).toContain(`Figma ${DARK_KEY} 7256:28010`)
      expect(d).toContain(l.rule)
      const light = entry(l.path).description ?? ''
      for (const n of l.nodes) expect(`${d}\n${light}`, n).toContain(n)
    })
  }

  it('新原始色：neutral.1000-a0（全透明，浅色取值用，说明不写暗黑模式文件）、neutral.1000-a60（浅深共用）、neutral.1000-a16（夜间取值用，说明写 Figma 暗黑模式文件与治理项 tokens.darkPalette）', () => {
    const want: Record<string, { value: string; label: string; dark: boolean }> = {
      'color.neutral.1000-a0': { value: 'rgba(0,0,0,0)', label: '中性色·1000·0%透明', dark: false },
      'color.neutral.1000-a16': { value: 'rgba(0,0,0,0.16)', label: '中性色·1000·16%透明', dark: true },
      'color.neutral.1000-a60': { value: 'rgba(0,0,0,0.6)', label: '中性色·1000·60%透明', dark: false },
    }
    for (const [path, w] of Object.entries(want)) {
      const e = entry(path)
      expect(e.tier, path).toBe('primitive')
      expect(e.value, path).toBe(w.value)
      expect(e.label, path).toBe(w.label)
      expect(e.provisional, path).toBe(true)
      // 不是 *.dark.json 的源文件不许引用暗黑模式新登记的原始色（dark-mode.test.ts 的守卫按「说明里写了暗黑模式文件」认）
      if (w.dark) {
        expect(e.description, path).toMatch(new RegExp(`Figma ${DARK_KEY} \\d+:\\d+`))
        expect(e.description, path).toContain('tokens.darkPalette')
      } else expect(e.description, path).not.toContain(DARK_KEY)
    }
  })

  it('z.night-dim 比其它所有层级都高（盖过吸顶、下拉菜单、浮层、半屏面板、弹窗、看图、轻提示），说明写夜间帧里全局遮罩在最上层', () => {
    const e = entry('z.night-dim')
    expect(e.tier).toBe('semantic')
    expect(e.label).toBe('层级·夜间整屏蒙层')
    const others = manifest.tokens.filter((t) => t.path.startsWith('z.') && t.path !== 'z.night-dim')
    expect(others.map((t) => t.path).sort()).toEqual(['z.base', 'z.dialog', 'z.dropdown', 'z.image-viewer', 'z.overlay', 'z.sheet', 'z.sticky', 'z.toast'])
    for (const t of others) expect(Number(e.value), t.path).toBeGreaterThan(Number(t.value))
    expect(e.description).toContain(`Figma ${DARK_KEY} 2102:33254`)
    expect(e.description).toContain('2102:33468')
  })

  it('home-indicator.bar-color（mode 不传时跟随页面主题）：浅色引用 bar-color-light（#000000），夜间引用 bar-color-dark（#FFFFFF），按对照表 #000000 → #FFFFFF；夜间稿的横条是 #F9F9F9，记成反向证据', () => {
    const e = entry('home-indicator.bar-color')
    expect(e.tier).toBe('component')
    expect(e.label).toBe('横条·跟随页面主题的横条颜色')
    expect(lightOf(e)).toBe('#000000')
    expect(darkOf(e)).toBe('#FFFFFF')
    expect(leafOf('component/home-indicator.json', 'home-indicator.bar-color')?.$value).toBe('{home-indicator.bar-color-light}')
    const dark = leafOf('component/home-indicator.dark.json', 'home-indicator.bar-color')!
    expect(dark.$value).toBe('{home-indicator.bar-color-dark}')
    expect(dark.$extensions?.['com.ddmc']?.darkBasis).toBe('spec')
    expect(dark.$extensions?.['com.ddmc']?.darkDesignOverride).toBe('2102:33438 #F9F9F9')
    expect(dark.$description).toContain(`Figma ${DARK_KEY} 7256:28010`)
    expect(dark.$description).toContain('#000000 → #FFFFFF')
    expect(dark.$description).toContain('2102:33438')
    // 两个固定颜色的横条（mode 显式传 light / dark）夜间仍不变
    expect(darkOf(entry('home-indicator.bar-color-light'))).toBe('#000000')
    expect(darkOf(entry('home-indicator.bar-color-dark'))).toBe('#FFFFFF')
  })

  it('tokens.css：:root 与显式浅色块是透明与黑条，组件与语义的深色块、跟随系统块是 16%、60% 黑与白条（z.night-dim 只在 :root）', () => {
    const blocks = cssBlocks()
    const root = blocks.get(':root')!
    const ds = blocks.get('[data-theme="dark"]#2')!
    const system = blocks.get('@media (prefers-color-scheme: dark) :root:not([data-theme="light"])')!
    const light = blocks.get('[data-theme="light"]')!
    for (const [cssVar, lightValue, darkValue] of [
      ['--color-overlay-night-dim', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.16)'],
      ['--color-overlay-image-dim', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.6)'],
      ['--home-indicator-bar-color', '#000000', '#FFFFFF'],
    ] as const) {
      expect(root, cssVar).toContain(`${cssVar}: ${lightValue};`)
      expect(light, cssVar).toContain(`${cssVar}: ${lightValue};`)
      expect(ds, cssVar).toContain(`${cssVar}: ${darkValue};`)
      expect(system, cssVar).toContain(`${cssVar}: ${darkValue};`)
    }
    expect(root).toContain(`--z-night-dim: ${entry('z.night-dim').value};`)
    for (const b of [ds, system, light]) expect(b.some((l) => l.startsWith('--z-night-dim:'))).toBe(false)
  })

  it('theme.css 生成 bg-overlay-night-dim、bg-overlay-image-dim、z-night-dim 三个工具类（组件用工具类，不写死数值）', () => {
    const theme = readFileSync(join(DIST, 'theme.css'), 'utf8')
    expect(theme).toContain('@utility bg-overlay-night-dim {\n  background-color: var(--color-overlay-night-dim);')
    expect(theme).toContain('@utility bg-overlay-image-dim {\n  background-color: var(--color-overlay-image-dim);')
    expect(theme).toContain('@utility z-night-dim {\n  z-index: var(--z-night-dim);')
  })
})
