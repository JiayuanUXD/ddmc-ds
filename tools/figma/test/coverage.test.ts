import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Decision } from '@ddmc-ds/governance'
import { afterEach, describe, expect, it } from 'vitest'
import {
  acceptedExceptionKeysFrom, buildCoverageReport, findLatestCensusDir, loadAcceptedExceptionKeys, loadFigmaComposite,
  loadTokenManifest, runCoverage, type CoverageReport, type TokenEntry, type TokenManifest,
} from '../src/coverage.js'
import { colorKey } from '../src/color.js'
import { shadowKey } from '../src/extract/effects.js'
import { gradientKey } from '../src/extract/paint.js'
import { renderCoverageMarkdown } from '../src/report-coverage.js'
import { parseSnapRules } from '../src/rules.js'
import { ratio } from '../src/snap.js'
import type { ColorValue, GradientValue, ScaleGroup, ShadowValue, SourceRef, TypographyValue, ValueStat } from '../src/types.js'

// final-fix E4 同款：每个 mkdtempSync 都配一个清理，测试结束后不留临时目录
const createdRoots: string[] = []
function mkTmp(): string {
  const dir = mkdtempSync(join(tmpdir(), 'coverage-'))
  createdRoots.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of createdRoots.splice(0)) rmSync(dir, { recursive: true, force: true })
})

const rules = parseSnapRules(JSON.parse(readFileSync(new URL('../snap-rules.json', import.meta.url), 'utf8')))

// ─── 夹具：设计变量清单 ────────────────────────────────────────────
const token = (over: Partial<TokenEntry> & Pick<TokenEntry, 'path' | 'type' | 'value' | 'label'>): TokenEntry => ({
  cssVar: `--${over.path.replace(/\./g, '-')}`,
  tier: 'semantic',
  provisional: true,
  figmaPath: over.path.replace(/\./g, '/'),
  ...over,
})

const manifest: TokenManifest = {
  version: 1,
  generatedAt: '2026-09-26T00:00:00.000Z',
  tokens: [
    token({ path: 'color.text-primary', type: 'color', value: '#1A1A1A', label: '文字·主要' }),
    token({ path: 'color.mask', type: 'color', value: 'rgba(0,0,0,0.5)', label: '颜色·遮罩' }),
    // 排除项：原始值（tier primitive）——即便取值精确相同也不能命中
    token({ path: 'raw.color-red', type: 'color', value: '#FF0000', label: '原始·红', tier: 'primitive' }),
    // 排除项：已弃用
    token({ path: 'color.old-red', type: 'color', value: '#FF0000', label: '颜色·旧红', deprecated: { replacedBy: 'color.text-primary', since: '2.0' } }),
    // 排除项：app 层级
    token({ path: 'docs.bg', type: 'color', value: '#FF0000', label: '文档站·背景', tier: 'app' }),

    token({
      path: 'text.body-14',
      type: 'typography',
      value: { fontFamily: 'PingFang SC, -apple-system, sans-serif', fontSize: '14px', lineHeight: '20px', fontWeight: 400 },
      label: '文字·正文·14',
    }),

    token({ path: 'space.9', type: 'dimension', value: '9px', label: '间距·9' }),
    // 排除项：组件专有的一次性 dimension 值，路径前缀不是 space，不该被当成间距候选
    token({ path: 'card.min-height', type: 'dimension', value: '15px', label: '卡片·最小高度', tier: 'component' }),

    token({ path: 'radius.8', type: 'dimension', value: '8px', label: '圆角·8' }),

    // fix round 1（ruling P2-R4）：描边宽度（size.strokeWeight）按 size.* 的 dimension 变量比对
    token({ path: 'size.0-5', type: 'dimension', value: '0.5px', label: '尺寸·0.5' }),
    token({ path: 'size.1', type: 'dimension', value: '1px', label: '尺寸·1' }),

    token({
      path: 'shadow.level-1',
      type: 'shadow',
      value: { offsetX: '0px', offsetY: '2px', blur: '8px', spread: '0px', color: 'rgba(0,0,0,0.08)' },
      label: '阴影·1级',
    }),

    token({ path: 'opacity.mask', type: 'number', value: 0.5, label: '透明度·遮罩' }),
    // 排除项：z 层级同为 number 类型，取值恰好等于下面「未覆盖」用例，不该被当成透明度候选
    token({ path: 'z.sticky', type: 'number', value: 0.9, label: '层级·吸顶' }),

    token({ path: 'blur.glass', type: 'dimension', value: '10px', label: '模糊·毛玻璃' }),

    token({
      path: 'gradient.brand',
      type: 'gradient',
      value: [
        { color: '#24D64E', position: 0 },
        { color: '#2DBA59', position: 1 },
      ],
      label: '渐变·品牌',
    }),
  ],
}

