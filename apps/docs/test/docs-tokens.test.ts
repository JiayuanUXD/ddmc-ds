// 文档站设计变量（方案 §4、§14）：尺寸取 HeroUI 实测值，颜色有浅深两套取值，深色覆盖块只动 docs.*。
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

interface ManifestToken {
  path: string
  type?: string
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
// 再加修复轮 1（设计负责人看过深色外壳之后的决定）新增的 1 个：预览舞台（深色下不再是一大块白色）；
// 再加 F2 修复轮 1 新增的 1 个：深浅色切换选中项的底色（深色下原来与容器同色，看不出选中的是哪一项）；
// 再加跟进计划 F5（D6、R2）新增的代码高亮 8 个：CSS 变量主题的每个记号类别一个（CODE_KINDS）；
// 再加组件暗黑模式 D5 新增的 1 个：预览画布（设备框里组件与页面预览的画布，跟着主题变；原来借用始终浅色的 stage）；
// 再加设计负责人 2026-10-14 决定新增的 1 个：浮层预览画布（Dialog、Sheet、Toast、Menu 的预览舞台与缩略区用页面底色）
const CODE_KINDS = ['keyword', 'string', 'string-expression', 'constant', 'function', 'parameter', 'punctuation', 'comment']
const COLOR_NAMES = [
  'bg', 'surface', 'surface-muted', 'nav-selected', 'nav-hover', 'drawer', 'border', 'fg', 'fg-muted', 'fg-subtle', 'fg-nav', 'accent', 'accent-subtle', 'on-accent', 'overlay', 'stage',
  'preview-stage', 'segmented-selected', 'preview-canvas', 'preview-stage-overlay',
  ...CODE_KINDS.map((kind) => `code-${kind}`),
]
const byPath = new Map(manifest.tokens.map((t) => [t.path, t]))

describe('文档站设计变量', () => {
  it('docs.color.* 恰好是方案 §4 列出的 12 个，加跟进计划 F1 新增的 4 个、修复轮 1 新增的 1 个、F2 修复轮 1 新增的 1 个、F5 新增的代码高亮 8 个、暗黑模式 D5 新增的 1 个、浮层预览画布 1 个', () => {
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

  // 组件暗黑模式 D1 起 tokens.css 有两个 [data-theme="dark"] 块：第一个是文档站外壳等 app 自己的深色（只有 --docs-*），第二个是组件与语义的深色；
  // 另有一个跟随系统的 @media (prefers-color-scheme: dark) 块，只有组件与语义变量——文档站外壳只认 <html data-theme>，不跟随系统。
  it('tokens.css 的第一个 [data-theme="dark"] 覆盖块（文档站外壳）只覆盖 --docs-* 变量；组件与语义的深色块、跟随系统块、显式浅色块里没有 --docs-*', () => {
    const declared = (block: string) => [...block.matchAll(/^\s+(--[a-z0-9-]+):/gm)].map((m) => m[1]!)
    const starts = [...tokensCss.matchAll(/^\[data-theme="dark"\] \{$/gm)].map((m) => m.index!)
    expect(starts, '应该有两个 [data-theme="dark"] 块：文档站外壳、组件与语义').toHaveLength(2)
    const shell = declared(tokensCss.slice(starts[0], tokensCss.indexOf('\n}', starts[0])))
    expect(shell).toContain('--docs-color-bg')
    for (const name of shell) expect(name.startsWith('--docs-'), `${name} 不是文档站变量`).toBe(true)
    const components = declared(tokensCss.slice(starts[1], tokensCss.indexOf('\n}', starts[1])))
    expect(components.length).toBeGreaterThan(0)
    for (const name of components) expect(name.startsWith('--docs-'), `${name} 是文档站变量，不该在组件与语义的深色块里`).toBe(false)
    const systemStart = tokensCss.indexOf('@media (prefers-color-scheme: dark) {')
    expect(systemStart, '没有跟随系统块').toBeGreaterThan(-1)
    const system = declared(tokensCss.slice(systemStart, tokensCss.indexOf('\n}', systemStart)))
    expect(system.length).toBeGreaterThan(0)
    for (const name of system) expect(name.startsWith('--docs-'), `${name} 是文档站变量，不该跟随系统`).toBe(false)
    // D1 评审 I1：最后的 [data-theme="light"] 块（嵌套元素上的显式浅色）只重写组件与语义变量，文档站外壳的深浅仍只由 <html data-theme> 决定
    const lightStart = tokensCss.search(/^\[data-theme="light"\] \{$/m)
    expect(lightStart, '没有显式浅色块').toBeGreaterThan(-1)
    const light = declared(tokensCss.slice(lightStart, tokensCss.indexOf('\n}', lightStart)))
    expect(light.length).toBeGreaterThan(0)
    for (const name of light) expect(name.startsWith('--docs-'), `${name} 是文档站变量，不该在显式浅色块里`).toBe(false)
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
    // 本页目录：字号仍是 HeroUI 实测的 13；行高原来是 18.5714（13 × 1.428571），跟进计划 F3 按设计负责人 2026-09-30「字号值取整」取整为 19（计划 R3）
    expect(value('docs.text.toc')).toMatchObject({ fontSize: '13px', lineHeight: '19px' })
  })

  // 总览页卡片网格（overview.css 的 .docs-overview-grid）：每列不小于卡片最小宽度，放得下几列就几列。
  // 最小宽度取 200：正文最宽（正文列最大宽度减两侧内边距 = 816）时正好三列（HeroUI 实测），第四列放不下；正文不足 632 才减列。
  // 缩略图像素密度（设计负责人 2026-10-09 第二次调整：卡片上的组件要清晰，2 倍屏上不放大像素）：pnpm docs:thumbnails 按 3 倍像素渲染，无单位的倍数登记成 number
  it('总览页版式已登记（方案 §14）：行距 40、缩略图高 198、卡片最小宽 200、缩略图像素密度 3；正文最宽时是三列，不是四列', () => {
    const value = (path: string) => byPath.get(path)?.value
    expect(value('docs.overview-grid-row-gap')).toBe('40px')
    expect(value('docs.overview-thumbnail-height')).toBe('198px')
    expect(value('docs.overview-card-min-width')).toBe('200px')
    expect(byPath.get('docs.overview-thumbnail-density')).toMatchObject({ type: 'number', value: 3 })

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
    expect(dark('docs.color.stage'), '设计变量页阴影、圆角演示块的浅色底不跟着变深（设备框的画布另用 preview-canvas，暗黑模式 D5）').toBe('#FFFFFF')
  })

  // 组件暗黑模式 D5（主会话补充说明 D5-notes.md 裁定 2）：去掉「深色舞台 + 浅色设备画布」，设备框的画布跟着主题变。浅色取值与原来设备框用的 stage 相同
  // （浅色像素不变）。深色先后有过两版：第一轮引用卡片底 color.bg.card（#1F1F1F），与舞台 #1A1A1A 几乎分不开；D5 评审裁定改引用页面底 color.bg.page（#0C0C0C），
  // 让设备框的范围看得出来。设计负责人 2026-10-13 看过深色组件预览后要求去掉深色画布的黑色底（舞台上显出一块 #0C0C0C 的圆角底），取代 D5 评审的这条裁定：
  // 深色画布引用舞台 docs.color.preview-stage（#1A1A1A），与浅色一样画布与舞台同色、看不出设备框的边界。
  // 需求变更：原来这里有一条断言「深色画布不等于舞台」（为了看得出设备框），正是被这次要求取消的东西，所以删掉，改为断言两者相等；不是放宽。
  it('预览画布 preview-canvas：浅色白色（与原来设备框借用的 stage 同值）；深色与舞台 preview-stage 同色（#1A1A1A），画布与舞台看不出边界（设计负责人 2026-10-13）', () => {
    expect(light('docs.color.preview-canvas')).toBe(light('docs.color.stage'))
    expect(light('docs.color.preview-canvas')).toBe('#FFFFFF')
    expect(light('docs.color.preview-canvas'), '浅色下画布与舞台同色').toBe(light('docs.color.preview-stage'))
    expect(dark('docs.color.preview-canvas')).toBe('#1A1A1A')
    expect(dark('docs.color.preview-canvas'), '深色下画布与舞台同色（设计负责人 2026-10-13：去掉深色画布的黑色底）').toBe(dark('docs.color.preview-stage'))
    expect(darkSource.docs.color['preview-canvas'], '深色文件里引用舞台 docs.color.preview-stage，不写死、不引用组件的页面底').toMatchObject({ $value: '{docs.color.preview-stage}' })
    expect(dark('docs.color.preview-canvas'), '不再取组件页面底的夜间值 #0C0C0C').not.toBe(byPath.get('color.bg.page')?.modes?.dark)
    expect(dark('docs.color.preview-stage'), '舞台不变（要与下面的代码面板连成一块）').toBe('#1A1A1A')
  })

  // 设计负责人 2026-10-14 决定「画布改用页面底色」：就地展示的浮层（Dialog、Sheet、Toast、Menu）的预览舞台、设备框与「全部组件」页缩略区用组件的页面底色，
  // 像浮层浮在页面上。浅深两个文件都引用 color.bg.page（不写死），取值就是页面底的浅色、夜间值（#F5F5F5、#0C0C0C）；有意跟着组件暗色（见 tokens 包 dark-mode.test.ts 的例外）
  it('浮层预览画布 preview-stage-overlay：浅深都引用组件的页面底 color.bg.page，取值 #F5F5F5 / #0C0C0C；说明写明设计负责人 2026-10-14 的决定', () => {
    const page = byPath.get('color.bg.page')!
    expect(light('docs.color.preview-stage-overlay')).toBe(page.value)
    expect(dark('docs.color.preview-stage-overlay')).toBe(page.modes!.dark)
    expect([light('docs.color.preview-stage-overlay'), dark('docs.color.preview-stage-overlay')]).toEqual(['#F5F5F5', '#0C0C0C'])
    const lightSource = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/tokens/src/app/docs.json'), 'utf8')) as { docs: { color: Record<string, { $value?: string }> } }
    expect(lightSource.docs.color['preview-stage-overlay'], '浅色文件引用 color.bg.page').toMatchObject({ $value: '{color.bg.page}' })
    expect(darkSource.docs.color['preview-stage-overlay'], '深色文件同样引用 color.bg.page').toMatchObject({ $value: '{color.bg.page}' })
    for (const description of [byPath.get('docs.color.preview-stage-overlay')?.description ?? '', darkSource.docs.color['preview-stage-overlay']?.$description ?? '']) {
      expect(description).toContain('设计负责人 2026-10-14 决定浮层画布用页面底色')
    }
  })

  it('预览画布与预览舞台的说明写明设计负责人 2026-10-13 的要求（去掉深色画布的黑色底，取代 D5 评审裁定的页面底）', () => {
    const canvasDescription = darkSource.docs.color['preview-canvas']?.$description ?? ''
    for (const needle of ['2026-10-13', '设计负责人', '黑色底', 'D5 评审']) expect(canvasDescription, `深色 preview-canvas 的说明要写「${needle}」`).toContain(needle)
    expect(canvasDescription, '说明不再写「待设计负责人认可」（已有决定）').not.toContain('待设计负责人认可')
    for (const path of ['docs.color.preview-canvas', 'docs.color.preview-stage']) {
      const description = byPath.get(path)?.description ?? ''
      expect(description, `${path} 的说明要写设计负责人 2026-10-13 的要求`).toContain('2026-10-13')
      expect(description, `${path} 的说明不再写深色画布取页面底 #0C0C0C`).not.toContain('#0C0C0C')
      expect(description, `${path} 的说明不再写「待设计负责人认可」`).not.toContain('待设计负责人认可')
    }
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

// F2 修复轮 1：深浅色切换选中项的底色。HeroUI 实测（v3.2.6，1440×900，2026-09-30，像素取样）：深色页面底 #060607、容器 #202023、选中项 #2C2C2C；
// 浅色页面底 #F5F5F5、容器 #EDEDEE、选中项 #F9F9F9。叮咚深色原来选中项取 docs.color.surface（#1A1A1A），容器取 docs.color.surface-muted
// （白 10% 叠在黑底上，也是 #1A1A1A），同色；不新增原始色（主会话裁定），现有原始灰里比 #1A1A1A 亮的一档是 neutral.700（#4D4D4D）。
// HeroUI 深色的容器明显比页面底亮（#202023 对 #060607），所以保持容器是 surface-muted，只把选中项抬高一档；
// 「容器改黑、选中项取 #1A1A1A」会让容器与页面底融为一体，与 HeroUI 的层次关系不符。
describe('深浅色切换选中项的底色（F2 修复轮 1）', () => {
  const light = (path: string) => byPath.get(path)?.modes?.light ?? byPath.get(path)?.value
  const dark = (path: string) => byPath.get(path)?.modes?.dark ?? byPath.get(path)?.value

  it('docs.color.segmented-selected：浅色是白色（与原来选中项用的 surface 一样，浅色不变），深色是 neutral.700（#4D4D4D）', () => {
    expect(light('docs.color.segmented-selected')).toBe('#FFFFFF')
    expect(dark('docs.color.segmented-selected')).toBe('#4D4D4D')
    expect(light('docs.color.segmented-selected'), '浅色与 surface 同值，浅色外观没有变').toBe(light('docs.color.surface'))
  })

  it('深色下它与容器（docs.color.surface-muted）、页面底（docs.color.bg）都分得开；不靠新增原始色', () => {
    expect(dark('docs.color.segmented-selected')).not.toBe(dark('docs.color.surface'))
    expect(dark('docs.color.segmented-selected')).not.toBe(dark('docs.color.surface-muted'))
    expect(dark('docs.color.segmented-selected')).not.toBe(dark('docs.color.bg'))
    // 没有新增原始色：#4D4D4D 是 color.neutral.700，原来就在
    expect(byPath.get('color.neutral.700')?.value).toBe('#4D4D4D')
  })

  it('说明写明出处：HeroUI 实测（版本、日期、三个颜色）、为什么不取 surface、不新增原始色', () => {
    const description = byPath.get('docs.color.segmented-selected')?.description ?? ''
    for (const needle of ['HeroUI', 'v3.2.6', '2026-09-30', '#202023', '#2C2C2C', '#060607', 'neutral.700', '不新增原始色']) {
      expect(description, `docs.color.segmented-selected 的说明要写「${needle}」`).toContain(needle)
    }
    const darkDescription = darkSource.docs.color['segmented-selected']?.$description ?? ''
    for (const needle of ['neutral.700', '#1A1A1A', 'HeroUI']) expect(darkDescription, `深色说明要写「${needle}」`).toContain(needle)
  })
})

// F2 评审 M5：令牌的说明要跟着用途改。切换项现在是 26 × 26 的正方形（宽高共用 docs.segmented-item-height），未选中的图标用 docs.color.fg-nav。
describe('令牌说明与用途一致（F2 评审 M5）', () => {
  it('docs.segmented-item-height 的说明写明宽与高都取它（26 × 26 的正方形），标签不再只说「高度」', () => {
    const token = byPath.get('docs.segmented-item-height') as (ManifestToken & { label?: string }) | undefined
    expect(token?.description ?? '').toContain('宽')
    expect(token?.description ?? '').toContain('26 × 26')
    expect(token?.description ?? '').toContain('图标')
    expect(token?.label ?? '', '标签跟着用途改成「尺寸」').toContain('尺寸')
  })

  it('docs.color.fg-nav 的说明把深浅色切换里未选中的图标也列为用途，并写明 HeroUI 实测', () => {
    const description = byPath.get('docs.color.fg-nav')?.description ?? ''
    expect(description).toContain('深浅色切换')
    expect(description).toContain('图标')
    for (const needle of ['HeroUI', 'v3.2.6', '2026-09-30', 'D2']) expect(description, `docs.color.fg-nav 的说明仍要写「${needle}」`).toContain(needle)
  })
})

// 跟进计划 F3（设计负责人 2026-09-30 的决定，计划 R3）：「正文改为 14 号字，其他字号相应降级」→「仅针对中文部分」→「对，就按这个做，字号值取整」。
// 只缩小汉字与全角标点：各层级的中文字号 = round(原字号 × 14/16)，登记为 docs.font.cjk-size.<层级>；英文、数字、代码字号不变（docs.text.* 的字号不动），
// 行高保持现值，只把本页目录的 18.5714 取整为 19。docs.text.<层级> 的字体列表最前面加该层级的中文别名（只覆盖汉字），别名的 @font-face 由
// pnpm tokens:build 生成到 dist/docs-cjk-fonts.css（见 packages/tokens/test/docs-cjk-fonts.test.ts），字宽在浏览器里实测见 test/browser/cjk-typography.test.tsx。
describe('中文字号降一级：只缩小汉字（跟进计划 F3）', () => {
  /** [层级, 原字号, 中文字号, 行高, 字重]：补充说明第二节的目标取值表 */
  const SCALE = [
    ['h1', 28, 25, '42px', 600],
    ['h2', 24, 21, '32px', 600],
    ['h3', 20, 18, '32px', 600],
    ['body', 16, 14, '24px', 400],
    ['card-title', 16, 14, '28px', 500],
    ['brand', 16, 14, '24px', 600],
    ['search-input', 18, 16, '28px', 400],
    ['nav', 14, 12, '20px', 400],
    ['label', 14, 12, '20px', 500],
    ['table', 14, 12, '24px', 400],
    ['table-head', 14, 12, '24px', 600],
    ['toc', 13, 11, '19px', 400],
    ['button-sm', 12, 11, '16px', 500],
    ['badge', 10, 9, '20px', 600],
  ] as const
  const BASE_FAMILY = 'PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif'
  const typography = (path: string) => byPath.get(path)?.value as { fontFamily: string; fontSize: string; lineHeight: string; fontWeight: number } | undefined
  const label = (path: string) => (byPath.get(path) as (ManifestToken & { label?: string }) | undefined)?.label ?? ''

  it('中文字号 = round(原字号 × 14/16)，就是表里的数，登记在 docs.font.cjk-size.<层级>；除了代码，docs.text.* 每个层级都有，代码没有', () => {
    for (const [level, base, cjk] of SCALE) {
      expect(Math.round((base * 14) / 16), `${level}：${base} × 14/16 取整`).toBe(cjk)
      expect(byPath.get(`docs.font.cjk-size.${level}`)?.value, `docs.font.cjk-size.${level}`).toBe(`${cjk}px`)
    }
    const registered = manifest.tokens.filter((t) => t.path.startsWith('docs.font.cjk-size.')).map((t) => t.path.slice('docs.font.cjk-size.'.length))
    expect(registered.sort()).toEqual(SCALE.map(([level]) => level).sort())
    const textLevels = manifest.tokens.filter((t) => t.path.startsWith('docs.text.')).map((t) => t.path.slice('docs.text.'.length))
    expect(textLevels.filter((level) => !registered.includes(level)), '只有代码（等宽字体）不参与').toEqual(['code'])
  })

  it('英文、数字的字号不变：docs.text.* 的字号、字重原样；行高保持现值，只有本页目录 18.5714 → 19；代码整条不变', () => {
    for (const [level, base, , lineHeight, weight] of SCALE) {
      expect(typography(`docs.text.${level}`), `docs.text.${level}`).toMatchObject({ fontSize: `${base}px`, lineHeight, fontWeight: weight })
    }
    expect(typography('docs.text.code')).toEqual({
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
      fontSize: '13px',
      lineHeight: '18.5714px',
      fontWeight: 400,
    })
  })

  it('字体列表：每个层级最前面是自己的中文别名 ddmc-docs-cjk-<层级>，后面原样是共用的 font.family.base；font.family.base 本身不改', () => {
    expect(byPath.get('font.family.base')?.value, '共用变量不改：组件预览与导出页面也用它').toBe(BASE_FAMILY)
    for (const [level] of SCALE) expect(typography(`docs.text.${level}`)?.fontFamily).toBe(`ddmc-docs-cjk-${level}, ${BASE_FAMILY}`)
    expect(typography('docs.text.code')?.fontFamily).not.toContain('ddmc-docs-cjk')
  })

  it('中文字号的设计变量：中文标签（与 docs.text 同名层级对应）、说明写明出处、标暂定', () => {
    for (const [level] of SCALE) {
      const path = `docs.font.cjk-size.${level}`
      expect(label(path), `${path} 的标签`).toBe(label(`docs.text.${level}`).replace('文档站·文字·', '文档站·中文字号·'))
      expect(label(path)).toMatch(/^文档站·中文字号·/)
      const description = byPath.get(path)?.description ?? ''
      for (const needle of ['设计负责人 2026-09-30 决定', '只缩小汉字', '14/16', '取整']) expect(description, `${path} 的说明要写「${needle}」`).toContain(needle)
      expect(byPath.get(path)?.provisional, `${path} 标暂定`).toBe(true)
    }
    const toc = byPath.get('docs.text.toc')?.description ?? ''
    expect(toc, '本页目录的说明写明行高取整的出处').toContain('19')
    expect(toc).toContain('2026-09-30')
  })

  /** unicode-range 字符串 → 码位区间 */
  function parseRanges(range: string): [number, number][] {
    return range.split(',').map((part) => {
      const match = /^U\+([0-9A-F]+)(?:-([0-9A-F]+))?$/i.exec(part.trim())
      if (!match) throw new Error(`unicode-range 里认不出的一段：${part}`)
      const start = Number.parseInt(match[1]!, 16)
      const end = Number.parseInt(match[2] ?? match[1]!, 16)
      if (end < start) throw new Error(`区间倒了：${part}`)
      return [start, end]
    })
  }

  it('覆盖范围 docs.font.cjk-unicode-range：汉字（含扩展 A 与以后各区、兼容汉字）、中文标点、全角字符、竖排与兼容形式都在；ASCII、中英共用的标点不在', () => {
    const token = byPath.get('docs.font.cjk-unicode-range')
    expect(token?.type).toBe('string')
    const ranges = parseRanges(String(token?.value))
    const covers = (codePoint: number) => ranges.some(([start, end]) => codePoint >= start && codePoint <= end)
    const inside: Record<string, number[]> = {
      '汉字（基本区首尾、常用字）': [0x4e00, 0x9fff, ...[...'中文汉字规则'].map((c) => c.codePointAt(0)!)],
      '扩展 A': [0x3400, 0x4dbf],
      '扩展 B 及以后（第二、第三辅助平面）': [0x20000, 0x2a6df, 0x30000],
      '兼容汉字': [0xf900, 0xfaff],
      '中文标点（CJK 符号与标点）': [0x3000, ...[...'、。「」『』【】《》〈〉〔〕'].map((c) => c.codePointAt(0)!)],
      '全角字符': [...'，：；！？（）～￥＠Ａｚ０｟｠￠￡￦'].map((c) => c.codePointAt(0)!),
      '竖排形式、CJK 兼容形式': [0xfe10, 0xfe19, 0xfe30, 0xfe4f],
    }
    for (const [what, codePoints] of Object.entries(inside)) {
      for (const codePoint of codePoints) expect(covers(codePoint), `${what}：U+${codePoint.toString(16).toUpperCase()} 要在别名里`).toBe(true)
    }
    // 不在：ASCII（英文、数字、半角标点、空格）；中英文共用的弯引号、破折号、省略号、间隔号（补充说明裁定 2：免得英文里的引号换成中文字体）；日文假名
    const outside: Record<string, number[]> = {
      'ASCII': Array.from({ length: 0x7e - 0x20 + 1 }, (_, i) => 0x20 + i),
      '弯引号': [0x2018, 0x2019, 0x201c, 0x201d],
      '破折号、省略号': [0x2014, 0x2026],
      '间隔号、乘号': [0xb7, 0xd7],
      '日文假名': [0x3042, 0x30a2],
      // F3 评审 Minor 2：半角及全角形式（U+FF00–FFEF）里还有半角 CJK 标点（U+FF61–FF64）、半角片假名（U+FF65–FF9F）、半角韩文字母（U+FFA0–FFDC），
      // 它们不是全角字符，不该换成苹方并缩小。区段收窄为 U+FF00-FF60（全角 ASCII 与全角括号）与 U+FFE0-FFEF（全角符号如 ￥ 与半角符号）
      '半角 CJK 标点': [0xff61, 0xff64],
      '半角片假名': [0xff65, 0xff71, 0xff9f],
      '半角韩文字母': [0xffa0, 0xffa1, 0xffdc],
    }
    for (const [what, codePoints] of Object.entries(outside)) {
      for (const codePoint of codePoints) expect(covers(codePoint), `${what}：U+${codePoint.toString(16).toUpperCase()} 不该在别名里`).toBe(false)
    }
    expect(token?.description ?? '', '说明写明不含中英共用标点的取舍').toContain('2014')
    expect(token?.description ?? '', '说明写明不含半角片假名、半角韩文与半角 CJK 标点（F3 评审 Minor 2）').toMatch(/半角片假名.*半角韩文|半角韩文.*半角片假名/)
  })

  it('本机中文字体名 docs.font.cjk-local.<字重>：三档字重，名字是可以给 local() 用的 PostScript 名与全名（不是家族名）；苹方排最前', () => {
    const names = (weight: string) => byPath.get(`docs.font.cjk-local.${weight}`)?.value as string[] | undefined
    const keys = manifest.tokens.filter((t) => t.path.startsWith('docs.font.cjk-local.')).map((t) => t.path.slice('docs.font.cjk-local.'.length))
    expect(keys.sort()).toEqual(['medium', 'regular', 'semibold'])
    // macOS 苹方：每档字重一个面（本机实测 Chromium 的 local() 认 PostScript 名与全名，不认家族名「PingFang SC」）
    expect(names('regular')?.slice(0, 2)).toEqual(['PingFangSC-Regular', 'PingFang SC Regular'])
    expect(names('medium')?.slice(0, 2)).toEqual(['PingFangSC-Medium', 'PingFang SC Medium'])
    expect(names('semibold')?.slice(0, 2)).toEqual(['PingFangSC-Semibold', 'PingFang SC Semibold'])
    for (const weight of keys) {
      const list = names(weight) ?? []
      expect(new Set(list).size, `${weight} 没有重复`).toBe(list.length)
      expect(list, `${weight} 不放家族名（local() 只认具体的字面）`).not.toContain('PingFang SC')
      expect(byPath.get(`docs.font.cjk-local.${weight}`)?.provisional).toBe(true)
    }
    // Windows 微软雅黑只有常规与粗体：500 按 CSS 的字重匹配落到常规、600 落到粗体，与浏览器给这些字重挑系统字体的结果一致，不靠浏览器合成粗体
    expect(names('regular')).toContain('Microsoft YaHei')
    expect(names('medium')).toContain('Microsoft YaHei')
    expect(names('semibold')).toContain('Microsoft YaHei Bold')
    // Linux 思源黑体 / Noto Sans CJK SC：有中黑；没有中粗，600 用粗体
    expect(names('regular')).toContain('NotoSansCJKsc-Regular')
    expect(names('medium')).toContain('NotoSansCJKsc-Medium')
    expect(names('semibold')).toContain('NotoSansCJKsc-Bold')
  })
})

// 代码语法高亮的配色（跟进计划 F5：D6、R2；补充说明裁定 2）：Shiki 的 CSS 变量主题，每个记号类别映射到一个 docs.color.code-*，浅色、深色各一套；
// 颜色只用叮咚原始色或已有语义色（浅色代码底 #E6E6E6 上原有的红、蓝都不到 4.5:1，新登记 red.800、blue.800 两档）；每个类别的文字对代码底的
// 对比度 ≥ 4.5:1（代码字号 13，按正文文字的要求）。深色代码底是白色 10% 叠在黑色页面底上，先叠色再算。
describe('代码语法高亮的配色（跟进计划 F5）', () => {
  const light = (path: string) => byPath.get(path)?.modes?.light ?? byPath.get(path)?.value
  const dark = (path: string) => byPath.get(path)?.modes?.dark ?? byPath.get(path)?.value

  /** '#RRGGBB' 或 'rgba(r,g,b,a)' → [r, g, b, a] */
  function parseColor(value: unknown): [number, number, number, number] {
    const text = String(value)
    const hex = /^#([0-9a-f]{6})$/i.exec(text)?.[1]
    if (hex) return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).concat(1) as [number, number, number, number]
    const rgba = /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/.exec(text)
    if (rgba) return [Number(rgba[1]), Number(rgba[2]), Number(rgba[3]), Number(rgba[4])]
    throw new Error(`认不出的颜色：${text}`)
  }
  /** 半透明的颜色叠在不透明的底上（底可以是登记的颜色，也可以是已经叠好的 [r, g, b]） */
  function over(top: unknown, base: unknown): [number, number, number] {
    const [r, g, b, a] = parseColor(top)
    const [br, bg, bb] = Array.isArray(base) ? (base as number[]) : parseColor(base)
    return [r * a + br * (1 - a), g * a + bg * (1 - a), b * a + bb * (1 - a)]
  }
  /** WCAG 2 相对亮度与对比度 */
  function luminance([r, g, b]: readonly number[]): number {
    const lin = (c: number) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4)
    return 0.2126 * lin(r!) + 0.7152 * lin(g!) + 0.0722 * lin(b!)
  }
  function contrast(a: readonly number[], b: readonly number[]): number {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
    return (hi! + 0.05) / (lo! + 0.05)
  }

  it('每个记号类别都登记了浅色、深色两套取值，深色与浅色不同', () => {
    for (const kind of CODE_KINDS) {
      const path = `docs.color.code-${kind}`
      expect(light(path), `${path} 浅色`).toMatch(/^#[0-9A-F]{6}$/)
      expect(dark(path), `${path} 深色`).toMatch(/^#[0-9A-F]{6}$/)
      expect(dark(path), `${path} 深色与浅色不同`).not.toBe(light(path))
    }
  })

  it('每个类别的文字对代码底（docs.color.surface-muted；深色先叠在页面底上）的对比度 ≥ 4.5:1', () => {
    const lightBase = over(light('docs.color.surface-muted'), light('docs.color.bg'))
    const darkBase = over(dark('docs.color.surface-muted'), dark('docs.color.bg'))
    expect(darkBase.map(Math.round), '深色代码底叠出来是 #1A1A1A').toEqual([26, 26, 26])
    for (const kind of CODE_KINDS) {
      const path = `docs.color.code-${kind}`
      expect(contrast(over(light(path), lightBase), lightBase), `${path} 浅色对比度`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(over(dark(path), darkBase), darkBase), `${path} 深色对比度`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('类别之间分得开：关键字、字符串、常量、函数、注释在同一主题里互不同色', () => {
    const distinct = ['keyword', 'string-expression', 'constant', 'function', 'comment']
    for (const mode of [light, dark]) {
      const values = distinct.map((kind) => mode(`docs.color.code-${kind}`))
      expect(new Set(values).size, values.join(' ')).toBe(distinct.length)
    }
  })

  it('只引用原始色或已有语义色（DS-1）；中文标签、写明出处与对比度的说明、标暂定', () => {
    const lightSource = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/tokens/src/app/docs.json'), 'utf8')) as {
      docs: { color: Record<string, { $value: string; $description?: string; $extensions?: { 'com.ddmc'?: { label?: string; provisional?: boolean } } }> }
    }
    const darkColors = darkSource.docs.color as Record<string, { $value?: string; $description?: string }>
    for (const kind of CODE_KINDS) {
      const name = `code-${kind}`
      const source = lightSource.docs.color[name]!
      expect(source.$value, `${name} 浅色引用叮咚的颜色`).toMatch(/^\{color\.[a-z-]+\.[a-z0-9-]+\}$/)
      expect(darkColors[name]?.$value, `${name} 深色引用叮咚的颜色`).toMatch(/^\{color\.[a-z-]+\.[a-z0-9-]+\}$/)
      expect(source.$extensions?.['com.ddmc']?.label, `${name} 的中文标签`).toMatch(/^文档站·颜色·代码/)
      expect(source.$extensions?.['com.ddmc']?.provisional).toBe(true)
      for (const needle of ['HeroUI', 'Shiki', ':1']) expect(source.$description, `${name} 的说明要写「${needle}」`).toContain(needle)
      expect(darkColors[name]?.$description, `${name} 的深色说明要写对比度`).toContain(':1')
    }
  })

  it('新登记的原始色 color.red.800、color.blue.800：暂定，按取值排在各自色阶 700 之后（更深），说明写明出处与理由', () => {
    for (const [path, below] of [
      ['color.red.800', 'color.red.700'],
      ['color.blue.800', 'color.blue.700'],
    ] as const) {
      const token = byPath.get(path)
      expect(token?.tier, path).toBe('primitive')
      expect(token?.provisional, path).toBe(true)
      expect(luminance(parseColor(token?.value)), `${path} 比 ${below} 深`).toBeLessThan(luminance(parseColor(byPath.get(below)?.value)))
      for (const needle of ['F5', 'HeroUI', 'ΔE2000', '4.5:1', 'Figma']) expect(token?.description ?? '', `${path} 的说明要写「${needle}」`).toContain(needle)
    }
  })
})

