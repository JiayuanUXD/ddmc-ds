// manifest 脚本测试（任务 9，裁决 1）：用 `pnpm exec tsx` 跑真实脚本，`--out` 指向临时目录，
// 不写进仓库的 dist-manifest/（该目录被 git 忽略，但测试仍应避免依赖/污染仓库内的产物）。
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { buildTokenIndex, resolveThemeKeyClass, type TokenEntry, type TokenManifest } from '../scripts/manifest.js'

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

// D7（final-fix）：见 test/content.test.ts 顶部注释——同样的"创建时登记、afterEach 统一清理"做法，
// 这里额外会用到两个临时目录（--out 与 --tokens 指向的缺失文件所在目录），一并登记。
const createdRoots: string[] = []
function mkTmp(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  createdRoots.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of createdRoots.splice(0)) rmSync(dir, { recursive: true, force: true })
})

interface RunResult {
  status: number
  stdout: string
  stderr: string
}

function run(args: string[]): RunResult {
  try {
    const stdout = execFileSync('pnpm', ['exec', 'tsx', 'scripts/manifest.ts', ...args], { cwd: packageRoot, encoding: 'utf8' })
    return { status: 0, stdout, stderr: '' }
  } catch (e) {
    const err = e as { status: number | null; stdout: string; stderr: string }
    return { status: err.status ?? 1, stdout: err.stdout, stderr: err.stderr }
  }
}

interface ManifestEventLike {
  name: string
  label: string
  description: string | null
  payloadSchema: unknown
}

interface ManifestState {
  name: string
  label: string
  props?: Record<string, unknown>
}

interface ComponentEntry {
  name: string
  label: string
  layer: string
  source: string
  tokens: Array<{ path: string }>
  states: ManifestState[]
  callbacks: ManifestEventLike[]
  events: ManifestEventLike[]
  propsSchema: unknown
}

interface BlockEntry {
  name: string
  source: string
  slots: string[]
  tokens: Array<{ path: string }>
  states: ManifestState[]
  callbacks: ManifestEventLike[]
  events: ManifestEventLike[]
}

interface PageEntry {
  id: string
  dsVersion: string
  templates: string[]
  blocks: string[]
  components: string[]
  states: string[]
  tokens: Array<{ path: string }>
}

function runManifest(outDir: string): string {
  return run(['--out', outDir]).stdout
}

describe('manifest：生成 dist-manifest/{tokens,components,blocks,pages}.json', () => {
  it('components.json 里 Button 的「用到的设计变量」非空', () => {
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const components = JSON.parse(readFileSync(join(outDir, 'components.json'), 'utf8')) as ComponentEntry[]
    const button = components.find((c) => c.name === 'Button')
    expect(button).toBeDefined()
    expect(button!.tokens.length).toBeGreaterThan(0)
  }, 30000)

  it('pages.json 列出 product-detail 用到的全部楼层、骨架与状态', () => {
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const pages = JSON.parse(readFileSync(join(outDir, 'pages.json'), 'utf8')) as PageEntry[]
    const pd = pages.find((p) => p.id === 'product-detail')
    expect(pd).toBeDefined()
    expect(pd!.blocks).toEqual(
      expect.arrayContaining([
        'ProductGallery',
        'ProductSummary',
        'PromoBar',
        'ServiceBar',
        'BottomActionBar',
        'PriceEstimate',
        'PromoActivities',
        'CouponList',
      ]),
    )
    expect(pd!.templates).toEqual(expect.arrayContaining(['secondary', 'sheet']))
    expect(pd!.states).toEqual(expect.arrayContaining(['viewCoupons', 'outOfStock']))
    expect(pd!.dsVersion).toBeTruthy()
  }, 30000)

  it('blocks.json 带 slots；tokens.json 是设计变量清单的副本', () => {
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const blocksManifest = JSON.parse(readFileSync(join(outDir, 'blocks.json'), 'utf8')) as BlockEntry[]
    const couponList = blocksManifest.find((b) => b.name === 'CouponList')
    expect(couponList?.slots).toEqual(['content'])

    const tokens = JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8')) as { tokens: unknown[] }
    expect(Array.isArray(tokens.tokens)).toBe(true)
    expect(tokens.tokens.length).toBeGreaterThan(0)
  }, 30000)
})