// 渐变角度只在 dist/figma/composite.json 里，tokens.json 本身不带（见任务简报）
const figmaComposite = { gradient: { brand: { $extensions: { 'com.ddmc': { angle: -70 } } } } }

// ─── 夹具：普查取值 ────────────────────────────────────────────────
const src = (over: Partial<SourceRef> = {}): SourceRef => ({
  fileKey: 'proxy:dc', pageName: '设计上下文', frameId: '1:1', frameName: '示例屏', nodeId: '1:1', nodeName: '示例节点', ...over,
})

function stat(group: ScaleGroup, key: string, value: ValueStat['value'], count: number): ValueStat {
  return { group, key, value, count, inInstance: 0, boundVariable: 0, boundStyle: 0, props: {}, samples: [src()] }
}

const C = (hex: string, alpha: number): ColorValue => ({ hex, alpha })
const T = (fontSize: number, lineHeight: number | 'auto', fontWeight: number): TypographyValue => ({
  fontFamily: 'unknown', fontWeight, fontSize, lineHeight, letterSpacing: 0,
})
const SH = (y: number, blur: number, color: ColorValue): ShadowValue => ({ type: 'DROP_SHADOW', x: 0, y, blur, spread: 0, color })
const G = (stops: { position: number; color: ColorValue }[], angle: number): GradientValue => ({ type: 'GRADIENT_LINEAR', stops, angle })

interface Case {
  name: string
  entry: ValueStat
  status: 'exact' | 'snapped' | 'exception' | 'uncovered'
  token?: string
  distance?: number
  /** 归入 coverage.md/interface C 的哪个类别（fix round 1 起，渐变、描边宽度都各自成类，不再并入别的类别） */
  category: 'color' | 'gradient' | 'typography' | 'spacing' | 'radius' | 'stroke' | 'shadow' | 'opacity' | 'blur'
}

