// 文档站设计变量（方案 §4、§14）：尺寸取 HeroUI 实测值，颜色有浅深两套取值，深色覆盖块只动 docs.*。
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

interface ManifestToken {
  path: string
  value: unknown
  modes?: Record<string, unknown>
  tier?: string
  provisional?: boolean
  description?: string
}

const manifest = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/tokens/dist/tokens.json'), 'utf8')) as { tokens: ManifestToken[] }
const tokensCss = readFileSync(join(REPO_ROOT, 'packages/tokens/dist/tokens.css'), 'utf8')
const darkSource = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/tokens/src/app/docs.dark.json'), 'utf8')) as {
  docs: { color: Record<string, { $description?: string }> }
}

// 方案 §4 的 12 个，加跟进计划 F1（设计负责人 2026-09-30 决定 D1、D2）新增的 4 个：导航文字灰、当前目录项底色、目录项悬停底色、窄屏抽屉底色；
// 再加修复轮 1（设计负责人看过深色外壳之后的决定）新增的 1 个：预览舞台（深色下不再是一大块白色）
const COLOR_NAMES = [
  'bg', 'surface', 'surface-muted', 'nav-selected', 'nav-hover', 'drawer', 'border', 'fg', 'fg-muted', 'fg-subtle', 'fg-nav', 'accent', 'accent-subtle', 'on-accent', 'overlay', 'stage',
  'preview-stage',
]
const byPath = new Map(manifest.tokens.map((t) => [t.path, t]))

describe('文档站设计变量', () => {
  it('docs.color.* 恰好是方案 §4 列出的 12 个，加跟进计划 F1 新增的 4 个、修复轮 1 新增的 1 个', () => {
    const names = manifest.tokens.filter((t) => t.path.startsWith('docs.color.')).map((t) => t.path.slice('docs.color.'.length))
    expect(names.sort()).toEqual([...COLOR_NAMES].sort())
  })

  it('每个 docs.color.* 都在 docs.dark.json 里显式给出深色取值', () => {
    for (const name of COLOR_NAMES) expect(darkSource.docs.color[name], `docs.color.${name} 缺深色取值`).toBeDefined()
  })

  it('深色取值与浅色不同；相同的必须在深色文件的说明里写明「与浅色相同」', () => {
    for (const name of COLOR_NAMES) {
      if ((darkSource.docs.color[name]?.$description ?? '').includes('与浅色相同')) continue
      const token = byPath.get(`docs.color.${name}`)!
      expect(token.modes?.dark, `docs.color.${name} 深色取值与浅色相同，却没有说明`).toBeDefined()
      expect(JSON.stringify(token.modes!.dark)).not.toBe(JSON.stringify(token.value))
    }
  })

  it('tokens.css 的 [data-theme="dark"] 覆盖块只覆盖 --docs-* 变量', () => {
    const start = tokensCss.indexOf('[data-theme="dark"]')
    expect(start, '没有生成深色覆盖块').toBeGreaterThan(-1)
    const block = tokensCss.slice(start, tokensCss.indexOf('}', start))
    const overridden = [...block.matchAll(/^\s+(--[a-z0-9-]+):/gm)].map((m) => m[1]!)
    expect(overridden).toContain('--docs-color-bg')
    for (const name of overridden) expect(name.startsWith('--docs-'), `${name} 不是文档站变量`).toBe(true)
  })

  it('版式实测值已登记（方案 §14）', () => {
    const value = (path: string) => byPath.get(path)?.value
    expect(value('docs.sidebar-width')).toBe('220px')
    expect(value('docs.toc-width')).toBe('240px')
    expect(value('docs.content-max-width')).toBe('912px')
    expect(value('docs.top-nav-height')).toBe('100px')
    expect(value('docs.header-row-height')).toBe('60px')
    expect(value('docs.tabs-row-height')).toBe('40px')
    expect(value('docs.viewport-height')).toBe('100dvh')
    expect(value('docs.text.h1')).toMatchObject({ fontSize: '28px', lineHeight: '42px', fontWeight: 600 })
    expect(value('docs.text.toc')).toMatchObject({ fontSize: '13px', lineHeight: '18.5714px' })
  })

  // 总览页卡片网格（overview.css 的 .docs-overview-grid）：每列不小于卡片最小宽度，放得下几列就几列。
  // 最小宽度取 200：正文最宽（正文列最大宽度减两侧内边距 = 816）时正好三列（HeroUI 实测），第四列放不下；正文不足 632 才减列。
  it('总览页版式已登记（方案 §14）：行距 40、缩略图高 198、卡片最小宽 200；正文最宽时是三列，不是四列', () => {
    const value = (path: string) => byPath.get(path)?.value
    expect(value('docs.overview-grid-row-gap')).toBe('40px')
    expect(value('docs.overview-thumbnail-height')).toBe('198px')
    expect(value('docs.overview-card-min-width')).toBe('200px')

    const px = (path: string) => parseFloat(String(value(path)))
    const columnGap = px('space.16')
    const widestBody = px('docs.content-max-width') - 2 * px('docs.article-padding-x')
    const columnsThatFit = (bodyWidth: number) => Math.floor((bodyWidth + columnGap) / (px('docs.overview-card-min-width') + columnGap))
    expect(widestBody).toBe(816)
    expect(columnsThatFit(widestBody)).toBe(3)
    expect(columnsThatFit(632)).toBe(3)
    expect(columnsThatFit(631)).toBe(2)
  })
})

