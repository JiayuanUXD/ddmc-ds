// 组件暗黑模式 D1（docs/superpowers/plans/2026-10-09-dark-mode.md）：设计变量的暗色模式——原始色补齐、语义颜色的夜间取值、跟随系统。
// 设计依据：Figma J8ggVhfJYKHceGctw21hOo 7256:28010「配色方案及规范」（白天/夜间颜色对照表与规则），节点逐个用 Figma API 核对过
// （docs/superpowers/reports/2026-10-09-dark-mode-evidence/D1/）。
// 新原始色说明里写的色差（ΔE2000）在 tools/figma/test/dark-palette.test.ts 复算（色差算法在 tools/figma），这里只钉取值、出处与产物结构。
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { build } from '../scripts/build.js'
import { loadTokenManifest, type TokenEntry } from '../src/manifest.js'

const PKG_ROOT = fileURLToPath(new URL('..', import.meta.url))
const REAL_SRC = join(PKG_ROOT, 'src')
const DIST = join(PKG_ROOT, 'dist')
const LIGHT_FILE = 'semantic/color.light.json'
const DARK_FILE = 'semantic/color.dark.json'
const FIGMA_SPEC = 'Figma J8ggVhfJYKHceGctw21hOo 7256:28010'

/** 对照表「配色方案(适用于全局叠加16%#000000）」：白天 → 夜间。彩色一组夜间不变（整屏 16% 黑蒙层统一压暗）。 */
const SPEC: Record<string, string> = {
  // 中性色
  '#000000': '#FFFFFF',
  '#1A1A1A': '#F9F9F9',
  '#4D4D4D': '#999999',
  '#808080': '#999999',
  '#B3B3B3': '#5C5C5C',
  '#CCCCCC': '#515151',
  '#E6E6E6': '#2D2D2D',
  '#F5F5F5': '#0C0C0C',
  '#FFFFFF': '#1F1F1F',
  '#EDEDED': '#2D2D2D',
  // 彩色（不变）
  '#00B740': '#00B740',
  '#FF3133': '#FF3133',
  '#218F47': '#218F47',
  '#009BFF': '#009BFF',
  '#FF7A00': '#FF7A00',
  '#FFB51C': '#FFB51C',
  '#955931': '#955931',
  '#D29F24': '#D29F24',
  // 绿、红、橙、蓝的浅底与描边，补充的棕色描边
  '#F2FBF5': '#16301F',
  '#EBF8F0': '#16301F',
  '#B3E9C6': '#1F723C',
  '#FFF5F5': '#352020',
  '#FFC1C2': '#812425',
  '#FFF8F2': '#392A1C',
  '#FFD7B3': '#975415',
  '#F2FAFF': '#1A2B36',
  '#B3E1FF': '#146498',
  '#E3CA9E': '#735520',
}

/**
 * 新登记的暗色原始色：路径 → 取值、中文标签、对照表里对应的白天取值。
 * 主会话裁定（D1 修复轮）：「ΔE2000 < 2 复用已有原始色」只适用于普查里的浅色近似值；对照表是设计稿明确指定的夜间取值，一律按原值登记，
 * 与已有原始色色差小于 2 的（#F9F9F9、#515151、#0C0C0C、#1F1F1F）也登记成新档位，不复用。
 */
const NEW_PRIMITIVES: Record<string, { value: string; label: string; light: string[] }> = {
  'color.neutral.25': { value: '#F9F9F9', label: '中性色·25', light: ['#1A1A1A'] },
  'color.neutral.400': { value: '#999999', label: '中性色·400', light: ['#4D4D4D', '#808080'] },
  'color.neutral.650': { value: '#5C5C5C', label: '中性色·650', light: ['#B3B3B3'] },
  'color.neutral.675': { value: '#515151', label: '中性色·675', light: ['#CCCCCC'] },
  'color.neutral.800': { value: '#2D2D2D', label: '中性色·800', light: ['#E6E6E6', '#EDEDED'] },
  'color.neutral.850': { value: '#1F1F1F', label: '中性色·850', light: ['#FFFFFF'] },
  'color.neutral.950': { value: '#0C0C0C', label: '中性色·950', light: ['#F5F5F5'] },
  'color.green.800': { value: '#1F723C', label: '绿·800', light: ['#B3E9C6'] },
  'color.green.900': { value: '#16301F', label: '绿·900', light: ['#F2FBF5', '#EBF8F0'] },
  'color.red.900': { value: '#812425', label: '红·900', light: ['#FFC1C2'] },
  'color.red.950': { value: '#352020', label: '红·950', light: ['#FFF5F5'] },
  'color.orange.800': { value: '#975415', label: '橙·800', light: ['#FFD7B3'] },
  'color.orange.900': { value: '#392A1C', label: '橙·900', light: ['#FFF8F2'] },
  'color.blue.900': { value: '#146498', label: '蓝·900', light: ['#B3E1FF'] },
  'color.blue.950': { value: '#1A2B36', label: '蓝·950', light: ['#F2FAFF'] },
  'color.rank-gold.850': { value: '#735520', label: '榜单金·850', light: ['#E3CA9E'] },
}

type Basis = 'spec' | 'rule' | 'unresolved'
const SAME = Symbol('与浅色相同')

/**
 * 54 个语义颜色（46 个颜色、8 个渐变）的夜间取值（解析后）与依据（D1 的 51 个，加 D3 的两个夜间专用图层 color.overlay.night-dim、image-dim，
 * 设计负责人 2026-10-14 裁定后新登记的 描边·分割线 color.border.divider）：
 * - spec：对照表里有这个白天取值，夜间就是对照表的夜间值（原值，经按原值登记的原始色）；
 * - rule：对照表里没有这个白天取值，按对照表的规则推出（规则写在源文件说明里）；
 * - unresolved：推不出，先取最接近规则的取值，等设计负责人确认（治理项 tokens.darkDerived）。
 */