const cases: Case[] = [
  { name: '颜色-精确', entry: stat('color', colorKey(C('#1A1A1A', 1)), C('#1A1A1A', 1), 5), status: 'exact', token: 'color.text-primary', category: 'color' },
  { name: '颜色-归并', entry: stat('color', colorKey(C('#1B1B1B', 1)), C('#1B1B1B', 1), 3), status: 'snapped', token: 'color.text-primary', category: 'color' },
  { name: '颜色-例外（透明度对不上，登记例外）', entry: stat('color', colorKey(C('#1A1A1A', 0.3)), C('#1A1A1A', 0.3), 1), status: 'exception', category: 'color' },
  { name: '颜色-未覆盖', entry: stat('color', colorKey(C('#FF00FF', 1)), C('#FF00FF', 1), 2), status: 'uncovered', category: 'color' },
  {
    name: '颜色-原始值/已弃用/app 变量不参与比对',
    entry: stat('color', colorKey(C('#FF0000', 1)), C('#FF0000', 1), 1),
    status: 'uncovered',
    category: 'color',
  },

  { name: '文字-精确（字族不参与比对）', entry: stat('typography', 'k1', T(14, 20, 400), 10), status: 'exact', token: 'text.body-14', category: 'typography' },
  { name: '文字-归并（行高差 1px）', entry: stat('typography', 'k2', T(14, 21, 400), 4), status: 'snapped', token: 'text.body-14', distance: 1, category: 'typography' },
  { name: '文字-未覆盖（字重不同，不自动归并）', entry: stat('typography', 'k3', T(14, 20, 500), 2), status: 'uncovered', category: 'typography' },
  { name: '文字-例外（行高 auto，清单里都是具体像素值）', entry: stat('typography', 'k4', T(14, 'auto', 400), 1), status: 'exception', category: 'typography' },
  {
    // fix round 1：字间距不参与比对——只要字号、行高、字重三者一致，字间距不同也算精确命中
    name: '文字-精确（只字间距不同，仍算精确命中——字间距不参与比对）',
    entry: stat('typography', 'k5', { ...T(14, 20, 400), letterSpacing: 0.5 }, 1),
    status: 'exact',
    token: 'text.body-14',
    category: 'typography',
  },

  { name: '间距-精确', entry: stat('spacing', '9', 9, 20), status: 'exact', token: 'space.9', category: 'spacing' },
  { name: '间距-归并（差 0.5px）', entry: stat('spacing', '9.5', 9.5, 3), status: 'snapped', token: 'space.9', distance: 0.5, category: 'spacing' },
  { name: '间距-未覆盖（差太远）', entry: stat('spacing', '50', 50, 2), status: 'uncovered', category: 'spacing' },
  {
    name: '间距-不与组件专有 dimension 比对（card.min-height=15px 不是 space.* 变量）',
    entry: stat('spacing', '15', 15, 1),
    status: 'uncovered',
    category: 'spacing',
  },
  { name: '间距-例外', entry: stat('spacing', '-3', -3, 1), status: 'exception', category: 'spacing' },

  { name: '圆角-精确', entry: stat('radius', '8', 8, 15), status: 'exact', token: 'radius.8', category: 'radius' },
  { name: '圆角-归并', entry: stat('radius', '8.5', 8.5, 2), status: 'snapped', token: 'radius.8', distance: 0.5, category: 'radius' },
  { name: '圆角-未覆盖', entry: stat('radius', '40', 40, 1), status: 'uncovered', category: 'radius' },

  {
    name: '阴影-精确',
    entry: stat('shadow', shadowKey(SH(2, 8, C('#000000', 0.08))), SH(2, 8, C('#000000', 0.08)), 6),
    status: 'exact',
    token: 'shadow.level-1',
    category: 'shadow',
  },
  {
    name: '阴影-未覆盖（阴影按规范化字符串精确比对，不做像素容差）',
    entry: stat('shadow', shadowKey(SH(3, 8, C('#000000', 0.08))), SH(3, 8, C('#000000', 0.08)), 1),
    status: 'uncovered',
    category: 'shadow',
  },

  {
    name: '渐变-精确（自成一类，不再并入颜色；角度换算自 dist/figma/composite.json）',
    entry: stat(
      'gradient',
      gradientKey(G([{ position: 0, color: C('#24D64E', 1) }, { position: 1, color: C('#2DBA59', 1) }], 290)),
      G([{ position: 0, color: C('#24D64E', 1) }, { position: 1, color: C('#2DBA59', 1) }], 290),
      4,
    ),
    status: 'exact',
    token: 'gradient.brand',
    category: 'gradient',
  },
  {
    name: '渐变-未覆盖',
    entry: stat(
      'gradient',
      gradientKey(G([{ position: 0, color: C('#000000', 0.5) }, { position: 1, color: C('#000000', 0) }], 90)),
      G([{ position: 0, color: C('#000000', 0.5) }, { position: 1, color: C('#000000', 0) }], 90),
      2,
    ),
    status: 'uncovered',
    category: 'gradient',
  },

  // fix round 1（ruling P2-R4）：描边宽度不再排除在覆盖率之外，作为独立的 stroke 类别，
  // 与 size.* 的 dimension 变量按普通的尺寸取舍规则（≤ 1px 归并）比对。
  { name: '描边宽度-精确', entry: stat('size.strokeWeight', '0.5', 0.5, 19), status: 'exact', token: 'size.0-5', category: 'stroke' },
  { name: '描边宽度-归并（差 0.1px，比 size.1 更接近 size.0-5）', entry: stat('size.strokeWeight', '0.6', 0.6, 1), status: 'snapped', token: 'size.0-5', distance: 0.1, category: 'stroke' },
  { name: '描边宽度-未覆盖（差太远）', entry: stat('size.strokeWeight', '50', 50, 1), status: 'uncovered', category: 'stroke' },

  { name: '透明度-精确', entry: stat('opacity', '0.5', 0.5, 8), status: 'exact', token: 'opacity.mask', category: 'opacity' },
  { name: '透明度-归并（±0.01 容差）', entry: stat('opacity', '0.51', 0.51, 2), status: 'snapped', token: 'opacity.mask', distance: 0.01, category: 'opacity' },
  {
    name: '透明度-未覆盖（不与同为 number 类型的 z 变量比对，即便取值相同）',
    entry: stat('opacity', '0.9', 0.9, 1),
    status: 'uncovered',
    category: 'opacity',
  },

  { name: '模糊-精确', entry: stat('blur', '10', 10, 3), status: 'exact', token: 'blur.glass', category: 'blur' },
  { name: '模糊-未覆盖（模糊按 snap-rules.json 是 exact 模式，不做像素容差）', entry: stat('blur', '10.5', 10.5, 1), status: 'uncovered', category: 'blur' },
]