// 跟进计划 F1（设计负责人 2026-09-30 的决定 D1、D2，分隔线深浅 T7）：浅色底色层次对齐 HeroUI，新登记原始灰 #737373 给未选中的导航文字。
describe('浅色底色层次与导航灰度（跟进计划 F1）', () => {
  const light = (path: string) => byPath.get(path)?.modes?.light ?? byPath.get(path)?.value
  const dark = (path: string) => byPath.get(path)?.modes?.dark ?? byPath.get(path)?.value

  it('浅色三档灰与分隔线：页面底 #F5F5F5、卡片与当前项 #FFFFFF、内凹一档 #E6E6E6；分隔线仍是 #E6E6E6，不另设更浅的一档（T7）', () => {
    expect(light('docs.color.bg')).toBe('#F5F5F5')
    expect(light('docs.color.surface')).toBe('#FFFFFF')
    expect(light('docs.color.nav-selected')).toBe('#FFFFFF')
    expect(light('docs.color.surface-muted')).toBe('#E6E6E6')
    expect(light('docs.color.nav-hover')).toBe('#E6E6E6')
    expect(light('docs.color.drawer')).toBe('#F5F5F5')
    expect(light('docs.color.border')).toBe('#E6E6E6')
    // 页面底与分隔线要不同色：color.border.subtle 与页面灰是同一个 #F5F5F5，画在页面上就看不见了
    expect(light('docs.color.border')).not.toBe(light('docs.color.bg'))
  })

  it('深色：页面底、卡片、内凹一档、当前项、边框都与原来一致；悬停底色是新补的，导航文字与 HeroUI 一致；抽屉与页面底同色（设计负责人看过深色外壳之后的决定）', () => {
    expect(dark('docs.color.bg')).toBe('#000000')
    expect(dark('docs.color.surface')).toBe('#1A1A1A')
    expect(dark('docs.color.surface-muted')).toBe('rgba(255,255,255,0.10)')
    expect(dark('docs.color.nav-selected'), '当前项：与原来当前项用的 surface-muted 相同').toBe(dark('docs.color.surface-muted'))
    expect(dark('docs.color.border')).toBe('rgba(255,255,255,0.10)')
    expect(dark('docs.color.nav-hover')).toBe('rgba(255,255,255,0.02)')
    expect(dark('docs.color.nav-hover'), '悬停底色与当前项底色分得开').not.toBe(dark('docs.color.nav-selected'))
    expect(dark('docs.color.fg-nav')).toBe('#737373')
    // 抽屉：原来是 surface 那一档（#1A1A1A），未选中的导航文字落在上面只有 3.67:1；改成页面底（HeroUI 的窄屏抽屉就是页面底），与页面上一样是 4.43:1
    expect(dark('docs.color.drawer'), '深色抽屉与页面底同色').toBe(dark('docs.color.bg'))
    expect(light('docs.color.drawer'), '浅色抽屉与页面底同色').toBe(light('docs.color.bg'))
  })

  it('预览舞台：浅色是白色，深色是深色（#1A1A1A，与 surface 同值）；组件自己的浅色画布 stage 在两个主题下都是白色', () => {
    expect(light('docs.color.preview-stage')).toBe('#FFFFFF')
    expect(dark('docs.color.preview-stage')).toBe('#1A1A1A')
    expect(dark('docs.color.preview-stage'), '深色舞台与页面底分得开').not.toBe(dark('docs.color.bg'))
    expect(light('docs.color.stage')).toBe('#FFFFFF')
    expect(dark('docs.color.stage'), '组件只有浅色：画布不跟着变深').toBe('#FFFFFF')
  })

  it('新登记的原始灰 color.neutral.600 = #737373：标暂定，未选中的导航文字（浅色、深色）引用它', () => {
    const primitive = byPath.get('color.neutral.600')
    expect(primitive?.value).toBe('#737373')
    expect(primitive?.tier).toBe('primitive')
    expect(primitive?.provisional).toBe(true)
    expect(light('docs.color.fg-nav')).toBe('#737373')
    expect(dark('docs.color.fg-nav')).toBe('#737373')
  })

  it('中性色原始灰阶按档位由浅到深单调排列，新档位 600 排在 500 与 700 之间（命名照现有灰阶）', () => {
    const level = (hex: unknown) => parseInt(String(hex).slice(1, 3), 16)
    const ramp = manifest.tokens
      .filter((t) => /^color\.neutral\.\d+$/.test(t.path))
      .map((t) => ({ step: Number(t.path.split('.').at(-1)), level: level(t.value) }))
      .sort((a, b) => a.step - b.step)
    expect(ramp.map((r) => r.step)).toContain(600)
    for (let i = 1; i < ramp.length; i++) {
      expect(ramp[i]!.level, `档位 ${ramp[i]!.step} 应该比档位 ${ramp[i - 1]!.step} 更深`).toBeLessThan(ramp[i - 1]!.level)
    }
  })

  it('每个改动或新增的取值都写明出处：HeroUI 实测（版本、日期）与设计负责人 2026-09-30 的决定', () => {
    const decided: Record<string, string> = {
      'docs.color.bg': 'D1',
      'docs.color.surface': 'D1',
      'docs.color.surface-muted': 'D1',
      'docs.color.nav-selected': 'D1',
      'docs.color.nav-hover': 'D1',
      'docs.color.drawer': 'D1',
      'docs.color.border': 'D1',
      'docs.color.fg-nav': 'D2',
      'color.neutral.600': 'D2',
    }
    // 预览舞台没有对应的 D 编号：出处是设计负责人 2026-09-30 看过深色外壳之后的决定，加 HeroUI 示例卡片与缩略图的实测
    const stageDescription = byPath.get('docs.color.preview-stage')?.description ?? ''
    for (const needle of ['HeroUI', 'v3.2.6', '2026-09-30', '设计负责人']) expect(stageDescription, `docs.color.preview-stage 的说明要写「${needle}」`).toContain(needle)
    for (const [path, decision] of Object.entries(decided)) {
      const description = byPath.get(path)?.description ?? ''
      expect(description, `${path} 的说明要写 HeroUI 实测`).toContain('HeroUI')
      expect(description, `${path} 的说明要写 v3.2.6 与实测日期`).toContain('v3.2.6')
      expect(description, `${path} 的说明要写设计负责人 2026-09-30 的决定 ${decision}`).toContain('2026-09-30')
      expect(description, `${path} 的说明要写决定编号 ${decision}`).toContain(decision)
    }
    expect(byPath.get('docs.color.border')?.description, '分隔线深浅（T7）的取舍写在边框的说明里').toContain('T7')
  })

  it('深色说明：近似取值写明色差与「代为决定」，角色变了的说明跟着改（评审 M4）', () => {
    const description = (name: string) => darkSource.docs.color[name]?.$description ?? ''
    // 悬停底色是取最近的原始色（白 2%，与 HeroUI 的 #101011 色差 2.05，超过自动合并阈值 2）：色差与「代为决定」都要写在说明里
    expect(description('nav-hover')).toContain('ΔE2000 = 2.05')
    expect(description('nav-hover')).toContain('代为决定')
    // 深色导航文字对齐 HeroUI 是执行方代为决定（D2 只写了未选中导航文字用 #737373，没有写深色）
    expect(description('fg-nav')).toContain('代为决定')
    // 舞台取 surface 还是页面底，由执行方代为决定
    expect(description('preview-stage')).toContain('代为决定')
    // 抽屉改成页面底是设计负责人的决定，说明写明改之前与之后的对比度
    expect(description('drawer')).toContain('设计负责人')
    expect(description('drawer')).toContain('3.67:1')
    // surface、surface-muted 的角色已经挪走（抽屉、目录选中项），说明不再点这两个名字
    expect(description('surface'), 'surface 不再是抽屉背景').not.toContain('抽屉')
    expect(description('surface-muted'), 'surface-muted 不再是目录选中项').not.toContain('目录选中项')
  })
})