const EXPECTED: Record<string, { basis: Basis; dark: string | typeof SAME }> = {
  'color.text.primary': { basis: 'spec', dark: '#F9F9F9' },
  'color.text.secondary': { basis: 'spec', dark: '#999999' },
  'color.text.tertiary': { basis: 'spec', dark: '#999999' },
  'color.text.disabled': { basis: 'spec', dark: '#5C5C5C' },
  'color.text.inverse': { basis: 'rule', dark: '#FFFFFF' },
  'color.text.brand': { basis: 'spec', dark: '#00B740' },
  'color.text.price': { basis: 'spec', dark: '#FF3133' },
  'color.bg.page': { basis: 'spec', dark: '#0C0C0C' },
  'color.bg.card': { basis: 'spec', dark: '#1F1F1F' },
  'color.bg.brand': { basis: 'spec', dark: '#00B740' },
  'color.bg.brand-subtle': { basis: 'spec', dark: '#16301F' },
  'color.bg.mask': { basis: 'rule', dark: 'rgba(0,0,0,0.6)' },
  'color.border.button': { basis: 'rule', dark: '#515151' },
  'color.border.default': { basis: 'spec', dark: '#2D2D2D' },
  // 设计负责人 2026-10-14 决定分割线夜间取 5 号色 #515151（原来按对照表规则「所有分割线换 6 号色」取 #2D2D2D）
  'color.border.subtle': { basis: 'rule', dark: '#515151' },
  // 设计负责人 2026-10-14「分割线用 #515151」是全部分割线：从描边·默认里分出 描边·分割线（浅色同为 #E6E6E6），夜间 #515151；描边·默认只管外框描边
  'color.border.divider': { basis: 'rule', dark: '#515151' },
  'color.border.brand': { basis: 'spec', dark: '#00B740' },
  'color.icon.primary': { basis: 'spec', dark: '#F9F9F9' },
  'color.icon.secondary': { basis: 'spec', dark: '#999999' },
  'color.icon.tertiary': { basis: 'spec', dark: '#999999' },
  'color.icon.inverse': { basis: 'rule', dark: '#FFFFFF' },
  'color.icon.brand': { basis: 'spec', dark: '#00B740' },
  'color.brand.default': { basis: 'spec', dark: '#00B740' },
  'color.brand.pressed': { basis: 'rule', dark: '#00992B' },
  'color.brand.subtle': { basis: 'spec', dark: '#16301F' },
  'color.price.default': { basis: 'spec', dark: '#FF3133' },
  // 设计负责人 2026-10-14 决定会员文字夜间对比度不低于 4.5:1：会员价格文字不再按「彩色夜间不变」取 #218F47（夜间卡片底上 3.99:1）
  'color.price.member': { basis: 'rule', dark: '#5EBC79' },
  'color.status.success': { basis: 'spec', dark: '#00B740' },
  'color.status.success-border': { basis: 'spec', dark: '#1F723C' },
  'color.status.success-subtle': { basis: 'spec', dark: '#16301F' },
  'color.status.warning': { basis: 'spec', dark: '#FFB51C' },
  'color.status.warning-border': { basis: 'unresolved', dark: '#735520' },
  'color.status.warning-subtle': { basis: 'unresolved', dark: '#392A1C' },
  'color.status.error': { basis: 'spec', dark: '#FF3133' },
  'color.status.error-border': { basis: 'spec', dark: '#812425' },
  'color.status.error-subtle': { basis: 'spec', dark: '#352020' },
  'color.status.info': { basis: 'spec', dark: '#009BFF' },
  'color.status.info-border': { basis: 'spec', dark: '#146498' },
  'color.status.info-subtle': { basis: 'spec', dark: '#1A2B36' },
  'color.member.default': { basis: 'spec', dark: '#218F47' },
  'color.member.pressed': { basis: 'rule', dark: '#006600' },
  'color.member.subtle': { basis: 'rule', dark: '#16301F' },
  'color.member.gold': { basis: 'spec', dark: '#D29F24' },
  // 原来推不出、暂保留 #006600（夜间卡片底上 2.28:1）；设计负责人 2026-10-14 决定不低于 4.5:1
  'color.member.text': { basis: 'rule', dark: '#5EBC79' },
  'color.overlay.mask': { basis: 'rule', dark: 'rgba(0,0,0,0.6)' },
  // D3：夜间专用图层，浅色全透明（对照表的规则「全局叠加16%#000000」「背景图叠加60%的黑色」，见 dark-runtime.test.ts）
  'color.overlay.night-dim': { basis: 'rule', dark: 'rgba(0,0,0,0.16)' },
  'color.overlay.image-dim': { basis: 'rule', dark: 'rgba(0,0,0,0.6)' },
  'gradient.brand': { basis: 'rule', dark: SAME },
  'gradient.promo-red': { basis: 'rule', dark: SAME },
  'gradient.promo-red-strong': { basis: 'rule', dark: SAME },
  'gradient.promo-orange': { basis: 'rule', dark: SAME },
  'gradient.promo-yellow': { basis: 'rule', dark: SAME },
  'gradient.member-green': { basis: 'rule', dark: SAME },
  'gradient.member-green-deep': { basis: 'unresolved', dark: SAME },
  'gradient.member-gold': { basis: 'unresolved', dark: SAME },
}

interface SourceToken {
  path: string
  $type?: string
  $value: unknown
  $description?: string
  $extensions?: { 'com.ddmc'?: { provisional?: boolean; darkBasis?: string; darkSpecOverride?: string; label?: string } }
}

/** 源文件里的全部设计变量（叶子），按路径 */
function sourceTokens(rel: string, srcDir = REAL_SRC): Map<string, SourceToken> {
  const out = new Map<string, SourceToken>()
  const walk = (node: unknown, prefix: string[]): void => {
    if (!node || typeof node !== 'object') return
    if ('$value' in (node as Record<string, unknown>)) {
      out.set(prefix.join('.'), { path: prefix.join('.'), ...(node as Omit<SourceToken, 'path'>) })
      return
    }
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) if (!k.startsWith('$')) walk(v, [...prefix, k])
  }
  walk(JSON.parse(readFileSync(join(srcDir, rel), 'utf8')), [])
  return out
}