const allValues: ValueStat[] = cases.map((c) => c.entry)

const exceptionKeys = new Set(
  cases.filter((c) => c.status === 'exception').map((c) => `${c.entry.group}|${c.entry.key}`),
)

function buildReport(): CoverageReport {
  return buildCoverageReport({
    census: '2026-09-26-proxy',
    values: allValues,
    manifest,
    figmaComposite,
    exceptionKeys,
    rules,
    generatedAt: '2026-09-26T08:00:00.000Z',
  })
}

describe('buildCoverageReport：逐类判定', () => {
  const report = buildReport()
  const byGroupKey = new Map(report.values.map((v) => [`${v.group}|${v.key}`, v]))

  it.each(cases)('$name', (c) => {
    const found = byGroupKey.get(`${c.entry.group}|${c.entry.key}`)
    expect(found).toBeDefined()
    expect(found?.status).toBe(c.status)
    expect(found?.count).toBe(c.entry.count)
    if (c.token) expect(found?.token).toBe(c.token)
    else expect(found?.token).toBeUndefined()
    if (c.distance !== undefined) expect(found?.distance).toBeCloseTo(c.distance, 6)
  })

  // fix round 1（ruling P2-R4）：size.strokeWeight 改为计入覆盖率（见上面「描边宽度」用例），
  // 但 size.width/size.height（节点宽高）与 smoothing（圆角平滑度）仍然不计入——size.* 家族里
  // 只有描边宽度被判定为「真正的设计变量取值」，宽高依然是布局结果。
  it('size.width/size.height/smoothing 仍然不计入覆盖率', () => {
    const excludedGroups = ['size.width', 'size.height', 'smoothing'] as const
    const withExcluded = [
      ...allValues,
      stat('size.width', '343', 343, 77),
      stat('size.height', '200', 200, 66),
      stat('smoothing', '0.6', 0.6, 55),
    ]
    const withExcludedReport = buildCoverageReport({
      census: 'x', values: withExcluded, manifest, figmaComposite, exceptionKeys, rules,
    })
    for (const g of excludedGroups) expect(withExcludedReport.values.some((v) => v.group === g)).toBe(false)
    expect(withExcludedReport.total.occurrences).toBe(report.total.occurrences)
  })

  it('每条取值都带出处（samples），字段与共享接口 C 一致', () => {
    const one = report.values[0]!
    expect(one.samples).toEqual([{ source: '设计上下文', ref: '示例屏 / 示例节点（1:1）' }])
  })

  it('按类别与总数计算比率（fix round 1 起渐变、描边宽度各自成类）', () => {
    for (const category of ['color', 'gradient', 'typography', 'spacing', 'radius', 'stroke', 'shadow', 'opacity', 'blur'] as const) {
      const inCat = cases.filter((c) => c.category === category)
      const occurrences = inCat.reduce((sum, c) => sum + c.entry.count, 0)
      const covered = inCat.filter((c) => c.status !== 'uncovered').reduce((sum, c) => sum + c.entry.count, 0)
      expect(report.byCategory[category]).toEqual({ occurrences, covered, ratio: ratio(covered, occurrences) })
    }
    const totalOcc = cases.reduce((sum, c) => sum + c.entry.count, 0)
    const totalCovered = cases.filter((c) => c.status !== 'uncovered').reduce((sum, c) => sum + c.entry.count, 0)
    expect(report.total).toEqual({ occurrences: totalOcc, covered: totalCovered, ratio: ratio(totalCovered, totalOcc) })
  })

  it('没有任何取值时比率为 1（沿用 snap.ts 的约定，避免 0/0）', () => {
    const empty = buildCoverageReport({ census: 'x', values: [], manifest, figmaComposite, exceptionKeys: new Set(), rules })
    expect(empty.total).toEqual({ occurrences: 0, covered: 0, ratio: 1 })
    expect(empty.byCategory.blur).toEqual({ occurrences: 0, covered: 0, ratio: 1 })
  })

  it('generatedAt/census 透传', () => {
    expect(report.generatedAt).toBe('2026-09-26T08:00:00.000Z')
    expect(report.census).toBe('2026-09-26-proxy')
  })
})