// 阶段 3 修复轮 Track D（final-review.md I4："The manifest has a regex with no enum"）：
// components.json 里每个标了 tokenKind 的字段（Tag 的 tone.{bg,border,text}/gradient），propsSchema
// 现在应该带上一份该 kind 全部合法路径的 enum——供文档站/AI 提示做真正的枚举校验/自动完成，而不是
// 只在提示文案里说"应该是一个颜色类路径"却给不出候选列表。
describe('manifest：tokenKind 字段的 propsSchema 自动带上 enum（final-review.md I4）', () => {
  it('Tag 的 tone.bg/tone.border/tone.text/gradient 都带 tokenKind 与对应类型的全部合法路径', () => {
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const components = JSON.parse(readFileSync(join(outDir, 'components.json'), 'utf8')) as ComponentEntry[]
    const tokensManifest = JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8')) as { tokens: Array<{ path: string; type: string; tier: string }> }
    // 评审 M3（2026-10-13）：enum 不收 app 层变量（文档站的 docs.*、查看器的 viewer.*、手机外壳的 device-shell.*）——它们是 app 自己的展示用变量，
    // 组件库代码不许引用（TL_APP），也不该进 AI 上下文（components.json 是 AI 生成页面的清单）。原来这里按 $type 取全部路径，含 app 层
    const colorPaths = tokensManifest.tokens.filter((t) => t.type === 'color' && t.tier !== 'app').map((t) => t.path).sort()
    const gradientPaths = tokensManifest.tokens.filter((t) => t.type === 'gradient' && t.tier !== 'app').map((t) => t.path).sort()
    expect(tokensManifest.tokens.some((t) => t.type === 'color' && t.tier === 'app'), '前提：清单里确实有 app 层的颜色变量').toBe(true)
    expect(colorPaths.length).toBeGreaterThan(0)
    expect(gradientPaths.length).toBeGreaterThan(0)

    const tag = components.find((c) => c.name === 'Tag')
    expect(tag).toBeDefined()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const schema = tag!.propsSchema as any
    const toneProps = schema.properties.tone.properties

    for (const field of [toneProps.bg, toneProps.border, toneProps.text]) {
      expect(field.tokenKind).toBe('color')
      expect([...field.enum].sort()).toEqual(colorPaths)
    }
    expect(schema.properties.gradient.tokenKind).toBe('gradient')
    expect([...schema.properties.gradient.enum].sort()).toEqual(gradientPaths)

    for (const field of [toneProps.bg, toneProps.border, toneProps.text, schema.properties.gradient]) {
      expect((field.enum as string[]).filter((p) => /^(docs|viewer|device-shell)\./.test(p)), 'enum 里没有 app 层变量').toEqual([])
    }

    // 不同 kind 不该混进彼此的 enum
    expect(schema.properties.gradient.enum).not.toEqual(expect.arrayContaining(['color.brand.default']))
    expect(toneProps.text.enum).not.toEqual(expect.arrayContaining(gradientPaths))
  }, 30000)

  it('Button 的渐变与文字颜色限制为相应类型变量，普通字段不受影响', () => {
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const components = JSON.parse(readFileSync(join(outDir, 'components.json'), 'utf8')) as ComponentEntry[]
    const button = components.find((c) => c.name === 'Button')
    expect(button).toBeDefined()
    const schema = button!.propsSchema as { properties: Record<string, { type?: string; tokenKind?: string; enum?: string[] }> }
    const tokens = (JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8')) as { tokens: Array<{ path: string; type: string; tier: string }> }).tokens
    for (const [field, kind] of [['gradient', 'gradient'], ['textColor', 'color']] as const) {
      expect(schema.properties[field]!.tokenKind).toBe(kind)
      expect([...schema.properties[field]!.enum!].sort()).toEqual(tokens.filter(t => t.type === kind && t.tier !== 'app').map(t => t.path).sort())
    }
    for (const field of ['fullWidth', 'disabled']) {
      expect(schema.properties[field]!.type).toBe('boolean')
      expect(schema.properties[field]!.tokenKind).toBeUndefined()
      expect(schema.properties[field]!.enum).toBeUndefined()
    }
  }, 30000)
})

// 阶段 3 修复轮 Track D（final-review.md minor："11 process notes leak into components.json
// descriptions"）：contract 的 label/description/summary 等面向人的文案不应该带内部过程记录
// （"fix round…"/"P<N>-R…"/"Task <N>"/"阶段 <N> 任务…"）——这类说明属于 rules.md 的沿革记录，不应该
// 出现在清单里（AI 提示/文档站读到的是"现在长什么样"，不需要也不应该知道"哪一轮改的"）。递归扫描
// 整个 JSON 结构的每个字符串字段，不假设只有哪几个具体字段名会中招——新字段以后加了同样受保护。
const PROCESS_NOTE_PATTERN = /fix round|P\d+-R\d+|Task\s?\d+|阶段\s?\d+\s?任务/

// 接手 T6（评审 C1 第 2 条）：条目新增的 `rules` 字段是 rules.md 全文，而本守卫自己就说「沿革记录应该写在各组件的
// rules.md」——所以只跳过每个条目顶层的 `rules` 键（它与 rules.md 逐字相等，由下面「条目带 rules」用例钉住），
// 其余字段照查。
function collectProcessNoteHits(value: unknown, path: string, hits: string[]): void {
  if (typeof value === 'string') {
    if (PROCESS_NOTE_PATTERN.test(value)) hits.push(`${path}: ${value}`)
    return
  }
  if (Array.isArray(value)) {
    value.forEach((item, i) => collectProcessNoteHits(item, `${path}[${i}]`, hits))
    return
  }
  if (value && typeof value === 'object') {
    for (const [key, v] of Object.entries(value)) collectProcessNoteHits(v, `${path}.${key}`, hits)
  }
}

describe('manifest：components.json/blocks.json 不含内部过程记录（final-review.md minor，Track D）', () => {
  it('两份清单里的每个字符串字段都不含 "fix round"/"P<N>-R<N>"/"Task <N>"/"阶段 <N> 任务" 这类说明；这类沿革记录应该写在各组件的 rules.md', () => {
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const components = JSON.parse(readFileSync(join(outDir, 'components.json'), 'utf8')) as unknown[]
    const blocksManifest = JSON.parse(readFileSync(join(outDir, 'blocks.json'), 'utf8')) as unknown[]
    const hits: string[] = []
    const withoutRules = (entry: unknown) => {
      const { rules: _rules, ...rest } = entry as Record<string, unknown>
      return rest
    }
    components.forEach((c, i) => collectProcessNoteHits(withoutRules(c), `components[${i}]`, hits))
    blocksManifest.forEach((b, i) => collectProcessNoteHits(withoutRules(b), `blocks[${i}]`, hits))
    expect(hits).toEqual([])
  }, 30000)
})

// 接手 T6（评审 C1 第 2 条、总体方案 §6.4 第 2 条「AI 读取 blocks.json、components.json（含参数定义、使用规则）」）
describe('manifest：条目带 rules（rules.md 全文）', () => {
  it('blocks.json/components.json 每个条目都有 rules 字段（字符串或 null），内容等于对应 rules.md', () => {
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const repoRoot = resolve(packageRoot, '../..')
    let withRules = 0
    for (const file of ['components.json', 'blocks.json']) {
      const entries = JSON.parse(readFileSync(join(outDir, file), 'utf8')) as Array<{ name: string; source: string; rules?: unknown }>
      expect(entries.length).toBeGreaterThan(0)
      for (const entry of entries) {
        expect(entry, `${file} ${entry.name} 没有 rules 字段`).toHaveProperty('rules')
        const rulesPath = join(repoRoot, entry.source, 'rules.md')
        const expected = existsSync(rulesPath) ? readFileSync(rulesPath, 'utf8') : null
        expect(entry.rules, `${file} ${entry.name} 的 rules 与 ${entry.source}/rules.md 不一致`).toBe(expected)
        if (expected !== null) withRules++
      }
    }
    expect(withRules).toBeGreaterThan(0)
  }, 30000)
})

describe('manifest：「用到的设计变量」准确性（final-fix D3）', () => {
  it('Button 的设计变量列表恰好等于一份显式期望清单（含间距/圆角，不是随便非空就行）', () => {
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const components = JSON.parse(readFileSync(join(outDir, 'components.json'), 'utf8')) as ComponentEntry[]
    const button = components.find((c) => c.name === 'Button')
    expect(button).toBeDefined()
    // 按 path 排序：button.label-md（组件值）、gradient.brand、颜色（color.*）、opacity.disabled、
    // radius.full（rounded-full）、size.*/space.*（h-* 归 size.*，gap-*/px-*/py-* 归 space.*——
    // final-fix D2 需求 1 的前缀族区分，SIZE_SPEC 里 h-42/h-30/h-24/h-20 只用了 h 这个尺寸类前缀，
    // gap-6/px-24/py-12/gap-3/px-12/py-6/px-9/py-5/py-4 都是间距类前缀，去重后是 space.{3,4,5,6,9,
    // 12,24}；xxlarge 尺寸的 px-16 再加一档 space.16）、text.header/standard.*（type-* 工具类精确匹配）。
    expect(button!.tokens.map((t) => t.path)).toEqual([
      'button.compact-height',
      'button.label-md',
      'button.neutral-border',
      'button.ranking-inset-shadow',
      'color.brand.default',
      'color.text.inverse',
      'color.text.primary',
      'gradient.brand',
      'opacity.disabled',
      'radius.6',
      'radius.full',
      'size.0-5',
      'size.1',
      'size.20',
      'size.24',
      'size.30',
      'size.42',
      'size.44',
      'space.12',
      'space.16',
      'space.18',
      'space.24',
      'space.3',
      'space.4',
      'space.5',
      'space.6',
      'space.9',
      'text.header.11',
      'text.header.14',
      'text.header.16',
      'text.standard.10',
      'text.standard.11',
    ])
  }, 30000)

  it('NavBar 的设计变量列表不包含 color.brand.pressed（那只出现在 demos 的背景装饰里，不是 NavBar 自己用到的）', () => {
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const components = JSON.parse(readFileSync(join(outDir, 'components.json'), 'utf8')) as ComponentEntry[]
    const navBar = components.find((c) => c.name === 'NavBar')
    expect(navBar).toBeDefined()
    expect(navBar!.tokens.map((t) => t.path)).not.toContain('color.brand.pressed')
  }, 30000)

  // 接手 T5（D-6）：骨架实现新增了占位说明（index.tsx 的 <p className="type-standard-14 text-tertiary" style={{ padding: vars.space['15'] }}>），
  // text.standard.14 从此是实现自己用到的变量，不再是「只在 demos 里出现」的例子；space.9 仍然只在 sheet.demos.tsx 的示例内容里出现。
  // 所以这里改为：示例专用的 space.9 必须被排除，实现里真用到的三个变量必须列出（列表恰好是这三个）。
  it('SheetTemplate 的设计变量列表排除只在 demos 里出现的变量（space.9 只在 sheet.demos.tsx 的示例内容里出现），只列实现用到的（占位说明的 text.standard.14、color.text.tertiary、space.15）', () => {
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const blocksManifest = JSON.parse(readFileSync(join(outDir, 'blocks.json'), 'utf8')) as BlockEntry[]
    const sheet = blocksManifest.find((b) => b.name === 'SheetTemplate')
    expect(sheet).toBeDefined()
    const paths = sheet!.tokens.map((t) => t.path)
    expect(paths).not.toContain('space.9')
    expect([...paths].sort()).toEqual(['color.text.tertiary', 'space.15', 'text.standard.14'])
  }, 30000)

  it('components.json/blocks.json 条目带 states（契约声明的状态列表，带中文名——任务 2 需求 2）', () => {
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const components = JSON.parse(readFileSync(join(outDir, 'components.json'), 'utf8')) as ComponentEntry[]
    const button = components.find((c) => c.name === 'Button')
    expect(button!.states).toEqual([
      { name: 'default', label: '默认' },
      { name: 'disabled', label: '禁用' },
    ])
  }, 30000)

  it('components.json/blocks.json 条目带 source（组件目录，任务 2 需求 2）', () => {
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const components = JSON.parse(readFileSync(join(outDir, 'components.json'), 'utf8')) as ComponentEntry[]
    const button = components.find((c) => c.name === 'Button')
    expect(button!.source).toBe('packages/ui/src/button')

    const blocksManifest = JSON.parse(readFileSync(join(outDir, 'blocks.json'), 'utf8')) as BlockEntry[]
    const couponList = blocksManifest.find((b) => b.name === 'CouponList')
    expect(couponList!.source).toBe('packages/blocks/src/coupon-list')
  }, 30000)

  it('components.json 条目带 callbacks（name/label/description，没有 payload 时 payloadSchema 为 null，任务 2 需求 2）', () => {
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const components = JSON.parse(readFileSync(join(outDir, 'components.json'), 'utf8')) as ComponentEntry[]
    const button = components.find((c) => c.name === 'Button')
    expect(button!.callbacks).toEqual([{ name: 'onPress', label: '点击回调', description: null, payloadSchema: null }])

    const sheet = components.find((c) => c.name === 'Sheet')
    expect(sheet!.callbacks).toEqual([
      { name: 'onLeadingPress', label: '左侧操作', description: '查看说明等左侧入口', payloadSchema: null },
      { name: 'onClose', label: '关闭回调', description: '点遮罩、关闭图标、Escape 或下拉达到距离/速度阈值时触发，由调用方把 visible 置为 false', payloadSchema: null },
    ])
  }, 30000)

  it('blocks.json 条目带 events（name/label/description，有 payload 时 payloadSchema 是该 payload 的 JSON Schema，任务 2 需求 2）', () => {
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const blocksManifest = JSON.parse(readFileSync(join(outDir, 'blocks.json'), 'utf8')) as BlockEntry[]

    const couponList = blocksManifest.find((b) => b.name === 'CouponList')
    const claim = couponList!.events.find((e) => e.name === 'claim')
    expect(claim).toMatchObject({ name: 'claim', label: '领取优惠券', description: '按钮为「立即领取」「立即膨胀」时发出；couponId 为该券的 id' }) // 接手 T8 拆出 use 后改名
    expect(claim!.payloadSchema).not.toBeNull()
    const claimSchema = claim!.payloadSchema as { properties?: Record<string, unknown>; required?: string[] }
    expect(claimSchema.properties).toHaveProperty('couponId')
    expect(claimSchema.required).toContain('couponId')

    const gallery = blocksManifest.find((b) => b.name === 'ProductGallery')
    const careGuidePress = gallery!.events.find((e) => e.name === 'careGuidePress')
    expect(careGuidePress).toEqual({ name: 'careGuidePress', label: '点击养护手册', description: null, payloadSchema: null })

    const priceEstimate = blocksManifest.find((b) => b.name === 'PriceEstimate')
    expect(priceEstimate!.events).toEqual([])
    expect(priceEstimate!.callbacks).toEqual([])
  }, 30000)

  it('manifest 输出的对象键顺序是确定的（同一份内容跑两次字节相同，任务 2 需求 5：清单输出保持确定性）', () => {
    const outDir1 = mkTmp('ddmc-manifest-')
    const outDir2 = mkTmp('ddmc-manifest-')
    runManifest(outDir1)
    runManifest(outDir2)
    for (const file of ['components.json', 'blocks.json', 'pages.json']) {
      expect(readFileSync(join(outDir1, file), 'utf8')).toBe(readFileSync(join(outDir2, file), 'utf8'))
    }
  }, 30000)

  it('pages.json 的每个页面带 tokens 并集：product-detail 的并集非空且包含一个间距类设计变量', () => {
    const outDir = mkTmp('ddmc-manifest-')
    runManifest(outDir)
    const pages = JSON.parse(readFileSync(join(outDir, 'pages.json'), 'utf8')) as PageEntry[]
    const pd = pages.find((p) => p.id === 'product-detail')
    expect(pd).toBeDefined()
    expect(pd!.tokens.length).toBeGreaterThan(0)
    // 页边距与卡片内边距统一为 space.9；product-detail 的楼层直接引用 vars.space['9']，
    // 因此并集应包含 space.9，不依赖数值工具类的 space/size 消歧规则。
    expect(pd!.tokens.map((t) => t.path)).toContain('space.9')
  }, 30000)
})

// 舍弃文档站「设计变量 · 组件值」页（2026-10-09，设计负责人同意）之前，组件页的「设计变量」一节必须列得出组件真正用到的组件值——
// 原来的静态扫描有三处漏看，这些组件值只能在组件值页上看到：
//   1. 组件目录里的 .css 文件（antd-mobile 包装层：Toast、Swiper、Sheet 都在 css 里用 var(--…)）；
//   2. 带数字段的 vars 访问（vars.qualityTraceability.cardBgGradient1：把驼峰还原成连字符只能得到 card-bg-gradient1，对不上 card-bg-gradient-1）；
//   3. 以设计变量路径字符串传给 Tag 的 tone/gradient（PromoBar、CheckoutPriceDetail、订单楼层）。
// 注释里出现的路径不算用到（Tag.tsx 的 JSDoc 举例写了 "promo-bar.discount-bg"，NavBar.tsx 的注释写了 `nav-bar.height`）。
describe('manifest：「用到的设计变量」补上 css 文件、带数字段的 vars 访问与路径字符串（舍弃组件值页）', () => {
  let outDir = ''
  beforeAll(() => {
    outDir = mkdtempSync(join(tmpdir(), 'ddmc-manifest-scan-'))
    runManifest(outDir)
  }, 30000)
  afterAll(() => {
    if (outDir) rmSync(outDir, { recursive: true, force: true })
  })

  function tokensOf(file: 'components.json' | 'blocks.json', name: string): string[] {
    const entries = JSON.parse(readFileSync(join(outDir, file), 'utf8')) as Array<{ name: string; tokens: Array<{ path: string }> }>
    const entry = entries.find((e) => e.name === name)
    expect(entry, `前提：${file} 里有 ${name}`).toBeDefined()
    return entry!.tokens.map((t) => t.path)
  }

  it('组件目录里的 css 文件：Toast（toast.css）、Swiper（swiper.css）、Sheet（sheet.css）列出 var(--…) 引用的设计变量', () => {
    expect(tokensOf('components.json', 'Toast')).toEqual(
      expect.arrayContaining(['toast.bg', 'toast.blur', 'toast.max-width', 'toast.min-width', 'toast.padding', 'toast.radius', 'toast.text', 'color.text.inverse']),
    )
    expect(tokensOf('components.json', 'Swiper')).toEqual(
      expect.arrayContaining([
        'swiper.indicator-active-dot-color',
        'swiper.indicator-dot-color',
        'swiper.indicator-dot-radius',
        'swiper.indicator-dot-size',
        'swiper.indicator-dot-spacing',
      ]),
    )
    expect(tokensOf('components.json', 'Sheet')).toEqual(expect.arrayContaining(['sheet.header-height', 'sheet.max-height', 'z.sheet', 'color.overlay.mask']))
  })

  it('带数字段的 vars 访问：QualityTraceability 列出 card-bg-gradient-1/-2，ProductCard 列出 shadow.level-1', () => {
    expect(tokensOf('blocks.json', 'QualityTraceability')).toEqual(
      expect.arrayContaining(['quality-traceability.card-bg-gradient-1', 'quality-traceability.card-bg-gradient-2']),
    )
    expect(tokensOf('components.json', 'ProductCard')).toContain('shadow.level-1')
  })

  it('以路径字符串传给 Tag 的设计变量：PromoBar 的 11 条促销栏组件值、CheckoutPriceDetail 的配送费标签描边', () => {
    expect(tokensOf('blocks.json', 'PromoBar')).toEqual(
      expect.arrayContaining([
        'promo-bar.discount-bg',
        'promo-bar.gold-chip-bg',
        'promo-bar.gold-chip-border',
        'promo-bar.gold-chip-text',
        'promo-bar.red-chip-bg',
        'promo-bar.red-chip-border',
        'promo-bar.surge-bg',
        'promo-bar.surge-border',
        'promo-bar.surge-text',
        'promo-bar.top-tag-bg',
        'promo-bar.top-tag-text',
      ]),
    )
    expect(tokensOf('blocks.json', 'CheckoutPriceDetail')).toContain('checkout-price-detail.tag-border')
  })

  it('注释里出现的路径不算用到：Tag 不列 promo-bar.discount-bg；NavBar 自己引用 nav-bar.height（标题栏高度统一后），所以要列它', () => {
    expect(tokensOf('components.json', 'Tag')).not.toContain('promo-bar.discount-bg')
    expect(tokensOf('components.json', 'NavBar')).toContain('nav-bar.height')
  })
})

describe('manifest：space/size 归属按类名前缀族区分（final-fix D2 需求 1）', () => {
  // 最小夹具，不依赖真实 tokens.json：9 有 space/size 两个别名（模拟真实清单里大多数数值阶梯的情况），
  // 18 只登记了 space 别名、42 只登记了 size 别名（模拟仅有 space 或 size 一个族的条目，如 size.icon.24 这类"只有
  // 一个族"的真实条目），专门用来验证两个方向的 fallback。
  function spacingToken(path: string, key: string): TokenEntry {
    return {
      path,
      cssVar: `--spacing-${key}`,
      tier: 'semantic',
      type: 'dimension',
      value: `${key}px`,
      label: key,
      provisional: false,
      figmaPath: '',
      themeKey: { namespace: 'spacing', key },
    }
  }
  const fixtureManifest: TokenManifest = {
    version: 1,
    generatedAt: '',
    tokens: [spacingToken('size.9', '9'), spacingToken('space.9', '9'), spacingToken('space.18', '18'), spacingToken('size.42', '42')],
  }
  const index = buildTokenIndex(fixtureManifest)

  it('p-9 归到 space.9（padding 是 space 族前缀；9 两个别名都有，不应该像旧逻辑那样固定选 size）', () => {
    expect(resolveThemeKeyClass('p-9', index)?.path).toBe('space.9')
  })

  it('w-9 归到 size.9（w 是 size 族前缀；9 两个别名都有，选 size）', () => {
    expect(resolveThemeKeyClass('w-9', index)?.path).toBe('size.9')
  })

  it('gap-18 归到 space.18（gap 是 space 族前缀；18 在夹具里只登记了 space 别名）', () => {
    expect(resolveThemeKeyClass('gap-18', index)?.path).toBe('space.18')
  })

  it('h-42 归到 size.42（h 是 size 族前缀；42 在夹具里只登记了 size 别名）', () => {
    expect(resolveThemeKeyClass('h-42', index)?.path).toBe('size.42')
  })

  it('p-42：偏好的 space.42 不存在（42 只登记了 size 别名）时落回 size.42，而不是返回"找不到"', () => {
    expect(resolveThemeKeyClass('p-42', index)?.path).toBe('size.42')
  })

  it('w-18：偏好的 size.18 不存在（18 只登记了 space 别名）时落回 space.18（fallback 是双向的）', () => {
    expect(resolveThemeKeyClass('w-18', index)?.path).toBe('space.18')
  })

  it('不是数值阶梯类前缀（颜色类等）返回 undefined，不会被误判成某个 spacing key', () => {
    expect(resolveThemeKeyClass('text-primary', index)).toBeUndefined()
    expect(resolveThemeKeyClass('bg-brand-subtle', index)).toBeUndefined()
  })

  it('前缀匹配但 key 在夹具里不存在时返回 undefined', () => {
    expect(resolveThemeKeyClass('p-999', index)).toBeUndefined()
  })
})

describe('manifest：缺少 tokens.json（任务 9 fix round 1 #3）', () => {
  it('中文错误建议先运行 pnpm tokens:build，退出码 1，不输出原始异常堆栈', () => {
    const outDir = mkTmp('ddmc-manifest-')
    const missingTokensPath = join(mkTmp('ddmc-no-tokens-'), 'tokens.json')
    const result = run(['--out', outDir, '--tokens', missingTokensPath])
    expect(result.status).toBe(1)
    const combined = result.stdout + result.stderr
    expect(combined).toContain('pnpm tokens:build')
    expect(combined).not.toContain('at Object')
  }, 30000)
})