// 跟进计划 F2 的交接事项：参考机型改为 390×844（设计负责人 2026-09-30 决定 D-7，layout.screen；已合并到 main）。docs.component-preview-min-height 的说明
// 里写着 layout.screen 的取值，原来是旧机型的 812、375，没有跟着改。说明里写出 layout.screen 的取值时必须是现在的机型。
describe('文档站变量说明里的参考机型（D-7）', () => {
  it('docs.* 的说明里写 layout.screen.width、layout.screen.height 的取值时，是 390、844，不是旧机型的 375、812', () => {
    const stated = manifest.tokens
      .filter((token) => token.path.startsWith('docs.'))
      .flatMap((token) =>
        [...(token.description ?? '').matchAll(/layout\.screen\.(width|height)[（(](\d+)[）)]/g)].map((match) => ({ path: token.path, which: match[1]!, value: match[2]! })),
      )
    expect(stated.length, '前提：至少有一处说明写了 layout.screen 的取值（否则这条用例空转）').toBeGreaterThan(0)
    for (const { path, which, value } of stated) {
      expect(value, `${path} 的说明里 layout.screen.${which} 写成了 ${value}`).toBe(which === 'width' ? '390' : '844')
    }
  })

  it('layout.screen 自己登记的就是 390 × 844（说明里写的数字以它为准）', () => {
    expect(byPath.get('layout.screen.width')?.value).toBe('390px')
    expect(byPath.get('layout.screen.height')?.value).toBe('844px')
  })
})