describe('颜色取值解析：#RRGGBB 与 rgb()/rgba()', () => {
  it('rgba 写法（含不规则空格）解析出与 #RRGGBB 等价的取值，用于比对 mask 变量', () => {
    const report = buildCoverageReport({
      census: 'x',
      values: [stat('color', colorKey(C('#000000', 0.5)), C('#000000', 0.5), 1)],
      manifest,
      figmaComposite,
      exceptionKeys: new Set(),
      rules,
    })
    expect(report.values[0]).toMatchObject({ status: 'exact', token: 'color.mask' })
  })
})

describe('loadTokenManifest / loadFigmaComposite', () => {
  it('找不到清单文件时报中文错误', () => {
    expect(() => loadTokenManifest('/not/exist/tokens.json')).toThrow('找不到设计变量清单')
    expect(() => loadFigmaComposite('/not/exist/composite.json')).toThrow('找不到')
  })

  it('能读回写入磁盘的清单', () => {
    const dir = mkTmp()
    const file = join(dir, 'tokens.json')
    writeFileSync(file, JSON.stringify(manifest))
    expect(loadTokenManifest(file).tokens).toHaveLength(manifest.tokens.length)
  })
})

describe('acceptedExceptionKeysFrom / loadAcceptedExceptionKeys', () => {
  const decision = (over: Partial<Decision>): Decision => ({
    id: 'exception.x', phase: 2, kind: 'exception', title: 't', summary: 's', ref: 'r',
    status: 'accepted', note: '', decidedAt: '2026-09-26', ...over,
  })

  it('只取 kind=exception 且 status=accepted 的决定，按 values 里的 group+key 收集', () => {
    const keys = acceptedExceptionKeysFrom([
      decision({ id: 'exception.a', values: [{ group: 'opacity', key: '0.6' }] }),
      decision({ id: 'exception.b', status: 'rejected', note: '不批准', values: [{ group: 'color', key: '#123456' }] }),
      decision({ id: 'exception.c', kind: 'scale', values: [{ group: 'color', key: '#654321' }] } as unknown as Partial<Decision>),
      decision({ id: 'exception.d' }), // 没有 values
    ])
    expect(keys).toEqual(new Set(['opacity|0.6']))
  })

  it('从 governance/decisions/phase-*.json 读取并合并所有阶段', () => {
    const root = mkTmp()
    mkdirSync(join(root, 'governance', 'decisions'), { recursive: true })
    writeFileSync(
      join(root, 'governance', 'decisions', 'phase-1.json'),
      JSON.stringify({ version: 1, decisions: [decision({ id: 'exception.p1', values: [{ group: 'color', key: '#111111' }] })] }),
    )
    writeFileSync(
      join(root, 'governance', 'decisions', 'phase-2.json'),
      JSON.stringify({ version: 1, decisions: [decision({ id: 'exception.p2', values: [{ group: 'spacing', key: '-3' }] })] }),
    )
    expect(loadAcceptedExceptionKeys(root)).toEqual(new Set(['color|#111111', 'spacing|-3']))
  })

  it('目录不存在时返回空集合', () => {
    expect(loadAcceptedExceptionKeys(mkTmp())).toEqual(new Set())
  })
})