const manifest = loadTokenManifest(join(DIST, 'tokens.json'))
const byPath = new Map(manifest.tokens.map((t) => [t.path, t]))
const lightOf = (e: TokenEntry): unknown => e.modes?.light ?? e.value
const darkOf = (e: TokenEntry): unknown => e.modes?.dark ?? e.value
/** tokens.css 组件与语义深色块（第二个 [data-theme="dark"] 块）里这个变量的那一行 */
const tokensCssDarkLine = (cssVar: string): string | undefined => {
  const css = readFileSync(join(DIST, 'tokens.css'), 'utf8')
  const starts = [...css.matchAll(/^\[data-theme="dark"\] \{$/gm)].map((m) => m.index!)
  const block = starts[1] === undefined ? '' : css.slice(starts[1], css.indexOf('\n}', starts[1]))
  return block.split('\n').map((l) => l.trim()).find((l) => l.startsWith(`${cssVar}:`))
}

/** 相对亮度与对比度（WCAG 2.x），只认 #RRGGBB */
const luminanceOf = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminanceOf(a), luminanceOf(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}

describe('原始色补齐：对照表的夜间值', () => {
  it('新登记 16 个暗色原始色：取值、中文标签、暂定，说明写 Figma 出处与对照表里对应的白天取值', () => {
    expect(Object.keys(NEW_PRIMITIVES)).toHaveLength(16)
    for (const [path, { value, label, light }] of Object.entries(NEW_PRIMITIVES)) {
      const entry = byPath.get(path)
      expect(entry, `缺原始色 ${path}`).toBeDefined()
      expect(entry!.tier).toBe('primitive')
      expect(entry!.value, path).toBe(value)
      expect(entry!.label, path).toBe(label)
      expect(entry!.provisional, path).toBe(true)
      expect(entry!.description, path).toContain(FIGMA_SPEC)
      for (const hex of light) expect(entry!.description, `${path} 的说明要写对应的白天取值 ${hex}`).toContain(`${hex} → ${value}`)
      expect(entry!.description, `${path} 的说明要写治理项`).toContain('tokens.darkPalette')
    }
  })

  it('对照表里每一个夜间值都按原值登记成了原始色（不按色差复用已有原始色）', () => {
    const primitiveValues = new Set(manifest.tokens.filter((t) => t.tier === 'primitive' && t.type === 'color').map((t) => String(t.value).toUpperCase()))
    for (const night of new Set(Object.values(SPEC))) expect(primitiveValues.has(night), `对照表夜间值 ${night} 在原始色层没有`).toBe(true)
  })

  it('新档位按取值插入：各色相的色阶按档位由浅到深单调（中性、绿、红、橙、蓝、榜单金）', () => {
    const luminance = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
    }
    for (const hue of ['neutral', 'green', 'red', 'orange', 'blue', 'rank-gold']) {
      const ramp = manifest.tokens
        .filter((t) => new RegExp(`^color\\.${hue}\\.\\d+$`).test(t.path))
        .map((t) => ({ step: Number(t.path.split('.').at(-1)), y: luminance(String(t.value)) }))
        .sort((a, b) => a.step - b.step)
      for (let i = 1; i < ramp.length; i++) {
        expect(ramp[i]!.y, `${hue}.${ramp[i]!.step} 应该比 ${hue}.${ramp[i - 1]!.step} 更深`).toBeLessThan(ramp[i - 1]!.y)
      }
    }
  })
})