describe('findLatestCensusDir', () => {
  it('不同日期：按目录名里解析出的 YYYY-MM-DD 日期取最新，不是整串按字典序比较', () => {
    const root = mkTmp()
    for (const name of ['2026-09-24', '2026-09-26-proxy', '2026-09-25-proxy']) mkdirSync(join(root, name))
    writeFileSync(join(root, '.gitkeep'), '')
    expect(findLatestCensusDir(root)).toBe('2026-09-26-proxy')
  })

  // fix round 1（Important）：整串字典序会让同一天的 '2026-09-26-proxy' 排在 '2026-09-26' 前面
  // （'-proxy' 的 '-' 比空字符「大」），Figma 令牌到位后同一天可能先有代理普查、后补跑 REST 普查，
  // 这种情况下必须优先选更可信的 REST 普查（无后缀）。
  it('同一天既有 REST 普查（无后缀）又有代理普查：优先选 REST', () => {
    const root = mkTmp()
    for (const name of ['2026-09-26-proxy', '2026-09-26']) mkdirSync(join(root, name))
    expect(findLatestCensusDir(root)).toBe('2026-09-26')
  })

  it('同一天有多个代理普查目录（比如手动重跑过一次留下的 -2）：日期相同时按目录名比较，取字典序更大的', () => {
    const root = mkTmp()
    for (const name of ['2026-09-26-proxy', '2026-09-26-proxy-2']) mkdirSync(join(root, name))
    expect(findLatestCensusDir(root)).toBe('2026-09-26-proxy-2')
  })

  it('日期不同时，晚的日期优先——不会因为「同日期 REST 优先」的规则就无视日期先后', () => {
    const root = mkTmp()
    for (const name of ['2026-09-26', '2026-09-27-proxy']) mkdirSync(join(root, name))
    expect(findLatestCensusDir(root)).toBe('2026-09-27-proxy')
  })

  it('没有普查目录时报中文错误', () => {
    const root = mkTmp()
    writeFileSync(join(root, '.gitkeep'), '')
    expect(() => findLatestCensusDir(root)).toThrow('没有普查目录')
  })

  it('普查根目录本身不存在时报中文错误', () => {
    expect(() => findLatestCensusDir(join(mkTmp(), 'nope'))).toThrow('不存在')
  })
})

describe('renderCoverageMarkdown', () => {
  it('中文报告，开头写来源与范围局限，含分类表与未覆盖清单', () => {
    const report = buildReport()
    const md = renderCoverageMarkdown(report, {
      sources: [
        { label: '设计上下文', fileKey: 'proxy:dc', fileName: '设计上下文', role: 'proxy', version: '2026-09-23', pages: ['设计上下文'], versions: ['2026-09-23'] },
        { label: '旧仓库源码', fileKey: 'proxy:ddds', fileName: '旧仓库源码', role: 'proxy', version: 'abc1234', pages: ['src/components'], versions: ['abc1234'] },
      ],
      dcFileCount: 24,
    })
    expect(md).toContain('# ')
    expect(md).toContain('24 份')
    expect(md).toContain('商品详情')
    expect(md).toContain('54 屏')
    expect(md).toContain('颜色')
    expect(md).toContain('未覆盖')
    expect(md).not.toContain('undefined')
    // fix round 1（ruling P2-R4）：渐变、描边宽度各自单列一个类别
    expect(md).toContain('渐变')
    expect(md).toContain('描边宽度')
    // fix round 1：字间距的处理要在规则说明里写清楚
    expect(md).toContain('字间距目前不参与比对，等设计变量补上字间距后重新确认')
  })
})

describe('runCoverage：写 coverage.json 与 coverage.md 到普查目录', () => {
  it('端到端：读 values.json + tokens.json + composite.json，写出两份报告文件', () => {
    const root = mkTmp()
    const censusDir = join(root, 'governance', 'census', '2026-09-26-proxy')
    mkdirSync(censusDir, { recursive: true })
    writeFileSync(join(censusDir, 'values.json'), JSON.stringify(allValues))
    writeFileSync(
      join(censusDir, 'sources.json'),
      JSON.stringify({ sources: [{ label: '设计上下文', fileKey: 'proxy:dc', fileName: '设计上下文', role: 'proxy', version: '1', pages: ['设计上下文'], versions: ['1'] }] }),
    )
    const tokensDir = join(root, 'packages', 'tokens', 'dist')
    mkdirSync(join(tokensDir, 'figma'), { recursive: true })
    writeFileSync(join(tokensDir, 'tokens.json'), JSON.stringify(manifest))
    writeFileSync(join(tokensDir, 'figma', 'composite.json'), JSON.stringify(figmaComposite))

    const outcome = runCoverage({ root, censusDir, censusName: '2026-09-26-proxy', rules, log: () => {} })

    expect(existsSync(join(censusDir, 'coverage.json'))).toBe(true)
    expect(existsSync(join(censusDir, 'coverage.md'))).toBe(true)
    const written = JSON.parse(readFileSync(join(censusDir, 'coverage.json'), 'utf8')) as CoverageReport
    expect(written.census).toBe('2026-09-26-proxy')
    expect(written.total.occurrences).toBe(outcome.report.total.occurrences)
    const md = readFileSync(join(censusDir, 'coverage.md'), 'utf8')
    expect(md).toContain('颜色')
  })

  it('接受 governance/decisions 里已登记的例外，覆盖率把它算作已覆盖', () => {
    const root = mkTmp()
    const censusDir = join(root, 'governance', 'census', '2026-09-26-proxy')
    mkdirSync(censusDir, { recursive: true })
    const exceptionValue = stat('opacity', '0.77', 0.77, 3)
    writeFileSync(join(censusDir, 'values.json'), JSON.stringify([exceptionValue]))
    writeFileSync(join(censusDir, 'sources.json'), JSON.stringify({ sources: [] }))
    const tokensDir = join(root, 'packages', 'tokens', 'dist')
    mkdirSync(join(tokensDir, 'figma'), { recursive: true })
    writeFileSync(join(tokensDir, 'tokens.json'), JSON.stringify(manifest))
    writeFileSync(join(tokensDir, 'figma', 'composite.json'), JSON.stringify(figmaComposite))
    mkdirSync(join(root, 'governance', 'decisions'), { recursive: true })
    writeFileSync(
      join(root, 'governance', 'decisions', 'phase-2.json'),
      JSON.stringify({
        version: 1,
        decisions: [{
          id: 'exception.opacity-077', phase: 2, kind: 'exception', title: 't', summary: 's', ref: 'r',
          status: 'accepted', note: '', decidedAt: '2026-09-26', values: [{ group: 'opacity', key: '0.77' }],
        }],
      }),
    )

    const { report } = runCoverage({ root, censusDir, censusName: '2026-09-26-proxy', rules, log: () => {} })
    expect(report.values[0]).toMatchObject({ status: 'exception', count: 3 })
    expect(report.byCategory.opacity).toEqual({ occurrences: 3, covered: 3, ratio: 1 })
  })
})