describe('语义颜色的夜间取值（semantic/color.dark.json）', () => {
  const light = sourceTokens(LIGHT_FILE)
  let dark: Map<string, SourceToken>
  beforeAll(() => {
    dark = sourceTokens(DARK_FILE)
  })

  it('color.light.json 里的 54 个语义颜色（46 个颜色、8 个渐变；D3 加了两个夜间专用图层，2026-10-14 加了 描边·分割线）在 color.dark.json 里逐个写了夜间取值，不多不少；预期表也正好是这 54 个', () => {
    expect(light.size).toBe(55)
    expect([...dark.keys()].sort()).toEqual([...light.keys()].sort())
    expect(Object.keys(EXPECTED).sort()).toEqual([...light.keys()].sort())
    for (const [path, token] of dark) expect(token.$type, path).toBe(light.get(path)!.$type)
  })

  it('每个语义颜色的夜间取值（解析后）与预期一致；与浅色相同的，清单里不记夜间取值（构建只记变了的）', () => {
    for (const [path, { dark: expected }] of Object.entries(EXPECTED)) {
      const entry = byPath.get(path)!
      if (expected === SAME) {
        expect(darkOf(entry), `${path} 夜间应与浅色相同`).toEqual(lightOf(entry))
        continue
      }
      expect(darkOf(entry), path).toBe(expected)
      if (expected === lightOf(entry)) expect(entry.modes?.dark, `${path} 夜间与浅色相同，清单不应记 dark`).toBeUndefined()
      else expect(entry.modes?.dark, path).toBe(expected)
    }
  })

  it('按对照表的（spec）：夜间就是对照表里这个白天取值对应的夜间值，原值，不按色差复用', () => {
    for (const [path, { basis, dark: expected }] of Object.entries(EXPECTED)) {
      if (basis !== 'spec') continue
      const entry = byPath.get(path)!
      const lightHex = String(lightOf(entry)).toUpperCase()
      const night = SPEC[lightHex]
      expect(night, `${path} 的白天取值 ${lightHex} 不在对照表里，不能标 spec`).toBeDefined()
      const description = dark.get(path)!.$description ?? ''
      expect(description, `${path} 的说明要写对照表出处`).toContain(FIGMA_SPEC)
      expect(description, `${path} 的说明要写对照表这一行`).toContain(`${lightHex} → ${night}`)
      expect(description, `${path} 不复用已有原始色`).not.toContain('复用')
      expect(expected, path).toBe(night)
    }
  })

  // 主会话裁定（D1 修复轮）：页面底、卡片底、主要文字与主要图标的夜间值就是对照表原值，不是色差小于 2 的已有原始色（#000000、#1A1A1A、#F5F5F5）
  it('页面底、卡片底、主要文字、主要图标的夜间解析值等于对照表原值 #0C0C0C、#1F1F1F、#F9F9F9、#F9F9F9', () => {
    const want: Record<string, string> = { 'color.bg.page': '#0C0C0C', 'color.bg.card': '#1F1F1F', 'color.text.primary': '#F9F9F9', 'color.icon.primary': '#F9F9F9' }
    for (const [path, hex] of Object.entries(want)) {
      expect(darkOf(byPath.get(path)!), path).toBe(hex)
      expect(tokensCssDarkLine(byPath.get(path)!.cssVar), path).toBe(`${byPath.get(path)!.cssVar}: ${hex};`)
    }
  })

  it('对照表里没有白天取值的（rule、unresolved）：不能标 spec；说明写推导理由——rule 写所依据的规则，unresolved 写「推不出」', () => {
    for (const [path, { basis }] of Object.entries(EXPECTED)) {
      if (basis === 'spec') continue
      const description = dark.get(path)!.$description ?? ''
      expect(description.length, `${path} 缺推导理由`).toBeGreaterThan(20)
      if (basis === 'rule') expect(description, `${path} 要写依据的规则`).toMatch(/规则/)
      else expect(description, `${path} 要写明推不出`).toContain('推不出')
    }
  })

  it('源文件逐条标了依据（$extensions["com.ddmc"].darkBasis）且与预期一致，都标暂定（provisional: true）', () => {
    for (const [path, { basis }] of Object.entries(EXPECTED)) {
      const ext = dark.get(path)!.$extensions?.['com.ddmc']
      expect(ext?.darkBasis, path).toBe(basis)
      expect(ext?.provisional, path).toBe(true)
    }
  })

  // D1 评审 M2：rule / unresolved 里有 3 条的白天取值在对照表里有，只是按用途故意没照表取（反白文字、反白图标：表里 #FFFFFF → #1F1F1F 是商卡背景；
  // 浅描边：表里 #F5F5F5 → #0C0C0C 是页面背景，这里按分割线规则取 #2D2D2D）。源文件用 darkSpecOverride 记下被偏离的那一行，治理项单独点出来。
  it('白天取值在对照表里有、却没标 spec 的，源文件写了 darkSpecOverride（被偏离的那一行）；白天取值不在表里的不写', () => {
    const overridden: string[] = []
    for (const [path, { basis }] of Object.entries(EXPECTED)) {
      const override = dark.get(path)!.$extensions?.['com.ddmc']?.darkSpecOverride
      const light = lightOf(byPath.get(path)!)
      const row = typeof light === 'string' && SPEC[light.toUpperCase()] ? `${light.toUpperCase()} → ${SPEC[light.toUpperCase()]}` : undefined
      if (basis === 'spec' || row === undefined) {
        expect(override, path).toBeUndefined()
        continue
      }
      expect(override, `${path} 的白天取值在对照表里有（${row}），要写 darkSpecOverride`).toBe(row)
      overridden.push(path)
    }
    // 设计负责人 2026-10-14：会员价格文字 #218F47 在对照表里是「彩色夜间不变」，为了夜间对比度不低于 4.5:1 没照这一行取
    // 描边·分割线的白天取值 #E6E6E6 在对照表里是 #E6E6E6 → #2D2D2D，分割线按设计负责人的决定取 #515151
    expect(overridden.sort()).toEqual(['color.border.button', 'color.border.divider', 'color.border.subtle', 'color.icon.inverse', 'color.price.member', 'color.text.inverse'])
  })

  // D1 评审 M1：说明里写的对比度要按当前的夜间底色算。设计负责人 2026-10-14 决定会员文字不低于 4.5:1 之后，说明写新取值在卡片底、页面底、
  // 会员浅底上的对比度，也写原来的 #006600（会员·文字）、#218F47（价格·会员）在卡片底上的对比度（为什么要换）
  it('会员文字与会员价格文字的说明写的对比度，是按当前夜间的卡片底、页面底、会员浅底算出来的；也写原来取值在卡片底上的对比度', () => {
    const card = String(darkOf(byPath.get('color.bg.card')!))
    const page = String(darkOf(byPath.get('color.bg.page')!))
    const subtle = String(darkOf(byPath.get('color.member.subtle')!))
    for (const [path, old] of [['color.member.text', '#006600'], ['color.price.member', '#218F47']] as const) {
      const description = dark.get(path)!.$description ?? ''
      const fg = String(darkOf(byPath.get(path)!))
      expect(description, path).toContain(`${old} 在夜间卡片底 ${card} 上只有 ${contrast(old, card).toFixed(2)}:1`)
      for (const [name, bg] of [['卡片底', card], ['页面底', page], ['会员浅底', subtle]] as const) {
        expect(description, `${path} 在${name}上`).toContain(`${name} ${bg} 上 ${contrast(fg, bg).toFixed(2)}:1`)
      }
    }
  })

  // 设计负责人 2026-10-14：会员·文字从推不出、价格·会员从对照表改为按规则推出（文字颜色需特殊处理：夜间对比度不低于 4.5:1）
  it('依据计数：对照表 31、按规则推出 20（含 2026-10-16 统一遮罩两条与按钮描边）、推不出 4', () => {
    const count = (b: Basis) => Object.values(EXPECTED).filter((e) => e.basis === b).length
    expect([count('spec'), count('rule'), count('unresolved')]).toEqual([31, 20, 4])
  })
})

// ── 产物：tokens.css 的覆盖块 ───────────────────────────────────────────────
interface CssBlock {
  /** 顶层选择器或 @media 条件 */
  head: string
  /** @media 里面的选择器（只有 @media 有） */
  inner?: string
  /** 声明行（去掉缩进） */
  lines: string[]
}

/** 把 tokens.css 拆成顶层块（构建产物格式固定：每块一个选择器，@media 里只套一个选择器） */
function cssBlocks(css: string): CssBlock[] {
  const blocks: CssBlock[] = []
  const re = /^(\S[^{\n]*?) \{\n([\s\S]*?)^\}\n/gm
  for (const m of css.matchAll(re)) {
    const head = m[1]!
    const body = m[2]!
    if (head.startsWith('@media')) {
      const inner = /^ {2}(\S[^{\n]*?) \{\n([\s\S]*?)^ {2}\}\n$/m.exec(body)
      expect(inner, `@media 块格式不对：${body.slice(0, 80)}`).not.toBeNull()
      blocks.push({ head, inner: inner![1]!, lines: inner![2]!.split('\n').filter(Boolean).map((l) => l.trim()) })
    } else {
      blocks.push({ head, lines: body.split('\n').filter(Boolean).map((l) => l.trim()) })
    }
  }
  return blocks
}
const declaredVars = (b: CssBlock) => b.lines.map((l) => l.slice(0, l.indexOf(':')))

describe('tokens.css：浅色 :root、两个深色覆盖块、跟随系统块、显式浅色块', () => {
  const css = readFileSync(join(DIST, 'tokens.css'), 'utf8')
  const blocks = cssBlocks(css)

  // D1 评审 I1：最后再写一份 [data-theme="light"]，嵌套元素上的显式 light 才能压住外层的深色与系统深色（层叠顺序由 packages/ui 的浏览器测试钉住）
  it('依次是 :root、文档站等 app 自己的 [data-theme="dark"]、组件与语义的 [data-theme="dark"]、跟随系统的 @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) }、显式浅色的 [data-theme="light"]', () => {
    expect(blocks.map((b) => (b.inner ? `${b.head} ${b.inner}` : b.head))).toEqual([
      ':root',
      '[data-theme="dark"]',
      '[data-theme="dark"]',
      '@media (prefers-color-scheme: dark) :root:not([data-theme="light"])',
      '[data-theme="light"]',
    ])
  })

  it('app 级别的深色块只有 --docs-*；组件与语义的深色块、跟随系统块、显式浅色块里没有 --docs-*（文档站外壳只认 data-theme，不跟随系统）', () => {
    const [, app, ds, system, light] = blocks
    expect(declaredVars(app!).length).toBeGreaterThan(0)
    for (const v of declaredVars(app!)) expect(v.startsWith('--docs-'), v).toBe(true)
    for (const v of [...declaredVars(ds!), ...declaredVars(system!), ...declaredVars(light!)]) expect(v.startsWith('--docs-'), v).toBe(false)
  })

  it('显式浅色块与组件/语义的深色块是同一组变量、同样的顺序，取值是 :root 里的浅色取值', () => {
    const [root, , ds, , light] = blocks
    expect(declaredVars(light!)).toEqual(declaredVars(ds!))
    for (const line of light!.lines) expect(root!.lines, line).toContain(line)
  })

  it('跟随系统块与组件/语义的深色块逐行相同', () => {
    const [, , ds, system] = blocks
    expect(system!.lines).toEqual(ds!.lines)
  })

  it('夜间取值变了的语义颜色都在组件/语义的深色块里，取值是夜间值；没变的不在', () => {
    const [, , ds] = blocks
    for (const [path, { dark: expected }] of Object.entries(EXPECTED)) {
      const entry = byPath.get(path)!
      const line = ds!.lines.find((l) => l.startsWith(`${entry.cssVar}:`))
      if (expected === SAME || expected === lightOf(entry)) expect(line, `${path} 夜间没变，不该覆盖`).toBeUndefined()
      else expect(line, path).toBe(`${entry.cssVar}: ${expected};`)
    }
  })

  // D1 不改组件值：组件值目前都直接引用原始色或写字面值，没有一个引用变色的语义颜色，所以这里暂时是 0 条（机制本身由 build.test.ts 的
  // 「模式必须穿透别名」夹具钉住）。D2 把组件值改成引用语义颜色、或写 <组件>.dark.json 之后，这些组件值都必须出现在深色块里。
  it('有夜间取值的组件值都在组件/语义的深色块里，取值是夜间值（D1 时为 0 条，D2 补上）', () => {
    const [, , ds] = blocks
    const componentDark = manifest.tokens.filter((t) => t.tier === 'component' && t.type === 'color' && t.modes?.dark !== undefined)
    for (const t of componentDark) expect(ds!.lines, t.path).toContain(`${t.cssVar}: ${t.modes!.dark};`)
    const componentLines = ds!.lines.filter((l) => !l.startsWith('--color-'))
    expect(componentLines.length, '深色块里除了语义颜色，只有有夜间取值的组件值').toBe(manifest.tokens.filter((t) => t.tier === 'component' && t.modes?.dark !== undefined).length)
  })
})

// D2 起组件值也有 <组件>.dark.json：比对时把语义与组件层的 *.dark.json 全部去掉（D1 时只有 semantic/color.dark.json 一个），
// 文档站外壳的 app/docs.dark.json 保留。
describe('浅色产物与文档站外壳不受组件暗色影响（去掉语义与组件层的全部 *.dark.json 再构建一次比对）', () => {
  let withDark: string
  let withoutDark: string
  let srcCopy: string
  beforeAll(async () => {
    srcCopy = mkdtempSync(join(tmpdir(), 'ddmc-tokens-nodark-src-'))
    cpSync(REAL_SRC, srcCopy, { recursive: true })
    for (const tier of ['semantic', 'component']) {
      for (const f of readdirSync(join(srcCopy, tier))) if (f.endsWith('.dark.json')) rmSync(join(srcCopy, tier, f))
    }
    withDark = mkdtempSync(join(tmpdir(), 'ddmc-tokens-dark-out-'))
    withoutDark = mkdtempSync(join(tmpdir(), 'ddmc-tokens-nodark-out-'))
    await build({ srcDir: REAL_SRC, outDir: withDark })
    await build({ srcDir: srcCopy, outDir: withoutDark })
  })
  afterAll(() => {
    for (const dir of [srcCopy, withDark, withoutDark]) rmSync(dir, { recursive: true, force: true })
  })

  // 组件暗黑模式 D5 曾改过这条：D5 让文档站设备框的画布 docs.color.preview-canvas 有意跟着组件的页面底 color.bg.page 变深，去掉组件暗色时这一行取的是页面底的
  // 浅色值，两边的文档站深色块不再逐字节相同，守卫放过这一行（TRACKS_COMPONENT_DARK）。设计负责人 2026-10-13 要求去掉深色画布的黑色底，
  // preview-canvas 的深色改为引用舞台 docs.color.preview-stage（只引用文档站自己的变量），不再跟着组件暗色：这条守卫恢复成 D5 之前的样子。
  // 设计负责人 2026-10-14 决定所有组件的画布用页面底色（先是浮层，同日推广到全部组件与「全部组件」页的卡片）：预览舞台 docs.color.preview-stage 浅深都引用
  // 组件的页面底 color.bg.page，有意跟着组件暗色（深色取 #0C0C0C）；设备框的画布 docs.color.preview-canvas 引用舞台，跟着一起变。原来浮层专用的
  // docs.color.preview-stage-overlay 随之删除。去掉组件暗色时页面底没有夜间值，这两行的深色取值与浅色相同、不再写进深色块（:root 里的浅色值 #F5F5F5
  // 照样生效）。只有这两行是例外（TRACKS_COMPONENT_DARK），两边各自核对；其余各行仍逐字节相同
  const TRACKS_COMPONENT_DARK = ['--docs-color-preview-stage:', '--docs-color-preview-canvas:']
  const tracks = (line: string) => TRACKS_COMPONENT_DARK.some((prefix) => line.startsWith(prefix))
  it(':root 块逐字节相同；app 级别的深色块除了预览舞台与画布两行（有意跟着组件的页面底）逐字节相同；没有语义与组件层的 *.dark.json 时没有组件/语义深色块与跟随系统块', () => {
    const a = cssBlocks(readFileSync(join(withDark, 'tokens.css'), 'utf8'))
    const b = cssBlocks(readFileSync(join(withoutDark, 'tokens.css'), 'utf8'))
    expect(a[0]).toEqual(b[0])
    expect(a[1]!.head).toBe(b[1]!.head)
    expect(a[1]!.lines.filter((l) => !tracks(l))).toEqual(b[1]!.lines.filter((l) => !tracks(l)))
    // 预览舞台与画布：有组件暗色时深色块里是页面底的夜间值；去掉组件暗色时深色块里没有这两行，两边 :root 里都是页面底的浅色值
    const page = byPath.get('color.bg.page')!
    expect([...a[1]!.lines.filter(tracks)].sort()).toEqual([`--docs-color-preview-canvas: ${page.modes!.dark};`, `--docs-color-preview-stage: ${page.modes!.dark};`])
    expect(b[1]!.lines.filter(tracks)).toEqual([])
    expect([...b[0]!.lines.filter(tracks)].sort()).toEqual([`--docs-color-preview-canvas: ${page.value};`, `--docs-color-preview-stage: ${page.value};`])
    expect(b.map((x) => x.head)).toEqual([':root', '[data-theme="dark"]'])
  })

  it('primitives.css、theme.css 逐字节相同；Figma 回写文件去掉 modes 之后逐字节相同', () => {
    for (const f of ['primitives.css', 'theme.css']) {
      expect(readFileSync(join(withDark, f), 'utf8'), f).toBe(readFileSync(join(withoutDark, f), 'utf8'))
    }
    const stripModes = (node: unknown): unknown => {
      if (Array.isArray(node)) return node.map(stripModes)
      if (!node || typeof node !== 'object') return node
      return Object.fromEntries(Object.entries(node as Record<string, unknown>).filter(([k]) => k !== 'modes').map(([k, v]) => [k, stripModes(v)]))
    }
    for (const f of ['figma/primitive.json', 'figma/semantic.json', 'figma/component.json', 'figma/composite.json']) {
      const read = (dir: string) => stripModes(JSON.parse(readFileSync(join(dir, f), 'utf8')))
      expect(read(withDark), f).toEqual(read(withoutDark))
    }
  })

  it('Figma 回写的语义集合：夜间变了的语义颜色带 modes.dark，且 modes.light 是浅色取值', () => {
    const semantic = JSON.parse(readFileSync(join(withDark, 'figma/semantic.json'), 'utf8')) as Record<string, unknown>
    const at = (path: string) => path.split('.').reduce<unknown>((n, k) => (n as Record<string, unknown>)[k], semantic) as { $extensions: { 'com.ddmc': { modes?: Record<string, unknown> } } }
    for (const [path, { dark: expected }] of Object.entries(EXPECTED)) {
      if (path.startsWith('gradient.')) continue
      const entry = byPath.get(path)!
      const modes = at(path).$extensions['com.ddmc'].modes
      expect(modes?.light, path).toBe(lightOf(entry))
      if (expected !== SAME && expected !== lightOf(entry)) expect(modes?.dark, path).toBe(expected)
    }
  })
})

// D1 评审 M4：暗黑模式新登记的原始色（neutral.25/675/850/950 与 50/700/900/1000 色差只有 0.81–1.93，肉眼几乎分不出）只给夜间取值用，
// 浅色取值不许引用夜间专用原始色；neutral.1000-a60 为两种主题共用，不在此清单。
describe('暗色原始色只给夜间取值用', () => {
  it('不是 *.dark.json 的源文件里，没有一个取值引用暗黑模式新登记的原始色', () => {
    const darkPrimitives = new Set(manifest.tokens.filter((t) => t.tier === 'primitive' && (t.description ?? '').includes('J8ggVhfJYKHceGctw21hOo')).map((t) => t.path))
    // D1 登记 16 个（对照表的夜间值），D2 又按夜间设计稿登记 15 个、评审修复再登记 4 个（dark-components.test.ts 钉住取值），
    // D3 登记黑色 16%、60% 两个；2026-10-16 将 60% 黑色转为浅深共用，夜间专用清单仅保留 16%；
    // D4 登记 3 个（会员券面额文字 #FFF4CB、「我的」页子卡光晕用的绿 0%/80%，dark-review.test.ts 钉住取值）；
    // 设计负责人 2026-10-14 决定金色标签描边按夜间稿取 #7B5A1F，登记 1 个（color.rank-gold.810，本文件末尾钉住取值）
    expect(darkPrimitives.size).toBe(40)
    const offenders: string[] = []
    const walkDir = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name)
        if (entry.isDirectory()) walkDir(full)
        else if (entry.name.endsWith('.json') && !entry.name.endsWith('.dark.json')) {
          const text = readFileSync(full, 'utf8')
          for (const m of text.matchAll(/\{(color\.[a-z0-9.-]+)\}/g)) if (darkPrimitives.has(m[1]!)) offenders.push(`${full.slice(REAL_SRC.length + 1)}：${m[1]}`)
        }
      }
    }
    walkDir(REAL_SRC)
    expect(offenders).toEqual([])
  })
})

// ── 设计负责人 2026-10-14 的决定 ─────────────────────────────────────────────
// 验收记录（docs/superpowers/reports/2026-10-13-dark-mode-acceptance.md）§7 第 1–3 条，设计负责人原话「分割线用 #515151，其余按你的推荐」：
// 1. 分割线夜间取 5 号色 #515151（color.neutral.675）：依据业务页走查标注「分割线统一改为5号色（即515151）」（Figma J8ggVhfJYKHceGctw21hOo 5834:21145）、
//    「这5个弹窗分割线统一改为5号色（即515151）」（5834:23918），取代对照表规则「所有分割线在暗黑模式下都替换为6号色」；
//    语义描边·浅与组件值里的分割线都改；主会话裁定（2026-10-14）：「分割线」是全部分割线，从描边·默认里分出语义 描边·分割线 color.border.divider
//    （浅色同为 #E6E6E6，夜间 #515151），原来用描边·默认画分割线的组件改用它，描边·默认（对照表 #E6E6E6 → #2D2D2D）只管标签、胶囊、下拉框这类外框描边；
// 2. 金色标签描边以夜间稿为准取 #7B5A1F（夜间稿 4 处深金标签与色板对比 gold (yyy) 都是它，对照表的 #735520 只有一处），登记新原始色 color.rank-gold.810；
// 3. 会员文字夜间对比度不低于 4.5:1：换成会员绿色阶里更浅的一档（不换色相）。
describe('设计负责人 2026-10-14 的决定：分割线、金色标签描边、会员文字', () => {
  const DECIDED = '设计负责人 2026-10-14'
  const WALKTHROUGH = ['5834:21145', '5834:23918']
  const component = (name: string) => sourceTokens(`component/${name}.dark.json`)
  const componentLeaf = (path: string) => component(path.split('.')[0]!).get(path)!
  /**
   * 组件值里的分割线：中文标签带「分隔线、分割线、上边线」的 9 条（裁定后新登记的底部导航上边线 tab-bar.top-border 是第 9 条），
   * 加上同时画普通券左右分区虚线的普通券描边
   */
  const DIVIDERS = [
    'cart-gift-bar.border',
    'checkout-address-delivery.remark-border', 'checkout-price-detail.subtotal-border', 'coupon-card.divider', 'coupon-card.member-divider', 'coupon-card.checkout-member-divider',
    'coupon-card.regular-border', 'menu.divider', 'order-info-rows.divider', 'order-rider-panel.safety-divider', 'search-bar.divider-bg',
    'tab-bar.top-border',
  ]
  const GOLD_BORDERS = ['promo-bar.gold-chip-border', 'promo-bar.surge-border', 'product-card.green-cashback-border']
  const MEMBER_TEXT = ['color.member.text', 'color.price.member']

  it('分割线：语义 描边·浅 color.border.subtle 夜间是 5 号色 #515151（引用 color.neutral.675），说明写设计负责人的决定与走查标注的节点，不再取 #2D2D2D', () => {
    const leaf = sourceTokens(DARK_FILE).get('color.border.subtle')!
    expect(leaf.$value).toBe('{color.neutral.675}')
    expect(darkOf(byPath.get('color.border.subtle')!)).toBe('#515151')
    expect(tokensCssDarkLine('--color-border-subtle')).toBe('--color-border-subtle: #515151;')
    for (const word of [DECIDED, ...WALKTHROUGH]) expect(leaf.$description, word).toContain(word)
    expect(leaf.$description).not.toMatch(/取 #2D2D2D/)
  })

  it('分割线：组件值里的12条分割线（含葱蒜提示条）夜间都是 #515151，引用语义颜色 描边·分割线；说明写决定与走查标注，不再写「按裁定先取规则，交设计负责人定」', () => {
    for (const p of DIVIDERS) {
      const leaf = componentLeaf(p)
      expect(leaf.$value, p).toBe('{color.border.divider}')
      expect(darkOf(byPath.get(p)!), p).toBe('#515151')
      for (const word of [DECIDED, ...WALKTHROUGH]) expect(leaf.$description, `${p} 的说明要写「${word}」`).toContain(word)
      expect(leaf.$description, p).not.toContain('交设计负责人定')
    }
    const labelled = manifest.tokens.filter((t) => t.tier === 'component' && t.type === 'color' && /分隔线|分割线|上边线/.test(t.label ?? '')).map((t) => t.path)
    for (const p of labelled) expect(DIVIDERS, p).toContain(p)
  })

  it('分割线：语义 描边·分割线 color.border.divider 浅色与 描边·默认 引用同一个原始色（#E6E6E6），夜间 #515151（color.neutral.675）；描边·默认夜间仍按对照表取 #2D2D2D，只管外框描边', () => {
    const lightLeaf = sourceTokens(LIGHT_FILE).get('color.border.divider')
    expect(lightLeaf, '缺语义颜色 color.border.divider').toBeDefined()
    expect(lightLeaf!.$value).toBe(sourceTokens(LIGHT_FILE).get('color.border.default')!.$value)
    expect(lightLeaf!.$extensions?.['com.ddmc']?.label).toBe('描边·分割线')
    const entry = byPath.get('color.border.divider')!
    expect(lightOf(entry)).toBe('#E6E6E6')
    expect(darkOf(entry)).toBe('#515151')
    expect(entry.utilities).toEqual(['border-divider'])
    expect(tokensCssDarkLine('--color-border-divider')).toBe('--color-border-divider: #515151;')
    const darkLeaf = sourceTokens(DARK_FILE).get('color.border.divider')!
    expect(darkLeaf.$value).toBe('{color.neutral.675}')
    for (const word of [DECIDED, ...WALKTHROUGH]) expect(darkLeaf.$description, word).toContain(word)
    expect(darkOf(byPath.get('color.border.default')!)).toBe('#2D2D2D')
  })

  it('分割线：组件值里夜间仍是 #2D2D2D 的共这11个（含优惠券填充底、翻牌任务进度底与搜索输入填充底，均不是分割线），都不是分割线（缺货描边、标签底、规格占位图标、不可选勾选按钮底、步进器分段格描边）', () => {
    const still = manifest.tokens.filter((t) => t.tier === 'component' && String(darkOf(t)).toUpperCase() === '#2D2D2D').map((t) => t.path).sort()
    expect(still).toEqual([
      'cart-button.oos-stroke', 'coupon-card.inactive-bg', 'coupon-card.regular-corner-bg', 'coupon-card.stack-bg', 'frenzy-chrome.task-track', 'notification.tag-bg', 'product-summary.spec-avatar-icon-color', 'search-field.input-bg', 'select-button.disabled-fill', 'stepper.cell-border', 'tag.bg-neutral-subtle',
    ])
  })

  it('金色标签描边：新登记原始色 color.rank-gold.810 #7B5A1F（榜单金·810，暂定），说明写夜间稿与色板对比的节点、决定、与对照表 #735520 的色差、治理项', () => {
    const e = byPath.get('color.rank-gold.810')
    expect(e, '缺原始色 color.rank-gold.810').toBeDefined()
    expect(e!.tier).toBe('primitive')
    expect(e!.value).toBe('#7B5A1F')
    expect(e!.label).toBe('榜单金·810')
    expect(e!.provisional).toBe(true)
    for (const word of [DECIDED, 'Figma J8ggVhfJYKHceGctw21hOo 7768:8400', '6105:6064', '3777:76557', '3777:66965', '4953:44772', 'color.rank-gold.850 (#735520) 色差 ΔE2000 = 2.38', 'tokens.darkPalette']) {
      expect(e!.description, word).toContain(word)
    }
  })

  it('金色标签描边：促销栏金色券描边、膨胀标签描边、商卡绿卡返现右侧块描边夜间引用 color.rank-gold.810（#7B5A1F），按夜间稿（design）取；白天取值在对照表里，写 darkSpecOverride，不再写 darkDesignOverride', () => {
    for (const p of GOLD_BORDERS) {
      const leaf = componentLeaf(p) as SourceToken & { $extensions?: { 'com.ddmc'?: { darkDesignOverride?: string } } }
      expect(leaf.$value, p).toBe('{color.rank-gold.810}')
      expect(darkOf(byPath.get(p)!), p).toBe('#7B5A1F')
      expect(lightOf(byPath.get(p)!), p).toBe('#E3CA9E')
      const ext = leaf.$extensions?.['com.ddmc']
      expect(ext?.darkBasis, p).toBe('design')
      expect(ext?.darkSpecOverride, p).toBe('#E3CA9E → #735520')
      expect(ext?.darkDesignOverride, p).toBeUndefined()
      expect(leaf.$description, p).toContain(DECIDED)
    }
  })

  it('金色标签描边：#735520（color.rank-gold.850）仍是对照表 #E3CA9E 那一行的夜间值，保留；源文件里引用它的只剩 状态·警示·描边（推不出，借对照表这一行）', () => {
    const refs: string[] = []
    const walkDir = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name)
        if (entry.isDirectory()) walkDir(full)
        else if (entry.name.endsWith('.json')) for (const [p, t] of sourceTokens(full.slice(REAL_SRC.length + 1))) if (JSON.stringify(t.$value).includes('{color.rank-gold.850}')) refs.push(p)
      }
    }
    walkDir(REAL_SRC)
    expect(refs).toEqual(['color.status.warning-border'])
  })

  it('会员文字：会员·文字与价格·会员夜间取会员绿色阶里已登记的一档，在夜间卡片底、页面底、会员浅底上对比度都不低于 4.5:1；说明写设计负责人的决定', () => {
    const bgs = ['color.bg.card', 'color.bg.page', 'color.member.subtle'].map((p) => String(darkOf(byPath.get(p)!)))
    for (const p of MEMBER_TEXT) {
      const leaf = sourceTokens(DARK_FILE).get(p)!
      expect(leaf.$value, p).toMatch(/^\{color\.member-green\.\d+\}$/)
      const fg = String(darkOf(byPath.get(p)!))
      for (const bg of bgs) expect(contrast(fg, bg), `${p} ${fg} 在 ${bg} 上`).toBeGreaterThanOrEqual(4.5)
      expect(leaf.$description, p).toContain(DECIDED)
      expect(leaf.$description, p).toContain('4.5:1')
    }
  })

  it('会员文字：会员·默认 color.member.default 夜间仍按对照表 #218F47 不变（它给会员年限角标做字，字写在不随主题变的浅金底切图上，换浅绿反而看不清）', () => {
    expect(darkOf(byPath.get('color.member.default')!)).toBe('#218F47')
    expect(sourceTokens(DARK_FILE).get('color.member.default')!.$extensions?.['com.ddmc']?.darkBasis).toBe('spec')
  })
})
