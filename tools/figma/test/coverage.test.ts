import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Decision } from '@ddmc-ds/governance'
import { afterEach, describe, expect, it } from 'vitest'
import {
  acceptedExceptionKeysFrom, buildCoverageReport, findLatestCensusDir, invalidComponentMapTargets, loadAcceptedExceptionKeys,
  loadComponentMap, loadFigmaComposite, loadTokenManifest, runCoverage, type CoverageReport, type TokenEntry, type TokenManifest,
} from '../src/coverage.js'
import { colorKey } from '../src/color.js'
import { shadowKey } from '../src/extract/effects.js'
import { gradientKey } from '../src/extract/paint.js'
import { REPO_ROOT } from '../src/paths.js'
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
    // fix round 2（C2，I4 案例复刻：#1A1A1A 47 次文字用途却被记到 color.icon.primary 头上）：
    // 两个同值但角色前缀不同的语义变量——census 角色是 text 时应该优先命中 color.text.*，
    // 不是恰好排在前面、角色对不上的 color.icon.*（路径必须是真正的 `color.text.`/`color.icon.`
    // 点分前缀，与上面 color.text-primary 这种简化测试路径刻意区分）
    token({ path: 'color.text.primary2', type: 'color', value: '#2A2A2A', label: '文字·主要2' }),
    token({ path: 'color.icon.primary2', type: 'color', value: '#2A2A2A', label: '图标·主要2' }),
    // fix round 2（C2）：组件专属颜色变量——只有取值来源映射到 title-tag 组件时才能credit它
    token({ path: 'title-tag.color-frenzy', type: 'color', value: '#FF4D4F', label: '标题前标签·疯抢红', tier: 'component' }),
    // 阶段 3 任务 4 需求 1：组件层的"伪渐变"（两个色标同色，本质是纯色）退回按颜色比对时应该命中的目标
    token({ path: 'title-tag.overlay', type: 'color', value: 'rgba(0,0,0,0.6)', label: '标题前标签·遮罩层', tier: 'component' }),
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
    // fix round 2（C1）：同样字号/行高/字重、但字族不同的第二个文字变量——用来验证字族现在真的参与
    // 比对（只看栈里第一个字族），不再是「随便撞上数字组合就算命中」
    token({
      path: 'text.price-14',
      type: 'typography',
      value: { fontFamily: "DdmcSans, 'PingFang SC', sans-serif", fontSize: '14px', lineHeight: '20px', fontWeight: 400 },
      label: '文字·价格·14',
    }),

    token({ path: 'space.9', type: 'dimension', value: '9px', label: '间距·9' }),
    // 排除项：组件专有的一次性 dimension 值，路径前缀不是 space，不该被当成间距候选（除非来源经
    // componentMap 归属到这个组件——阶段 3 任务 4 需求 1，见下面「组件层归属」describe 块）
    token({ path: 'card.min-height', type: 'dimension', value: '15px', label: '卡片·最小高度', tier: 'component' }),
    // 阶段 3 任务 4 需求 1：选项卡的一次性间距值（真实仓库里的 tab.padding-x-two-col=60px 同款场景）
    token({ path: 'tab.padding-x', type: 'dimension', value: '60px', label: '选项卡·内边距', tier: 'component' }),

    token({ path: 'radius.8', type: 'dimension', value: '8px', label: '圆角·8' }),
    // 阶段 3 任务 4 需求 1：组件专有的一次性圆角值，复用 title-tag 作为归属目标
    token({ path: 'title-tag.corner', type: 'dimension', value: '22px', label: '标题前标签·圆角', tier: 'component' }),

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
    // 阶段 3 任务 4 需求 1：组件层的一次性透明度值（真实仓库里 review-area.star-empty-opacity=0.3 同款场景）
    token({ path: 'review-area.mask-opacity', type: 'number', value: 0.3, label: '评价区·遮罩透明度', tier: 'component' }),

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

  // fix round 2（C1）：census 字族为 'unknown' 时按通配符处理，不要求与任何变量的字族相同——
  // T() 夹具默认就是 'unknown'，所以这些既有用例的判定结果不变，但不再是「字族不参与比对」，
  // 是「双方都已知才比对，unknown 是通配符」
  { name: '文字-精确（字族 unknown，按通配符处理）', entry: stat('typography', 'k1', T(14, 20, 400), 10), status: 'exact', token: 'text.body-14', category: 'typography' },
  { name: '文字-归并（行高差 1px）', entry: stat('typography', 'k2', T(14, 21, 400), 4), status: 'snapped', token: 'text.body-14', distance: 1, category: 'typography' },
  { name: '文字-未覆盖（字重不同，不自动归并）', entry: stat('typography', 'k3', T(14, 20, 500), 2), status: 'uncovered', category: 'typography' },
  { name: '文字-例外（行高 auto，清单里都是具体像素值）', entry: stat('typography', 'k4', T(14, 'auto', 400), 1), status: 'exception', category: 'typography' },
  {
    // fix round 2（C1）：字距在 ±0.01 容差内仍算精确命中（变量没有 letterSpacing 时按 0 算）
    name: '文字-精确（字距差在 ±0.01 容差内）',
    entry: stat('typography', 'k5', { ...T(14, 20, 400), letterSpacing: 0.005 }, 1),
    status: 'exact',
    token: 'text.body-14',
    category: 'typography',
  },
  {
    // fix round 2（C1）：字距差超过 ±0.01 容差——不再像 fix round 1 之前那样「字距不参与比对」，
    // 超过容差就不命中这个变量（本例没有其它候选，判定未覆盖）
    name: '文字-未覆盖（字距差超过 ±0.01 容差）',
    entry: stat('typography', 'k5b', { ...T(14, 20, 400), letterSpacing: 0.5 }, 1),
    status: 'uncovered',
    category: 'typography',
  },
  {
    // fix round 2（C1，I3 案例复刻：Source Han Serif CN|700|12|14 撞上 text.price.12(DdmcSans) 却判定精确）：
    // 字号/行高/字重都与 text.price-14、text.body-14 相同，但 census 字族是已知的第三个字族，
    // 与两个候选变量栈里的第一个字族（PingFang SC / DdmcSans）都不相同——不应该命中任何一个
    name: '文字-未覆盖（字族已知但与候选变量的字族都不同，不能瞎撞上数字组合相同的变量）',
    entry: stat('typography', 'k6', { fontFamily: 'Source Han Serif CN', fontWeight: 400, fontSize: 14, lineHeight: 20, letterSpacing: 0 }, 3),
    status: 'uncovered',
    category: 'typography',
  },
  {
    // fix round 2（C1）：只比较变量字族栈里的第一个字族——text.price-14 的字族栈是
    // "DdmcSans, 'PingFang SC', sans-serif"，只取第一个 "DdmcSans" 比较
    name: '文字-精确（字族只比较变量字族栈的第一个）',
    entry: stat('typography', 'k7', { fontFamily: 'DdmcSans', fontWeight: 400, fontSize: 14, lineHeight: 20, letterSpacing: 0 }, 2),
    status: 'exact',
    token: 'text.price-14',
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

  // fix round 1（ruling P2-R4）：描边宽度不再排除在覆盖率之外，作为独立的 stroke 类别，与 size.*
  // 的 dimension 变量比对；fix round 2（C1）：比对规则改用 snap-rules.json 的 rules.strokeWeight
  // （exact 模式），不再借用 rules.size 的 ≤1px 归并——描边宽度差 0 才算命中，不做像素容差。
  { name: '描边宽度-精确', entry: stat('size.strokeWeight', '0.5', 0.5, 19), status: 'exact', token: 'size.0-5', category: 'stroke' },
  {
    name: '描边宽度-未覆盖（差 0.1px：strokeWeight 是 exact 模式，不再借用 size 的 ≤1px 归并）',
    entry: stat('size.strokeWeight', '0.6', 0.6, 1),
    status: 'uncovered',
    category: 'stroke',
  },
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

// fix round 2（C2，I4）：角色优先的归属 + tokens[] 列全部同值候选 + 组件层变量按 componentMap 限定来源
describe('归属（credit）：角色优先、tokens[] 列全部候选、组件层变量按来源限定', () => {
  const buildWithProps = (props: Record<string, number>, samples: SourceRef[] = [src()]): ValueStat => ({
    group: 'color', key: colorKey(C('#2A2A2A', 1)), value: C('#2A2A2A', 1), count: 1,
    inInstance: 0, boundVariable: 0, boundStyle: 0, props, samples,
  })

  it('I4 案例复刻：census 角色是 text 时，优先命中 color.text.* 而不是同值但角色对不上的 color.icon.*', () => {
    const report = buildCoverageReport({
      census: 'x', values: [buildWithProps({ text: 47 })], manifest, figmaComposite, exceptionKeys: new Set(), rules,
    })
    expect(report.values[0]).toMatchObject({ status: 'exact', token: 'color.text.primary2', tokens: ['color.text.primary2'] })
  })

  it('没有角色信息（props 为空）时退回「任意语义变量」，两个同值候选都列进 tokens[]', () => {
    const report = buildCoverageReport({
      census: 'x', values: [buildWithProps({})], manifest, figmaComposite, exceptionKeys: new Set(), rules,
    })
    expect(report.values[0]?.status).toBe('exact')
    expect(report.values[0]?.tokens).toEqual(['color.text.primary2', 'color.icon.primary2'])
    expect(report.values[0]?.token).toBe('color.text.primary2') // token 是 tokens[0]，保留字段向后兼容
  })

  it('I4 案例复刻：组件层变量只有来源映射到它所属组件时才能被credit——来源未在 componentMap 里映射到 title-tag 时不命中', () => {
    const stat226: ValueStat = {
      group: 'color', key: colorKey(C('#FF4D4F', 1)), value: C('#FF4D4F', 1), count: 2, inInstance: 0, boundVariable: 0, boundStyle: 0,
      props: { text: 1, stroke: 1 },
      samples: [{ fileKey: 'proxy:source-scan', pageName: '旧仓库源码', frameId: null, frameName: 'src/components/商品图标签-单/商品图标签-单.tsx', nodeId: 'x:14', nodeName: '第14行' }],
    }
    const report = buildCoverageReport({
      census: 'x', values: [stat226], manifest, figmaComposite, exceptionKeys: new Set(), rules, componentMap: {},
    })
    expect(report.values[0]?.status).toBe('uncovered')
  })

  it('来源经 componentMap 映射到 title-tag 时，组件层变量 title-tag.color-frenzy 才能被 credit', () => {
    const stat226: ValueStat = {
      group: 'color', key: colorKey(C('#FF4D4F', 1)), value: C('#FF4D4F', 1), count: 2, inInstance: 0, boundVariable: 0, boundStyle: 0,
      props: { text: 1, stroke: 1 },
      samples: [{ fileKey: 'proxy:source-scan', pageName: '旧仓库源码', frameId: null, frameName: 'src/components/商品图标签-单/商品图标签-单.tsx', nodeId: 'x:14', nodeName: '第14行' }],
    }
    const report = buildCoverageReport({
      census: 'x', values: [stat226], manifest, figmaComposite, exceptionKeys: new Set(), rules,
      componentMap: { '商品图标签-单': 'title-tag' },
    })
    expect(report.values[0]).toMatchObject({ status: 'exact', token: 'title-tag.color-frenzy' })
  })

  it('设计上下文来源（dc 根屏名）经 componentMap 映射后同样生效', () => {
    const stat226: ValueStat = {
      group: 'color', key: colorKey(C('#FF4D4F', 1)), value: C('#FF4D4F', 1), count: 1, inInstance: 0, boundVariable: 0, boundStyle: 0,
      props: { fill: 1 },
      samples: [{ fileKey: 'proxy:dc', pageName: '设计上下文', frameId: '1:1', frameName: '商品图标签-单', nodeId: '1:2', nodeName: '底色' }],
    }
    const report = buildCoverageReport({
      census: 'x', values: [stat226], manifest, figmaComposite, exceptionKeys: new Set(), rules,
      componentMap: { '商品图标签-单': 'title-tag' },
    })
    expect(report.values[0]).toMatchObject({ status: 'exact', token: 'title-tag.color-frenzy' })
  })

  // final-fix-D（D5）：componentMap 现在允许一个来源映射到多个组件（如源码扫描的「评价区」同时对应
  // review-area 与 member-badge），取值命中任意一个映射到的组件的变量即可 credit
  it('componentMap 一对多：同一个来源映射到两个组件，取值命中其中任意一个组件的变量都能被 credit', () => {
    const stat226: ValueStat = {
      group: 'color', key: colorKey(C('#FF4D4F', 1)), value: C('#FF4D4F', 1), count: 3, inInstance: 0, boundVariable: 0, boundStyle: 0,
      props: {},
      samples: [{ fileKey: 'proxy:source-scan', pageName: '旧仓库源码', frameId: null, frameName: 'src/blocks/评价区/index.tsx', nodeId: 'x:38', nodeName: '第38行' }],
    }
    const report = buildCoverageReport({
      census: 'x', values: [stat226], manifest, figmaComposite, exceptionKeys: new Set(), rules,
      componentMap: { 评价区: ['review-area', 'title-tag'] },
    })
    // title-tag.color-frenzy 恰好是 #FF4D4F；来源没有映射到 review-area 的变量，但映射到的另一个
    // 组件 title-tag 有匹配的变量，一对多里任意一个命中就该被 credit
    expect(report.values[0]).toMatchObject({ status: 'exact', token: 'title-tag.color-frenzy' })
  })

  it('componentMap 一对多：数组元素一个没匹配、另一个才匹配时，只有真正匹配的候选进入 tokens[]（不会把无关组件也列进去）', () => {
    const stat226: ValueStat = {
      group: 'color', key: colorKey(C('#FF4D4F', 1)), value: C('#FF4D4F', 1), count: 1, inInstance: 0, boundVariable: 0, boundStyle: 0,
      props: {},
      samples: [{ fileKey: 'proxy:source-scan', pageName: '旧仓库源码', frameId: null, frameName: 'src/blocks/评价区/index.tsx', nodeId: 'x:38', nodeName: '第38行' }],
    }
    const report = buildCoverageReport({
      census: 'x', values: [stat226], manifest, figmaComposite, exceptionKeys: new Set(), rules,
      componentMap: { 评价区: ['review-area', 'title-tag'] },
    })
    expect(report.values[0]?.tokens).toEqual(['title-tag.color-frenzy'])
  })
})

// 阶段 3 任务 4 需求 1：组件值在间距、圆角、透明度类别也按 componentMap 归属，替代例外
// exception.component-scoped-values-outside-category-matching——此前这三个类别只跟固定的语义
// 阶梯（space.*/radius.*/opacity.* 顶层路径段）比对，不含组件专有的一次性取值，即便设计变量清单
// 里已经登记了精确对应的组件层变量也不会被找到。做法与颜色/文字/阴影/渐变已有的分档一致：语义阶梯
// 始终优先（tier 完整走一遍 exact 再走一遍 snapped），组件层候选按来源经 componentMap 归属限定。
describe('组件层归属（credit）：间距/圆角/透明度也按 componentMap 归属（阶段 3 任务 4 需求 1）', () => {
  it('间距：语义阶梯没有匹配，但来源归属到的组件有精确匹配的一次性 dimension 值时命中', () => {
    const s: ValueStat = {
      group: 'spacing', key: '60', value: 60, count: 2, inInstance: 0, boundVariable: 0, boundStyle: 0, props: {},
      samples: [{ fileKey: 'proxy:source-scan', pageName: '旧仓库源码', frameId: null, frameName: 'src/components/选项卡/选项卡.tsx', nodeId: 'x:122', nodeName: '第122行' }],
    }
    const report = buildCoverageReport({
      census: 'x', values: [s], manifest, figmaComposite, exceptionKeys: new Set(), rules,
      componentMap: { 选项卡: 'tab' },
    })
    expect(report.values[0]).toMatchObject({ status: 'exact', token: 'tab.padding-x' })
  })

  it('间距：来源没有归属到任何组件时，组件层变量整批不参与比对，维持未覆盖（不会泛化到"任意组件"）', () => {
    const s: ValueStat = { group: 'spacing', key: '60', value: 60, count: 1, inInstance: 0, boundVariable: 0, boundStyle: 0, props: {}, samples: [src()] }
    const report = buildCoverageReport({ census: 'x', values: [s], manifest, figmaComposite, exceptionKeys: new Set(), rules })
    expect(report.values[0]?.status).toBe('uncovered')
  })

  it('圆角：同样按 componentMap 归属到组件层的一次性 dimension 值', () => {
    const s: ValueStat = {
      group: 'radius', key: '22', value: 22, count: 1, inInstance: 0, boundVariable: 0, boundStyle: 0, props: {},
      samples: [{ fileKey: 'proxy:dc', pageName: '设计上下文', frameId: '1:1', frameName: '商品图标签-单', nodeId: '1:2', nodeName: '圆角' }],
    }
    const report = buildCoverageReport({
      census: 'x', values: [s], manifest, figmaComposite, exceptionKeys: new Set(), rules,
      componentMap: { '商品图标签-单': 'title-tag' },
    })
    expect(report.values[0]).toMatchObject({ status: 'exact', token: 'title-tag.corner' })
  })

  it('透明度：组件层 number 类型变量也按 componentMap 归属', () => {
    const s: ValueStat = {
      group: 'opacity', key: '0.3', value: 0.3, count: 1, inInstance: 0, boundVariable: 0, boundStyle: 0, props: {},
      samples: [{ fileKey: 'proxy:source-scan', pageName: '旧仓库源码', frameId: null, frameName: 'src/blocks/评价区/index.tsx', nodeId: 'x:106', nodeName: '第106行' }],
    }
    const report = buildCoverageReport({
      census: 'x', values: [s], manifest, figmaComposite, exceptionKeys: new Set(), rules,
      componentMap: { 评价区: 'review-area' },
    })
    expect(report.values[0]).toMatchObject({ status: 'exact', token: 'review-area.mask-opacity' })
  })

  it('语义阶梯始终优先于组件层：语义变量能精确命中时，即使 componentMap 也提供了组件层候选，仍然命中语义变量', () => {
    const s: ValueStat = {
      group: 'spacing', key: '9', value: 9, count: 1, inInstance: 0, boundVariable: 0, boundStyle: 0, props: {},
      samples: [{ fileKey: 'proxy:source-scan', pageName: '旧仓库源码', frameId: null, frameName: 'src/components/选项卡/选项卡.tsx', nodeId: 'x:1', nodeName: '第1行' }],
    }
    const report = buildCoverageReport({
      census: 'x', values: [s], manifest, figmaComposite, exceptionKeys: new Set(), rules,
      componentMap: { 选项卡: 'tab' },
    })
    expect(report.values[0]).toMatchObject({ status: 'exact', token: 'space.9' })
  })
})

// 阶段 3 任务 4 需求 1：渐变类别原来只跟 $type: gradient 的变量按规范化字符串精确比对，不会跨类型
// 匹配到 $type: color 的变量——但两个色标同色的渐变，视觉与语义上就是纯色，设计变量清单里也确实
// 存在这种「原来登记成渐变、后来发现两色标同色改登记成 color」的真实变量（quality-traceability.
// title-gradient-overlay 等，final-fix A4）。gradient-key 精确比对失败、且全部色标同色时，退回按
// 该纯色的颜色比对（复用颜色比对已有的角色优先 + componentMap 归属逻辑）。
describe('渐变：两个色标同色的"伪渐变"退回按颜色比对（阶段 3 任务 4 需求 1）', () => {
  it('gradient-key 精确比对失败，但全部色标同色时退回颜色比对，命中语义颜色变量', () => {
    const s: ValueStat = {
      group: 'gradient',
      key: gradientKey(G([{ position: 0, color: C('#000000', 0.5) }, { position: 1, color: C('#000000', 0.5) }], 90)),
      value: G([{ position: 0, color: C('#000000', 0.5) }, { position: 1, color: C('#000000', 0.5) }], 90),
      count: 1, inInstance: 0, boundVariable: 0, boundStyle: 0, props: {}, samples: [src()],
    }
    const report = buildCoverageReport({ census: 'x', values: [s], manifest, figmaComposite, exceptionKeys: new Set(), rules })
    expect(report.values[0]).toMatchObject({ status: 'exact', token: 'color.mask' })
  })

  it('两个色标不同色时不是"伪渐变"，不退回颜色比对，维持未覆盖', () => {
    const s: ValueStat = {
      group: 'gradient',
      key: gradientKey(G([{ position: 0, color: C('#000000', 0.5) }, { position: 1, color: C('#111111', 0.5) }], 90)),
      value: G([{ position: 0, color: C('#000000', 0.5) }, { position: 1, color: C('#111111', 0.5) }], 90),
      count: 1, inInstance: 0, boundVariable: 0, boundStyle: 0, props: {}, samples: [src()],
    }
    const report = buildCoverageReport({ census: 'x', values: [s], manifest, figmaComposite, exceptionKeys: new Set(), rules })
    expect(report.values[0]?.status).toBe('uncovered')
  })

  it('已经能按 gradient-key 精确命中的正常渐变不受影响（退回逻辑只在精确比对失败时才触发）', () => {
    // gradient.brand 在 figmaComposite 里的角度是 -70，token 侧比对前会归一化到 0–359（290）；
    // 这里直接构造归一化后的普查取值，与 tokenGradientKey() 的归一化结果对齐（同 fix round 2 起
    // buildCoverageReport 对渐变角度的既有处理方式，不是这个测试新引入的行为）。
    const s: ValueStat = {
      group: 'gradient',
      key: gradientKey(G([{ position: 0, color: C('#24D64E', 1) }, { position: 1, color: C('#2DBA59', 1) }], 290)),
      value: G([{ position: 0, color: C('#24D64E', 1) }, { position: 1, color: C('#2DBA59', 1) }], 290),
      count: 1, inInstance: 0, boundVariable: 0, boundStyle: 0, props: {}, samples: [src()],
    }
    const report = buildCoverageReport({ census: 'x', values: [s], manifest, figmaComposite, exceptionKeys: new Set(), rules })
    expect(report.values[0]).toMatchObject({ status: 'exact', token: 'gradient.brand' })
  })

  it('伪渐变退回颜色比对时，也遵守组件层按 componentMap 归属（不因为退回就放宽归属限制）', () => {
    const s: ValueStat = {
      group: 'gradient',
      key: gradientKey(G([{ position: 0, color: C('#000000', 0.6) }, { position: 1, color: C('#000000', 0.6) }], 90)),
      value: G([{ position: 0, color: C('#000000', 0.6) }, { position: 1, color: C('#000000', 0.6) }], 90),
      count: 2, inInstance: 0, boundVariable: 0, boundStyle: 0, props: { text: 1, fill: 1 },
      samples: [{ fileKey: 'proxy:dc', pageName: '设计上下文', frameId: '1:1', frameName: 'Vega', nodeId: '1:2', nodeName: '标题' }],
    }
    const report = buildCoverageReport({
      census: 'x', values: [s], manifest, figmaComposite, exceptionKeys: new Set(), rules,
      componentMap: { Vega: 'title-tag' },
    })
    expect(report.values[0]).toMatchObject({ status: 'exact', token: 'title-tag.overlay' })
  })
})

describe('loadComponentMap：componentMap 的值可以是字符串（一对一）或字符串数组（一对多）', () => {
  it('数组值原样读出，过滤掉非字符串/空字符串元素', () => {
    const root = mkTmp()
    mkdirSync(join(root, 'census', 'proxy'), { recursive: true })
    writeFileSync(
      join(root, 'census', 'proxy', 'config.json'),
      JSON.stringify({ componentMap: { 评价区: ['review-area', 'member-badge', '', 42], 标签: 'tag' } }),
    )
    expect(loadComponentMap(root)).toEqual({ 评价区: ['review-area', 'member-badge'], 标签: 'tag' })
  })

  it('数组元素过滤后为空时，这一条整体丢弃（等价于未映射）', () => {
    const root = mkTmp()
    mkdirSync(join(root, 'census', 'proxy'), { recursive: true })
    writeFileSync(join(root, 'census', 'proxy', 'config.json'), JSON.stringify({ componentMap: { 评价区: [] } }))
    expect(loadComponentMap(root)).toEqual({})
  })
})

// 阶段 3 修复轮 Track D（final-review.md minor："On main, componentMap still maps 选项卡→tab and
// 商品图标签-单→product-image-tag-single (deprecated alias groups)"）：这两个组件层设计变量组按
// 弃用流程改名后（tab→tabs、product-image-tag-single→product-image-tag），旧组名只剩下已弃用的
// 别名条目——isUsable 把它们整批排除在比对之外（ruling P2-R2），componentMap 如果还指向旧组名，
// 这些出处的取值永远归属不到任何组件层变量，等于这条映射从改名那天起就是死的。guard：
// componentMap 的每个目标都必须是一个"存在、且至少还有一条未弃用条目"的组件层设计变量组——不要求
// 组内 100% 未弃用（如 nav-bar/add-to-cart-bar 各自只有一个字段废弃指向 badge，组本身仍在正常使用），
// 只排除"整组都已弃用"（tab/product-image-tag-single 这种纯别名壳）与"根本不存在"两种情形。
//
// 已知一个未合并的对等分支（claude/wonderful-dijkstra-30f80d，commit 2c0d27a）做了更完整的版本
// （`checkComponentMap`，额外处理"组内个别字段被弃用后改归属到另一个组，componentMap 需要同时列出
// 那个组"的 moved-tokens 情形，并顺带把 标题栏/加购栏/底部加购栏 也改成了 ["nav-bar","badge"]/
// ["add-to-cart-bar","badge"]）——这里按 fix-wave.md Track D 的字面范围只做"选项卡→tabs、
// 商品图标签-单→product-image-tag" + "存在且非整组弃用"这条较窄的 guard，不吸收对等分支尚未合并的
// 那部分改动，避免与它正在做的工作冲突；两边的差异在 fix-wave-report.md「Track D」一节里说明。
describe('componentMap 的每个目标都必须是一个存在、且没有整组弃用的组件层设计变量组', () => {
  const fixtureManifest: TokenManifest = {
    version: 1,
    generatedAt: '2026-01-01T00:00:00.000Z',
    tokens: [
      token({ path: 'live-group.bg', type: 'color', value: '#FFFFFF', label: '存活组·背景', tier: 'component' }),
      token({
        path: 'mixed-group.old-field',
        type: 'color',
        value: '#000000',
        label: '混合组·旧字段',
        tier: 'component',
        deprecated: { replacedBy: 'badge.x', since: '2026-01-01' },
      }),
      token({ path: 'mixed-group.live-field', type: 'color', value: '#111111', label: '混合组·仍在用字段', tier: 'component' }),
      token({
        path: 'fully-deprecated-group.only-field',
        type: 'color',
        value: '#222222',
        label: '整组已弃用·唯一字段',
        tier: 'component',
        deprecated: { replacedBy: 'live-group.bg', since: '2026-01-01' },
      }),
    ],
  }

  it('目标组存在、至少一条未弃用：通过', () => {
    expect(invalidComponentMapTargets({ 存活: 'live-group' }, fixtureManifest.tokens)).toEqual([])
  })

  it('目标组存在、只有部分字段弃用（组本身仍在用）：通过', () => {
    expect(invalidComponentMapTargets({ 混合: 'mixed-group' }, fixtureManifest.tokens)).toEqual([])
  })

  it('目标组的全部字段都已弃用（纯别名壳）：不通过', () => {
    expect(invalidComponentMapTargets({ 幽灵: 'fully-deprecated-group' }, fixtureManifest.tokens)).toEqual(['幽灵 → fully-deprecated-group'])
  })

  it('目标组根本不存在：不通过', () => {
    expect(invalidComponentMapTargets({ 拼写错误: 'no-such-group' }, fixtureManifest.tokens)).toEqual(['拼写错误 → no-such-group'])
  })

  it('值是数组（一对多）时逐个检查，一个不合法就报那一个', () => {
    expect(invalidComponentMapTargets({ 评价区: ['live-group', 'fully-deprecated-group'] }, fixtureManifest.tokens)).toEqual([
      '评价区 → fully-deprecated-group',
    ])
  })

  it('真实仓库数据：census/proxy/config.json 的 componentMap 不含指向不存在/整组已弃用组名的目标', () => {
    const componentMap = loadComponentMap(REPO_ROOT)
    expect(Object.keys(componentMap).length).toBeGreaterThan(0)
    const manifest = loadTokenManifest(join(REPO_ROOT, 'packages/tokens/dist/tokens.json'))
    expect(invalidComponentMapTargets(componentMap, manifest.tokens)).toEqual([])
  })
})

// final-fix-D（D5，C3 遗留）：扫描阶段就跳过、从未进入 values 的取值（目前只有渐变）也要计入
// 覆盖率分母，按未覆盖列进 values——之前 C3 只在 coverage.md 里文档说明了这个局限，没有真的实现
describe('buildCoverageReport：skipped（扫描阶段跳过的取值）计入未覆盖', () => {
  it('skipped 条目计入对应类别的分母，不计入 covered，状态为 uncovered', () => {
    const before = buildCoverageReport({ census: 'x', values: [], manifest, figmaComposite, exceptionKeys: new Set(), rules })
    expect(before.byCategory.gradient).toEqual({ occurrences: 0, covered: 0, ratio: 1 })

    const after = buildCoverageReport({
      census: 'x', values: [], manifest, figmaComposite, exceptionKeys: new Set(), rules,
      skipped: [{ group: 'gradient', reason: '渐变写法无法解析', count: 6, samples: [src()] }],
    })
    expect(after.byCategory.gradient).toEqual({ occurrences: 6, covered: 0, ratio: 0 })
    expect(after.total).toEqual({ occurrences: 6, covered: 0, ratio: 0 })
    expect(after.values).toHaveLength(1)
    expect(after.values[0]).toMatchObject({ group: 'gradient', key: '已跳过：渐变写法无法解析', count: 6, status: 'uncovered' })
    expect(after.values[0]?.token).toBeUndefined()
  })

  it('skipped 条目不贡献任何 byTier 档位（uncovered 从不计入 tier）', () => {
    const report = buildCoverageReport({
      census: 'x', values: [], manifest, figmaComposite, exceptionKeys: new Set(), rules,
      skipped: [{ group: 'gradient', reason: '渐变省略了角度', count: 2, samples: [src()] }],
    })
    expect(report.byTier).toEqual({ semantic: 0, componentPhase1: 0, componentPhase2: 0, exception: 0 })
  })

  it('skipped 与普通 values 的分母会累加到同一个类别', () => {
    const report = buildCoverageReport({
      census: 'x',
      values: [stat('gradient', gradientKey(G([{ position: 0, color: C('#24D64E', 1) }, { position: 1, color: C('#2DBA59', 1) }], 290)), G([{ position: 0, color: C('#24D64E', 1) }, { position: 1, color: C('#2DBA59', 1) }], 290), 4)],
      manifest, figmaComposite, exceptionKeys: new Set(), rules,
      skipped: [{ group: 'gradient', reason: '渐变写法无法解析', count: 6, samples: [src()] }],
    })
    expect(report.byCategory.gradient).toEqual({ occurrences: 10, covered: 4, ratio: ratio(4, 10) })
  })
})

// fix round 2（C3，I5）：按层级（语义/阶段 1 已有组件层/阶段 2 新增组件层/例外）拆分已覆盖出现次数，
// 以及「排除阶段 2 组件层变量后」的覆盖率
describe('byTier / coverageWithoutPhase2Components', () => {
  it('按凭据（token[0]）落在哪一层归类；例外单独一类；总和等于 total.covered', () => {
    const report = buildReport()
    expect(report.byTier.semantic + report.byTier.componentPhase1 + report.byTier.componentPhase2 + report.byTier.exception).toBe(
      report.total.covered,
    )
    // 本文件夹具里的组件层变量（title-tag.color-frenzy 等）都不在 fix round 1 那批既有组件里，
    // 算作 componentPhase2；本用例集没有构造 componentPhase1 的场景，只断言字段存在且不为负
    expect(report.byTier.semantic).toBeGreaterThan(0)
    expect(report.byTier.exception).toBeGreaterThan(0)
    expect(report.byTier.componentPhase1).toBeGreaterThanOrEqual(0)
    expect(report.byTier.componentPhase2).toBeGreaterThanOrEqual(0)
  })

  it('coverageWithoutPhase2Components：排除阶段 2 新增组件层变量credit的出现次数后的覆盖率', () => {
    const report = buildReport()
    const expectedRatio = ratio(report.total.covered - report.byTier.componentPhase2, report.total.occurrences)
    expect(report.coverageWithoutPhase2Components).toBeCloseTo(expectedRatio, 6)
  })

  it('阶段 1 已有组件层变量（如 title-tag.*，真实仓库里阶段 1 就存在）credit 的出现次数落在 componentPhase1，不是 componentPhase2', () => {
    const stat226: ValueStat = {
      group: 'color', key: colorKey(C('#FF4D4F', 1)), value: C('#FF4D4F', 1), count: 5, inInstance: 0, boundVariable: 0, boundStyle: 0,
      props: {},
      samples: [{ fileKey: 'proxy:source-scan', pageName: '旧仓库源码', frameId: null, frameName: 'src/components/商品图标签-单/商品图标签-单.tsx', nodeId: 'x:14', nodeName: '第14行' }],
    }
    const report = buildCoverageReport({
      census: 'x', values: [stat226], manifest, figmaComposite, exceptionKeys: new Set(), rules,
      componentMap: { '商品图标签-单': 'title-tag' },
    })
    // title-tag 在真实仓库阶段 1 就已经存在（见 coverage.ts 的 PHASE1_COMPONENTS 列表及其出处说明）
    expect(report.byTier.componentPhase1).toBe(5)
    expect(report.byTier.componentPhase2).toBe(0)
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

  // final-fix-C（C4，I6）：只看每个 id 最新（文件里最后）一条决定——一条例外被后续决定推翻
  // （比如设计负责人追认时改判 rejected）后，旧的 accepted 不能继续被当作生效例外。
  it('只认每个 id 最新一条决定：后来被推翻（最新是 rejected）时不再计入，即使更早有一条 accepted', () => {
    const keys = acceptedExceptionKeysFrom([
      decision({ id: 'exception.x', decidedAt: '2026-09-26', values: [{ group: 'color', key: '#111111' }] }),
      decision({ id: 'exception.x', status: 'rejected', note: '推翻', decidedAt: '2026-09-27', values: [{ group: 'color', key: '#111111' }] }),
    ])
    expect(keys).toEqual(new Set())
  })

  it('只认每个 id 最新一条决定：先被推翻、后来又被重新接受时重新计入', () => {
    const keys = acceptedExceptionKeysFrom([
      decision({ id: 'exception.x', decidedAt: '2026-09-26', values: [{ group: 'color', key: '#111111' }] }),
      decision({ id: 'exception.x', status: 'rejected', note: '推翻', decidedAt: '2026-09-27', values: [{ group: 'color', key: '#111111' }] }),
      decision({ id: 'exception.x', status: 'accepted', note: '', decidedAt: '2026-09-28', values: [{ group: 'color', key: '#111111' }] }),
    ])
    expect(keys).toEqual(new Set(['color|#111111']))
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

  // 控制者说明（controller notes）：同日期同前缀的多个代理普查目录里，后缀的数字部分要按数值比较，
  // 不能按字典序——'-proxy-10' 按字典序会排在 '-proxy-9' 前面（'1' < '9'），但 -10 明明更新
  it('同一天有 10 个以上的代理普查目录：按数字大小比较后缀，不是按字典序（-proxy-10 应该比 -proxy-9 新）', () => {
    const root = mkTmp()
    for (const name of ['2026-09-26-proxy-9', '2026-09-26-proxy-10']) mkdirSync(join(root, name))
    expect(findLatestCensusDir(root)).toBe('2026-09-26-proxy-10')
  })

  it('数字后缀比较对无编号的第一份目录同样成立（视为隐含的 -1，比 -2 旧）', () => {
    const root = mkTmp()
    for (const name of ['2026-09-26-proxy', '2026-09-26-proxy-2', '2026-09-26-proxy-10']) mkdirSync(join(root, name))
    expect(findLatestCensusDir(root)).toBe('2026-09-26-proxy-10')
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
        { label: '旧仓库源码', fileKey: 'proxy:source-scan', fileName: '旧仓库源码', role: 'proxy', version: 'abc1234', pages: ['src/components'], versions: ['abc1234'] },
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
    // fix round 2（C1）：字族与字距现在都参与比对，规则说明要写清楚新规则，不能再是旧的「不参与比对」
    expect(md).toContain('字距在 ±0.01 容差内')
    expect(md).toContain('unknown')
    expect(md).not.toContain('字间距目前不参与比对')
    // fix round 2（C3）：新增「计数口径」小节
    expect(md).toContain('计数口径')
  })
})

describe('runCoverage：componentMap 从 census/proxy/config.json 读取', () => {
  it('census/proxy/config.json 里的 componentMap 会被读取并用于组件层变量的归属限定', () => {
    const root = mkTmp()
    const censusDir = join(root, 'governance', 'census', '2026-09-26-proxy')
    mkdirSync(censusDir, { recursive: true })
    const stat226: ValueStat = {
      group: 'color', key: colorKey(C('#FF4D4F', 1)), value: C('#FF4D4F', 1), count: 1, inInstance: 0, boundVariable: 0, boundStyle: 0,
      props: {},
      samples: [{ fileKey: 'proxy:source-scan', pageName: '旧仓库源码', frameId: null, frameName: 'src/components/商品图标签-单/商品图标签-单.tsx', nodeId: 'x:14', nodeName: '第14行' }],
    }
    writeFileSync(join(censusDir, 'values.json'), JSON.stringify([stat226]))
    writeFileSync(join(censusDir, 'sources.json'), JSON.stringify({ sources: [] }))
    const tokensDir = join(root, 'packages', 'tokens', 'dist')
    mkdirSync(join(tokensDir, 'figma'), { recursive: true })
    writeFileSync(join(tokensDir, 'tokens.json'), JSON.stringify(manifest))
    writeFileSync(join(tokensDir, 'figma', 'composite.json'), JSON.stringify(figmaComposite))
    mkdirSync(join(root, 'census', 'proxy'), { recursive: true })
    writeFileSync(join(root, 'census', 'proxy', 'config.json'), JSON.stringify({ componentMap: { '商品图标签-单': 'title-tag' } }))

    const { report } = runCoverage({ root, censusDir, censusName: '2026-09-26-proxy', rules, log: () => {} })
    expect(report.values[0]).toMatchObject({ status: 'exact', token: 'title-tag.color-frenzy' })
  })

  it('没有 census/proxy/config.json（或没有 componentMap 字段）时不报错，组件层变量整批不参与比对', () => {
    const root = mkTmp()
    const censusDir = join(root, 'governance', 'census', '2026-09-26-proxy')
    mkdirSync(censusDir, { recursive: true })
    const stat226: ValueStat = {
      group: 'color', key: colorKey(C('#FF4D4F', 1)), value: C('#FF4D4F', 1), count: 1, inInstance: 0, boundVariable: 0, boundStyle: 0,
      props: {},
      samples: [{ fileKey: 'proxy:source-scan', pageName: '旧仓库源码', frameId: null, frameName: 'src/components/商品图标签-单/商品图标签-单.tsx', nodeId: 'x:14', nodeName: '第14行' }],
    }
    writeFileSync(join(censusDir, 'values.json'), JSON.stringify([stat226]))
    writeFileSync(join(censusDir, 'sources.json'), JSON.stringify({ sources: [] }))
    const tokensDir = join(root, 'packages', 'tokens', 'dist')
    mkdirSync(join(tokensDir, 'figma'), { recursive: true })
    writeFileSync(join(tokensDir, 'tokens.json'), JSON.stringify(manifest))
    writeFileSync(join(tokensDir, 'figma', 'composite.json'), JSON.stringify(figmaComposite))

    const { report } = runCoverage({ root, censusDir, censusName: '2026-09-26-proxy', rules, log: () => {} })
    expect(report.values[0]?.status).toBe('uncovered')
  })

  // final-fix-D（D5）：runCoverage 从 sources.json 的 skipped 字段读出跳过项，原样交给
  // buildCoverageReport 计入分母/未覆盖清单——不是只有 buildCoverageReport 单测覆盖，端到端也要验证
  it('sources.json 里的 skipped 字段会被读出并计入覆盖率报告', () => {
    const root = mkTmp()
    const censusDir = join(root, 'governance', 'census', '2026-09-26-proxy')
    mkdirSync(censusDir, { recursive: true })
    writeFileSync(join(censusDir, 'values.json'), JSON.stringify([]))
    writeFileSync(
      join(censusDir, 'sources.json'),
      JSON.stringify({ sources: [], skipped: [{ group: 'gradient', reason: '渐变写法无法解析', count: 6, samples: [] }] }),
    )
    const tokensDir = join(root, 'packages', 'tokens', 'dist')
    mkdirSync(join(tokensDir, 'figma'), { recursive: true })
    writeFileSync(join(tokensDir, 'tokens.json'), JSON.stringify(manifest))
    writeFileSync(join(tokensDir, 'figma', 'composite.json'), JSON.stringify(figmaComposite))

    const { report } = runCoverage({ root, censusDir, censusName: '2026-09-26-proxy', rules, log: () => {} })
    expect(report.byCategory.gradient).toEqual({ occurrences: 6, covered: 0, ratio: 0 })
    expect(report.values.some((v) => v.key === '已跳过：渐变写法无法解析')).toBe(true)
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

// 2026-10-09 舍弃文档站「组件值」页时清理无人使用的组件值，主会话对三条删除的裁定：普查取值要归属到原来精确命中的组件值，
// 不能改靠「出处证据不足」的例外（button.danger-gradient-bg），也不能巧合地归到语义无关的变量（product-card.image-tag-right-gap
// 按 ≤1px 归到 new-user-content-height；product-card.image-badge-text-dark 删后 #333333 的主归属变成缺货胶囊底色 out-of-stock-dark-bg）。
// 这里用真实仓库数据（tokens.json、已接受的例外、componentMap）重算最新代理普查，普查取值复制到临时目录里算，不改仓库里提交的 coverage.json。
describe('真实仓库数据：最新代理普查里只靠组件值精确命中的取值仍归属原变量（2026-10-09 裁定）', () => {
  const CENSUS = '2026-09-26-proxy-5'
  const censusSource = join(REPO_ROOT, 'governance', 'census', CENSUS)

  function realReport(): CoverageReport {
    const censusDir = join(mkTmp(), CENSUS)
    mkdirSync(censusDir, { recursive: true })
    for (const file of ['values.json', 'sources.json']) writeFileSync(join(censusDir, file), readFileSync(join(censusSource, file)))
    return runCoverage({ root: REPO_ROOT, censusDir, censusName: CENSUS, rules, log: () => {} }).report
  }

  it('渐变 #FF3133→#EC1212@90 精确命中 button.danger-gradient-bg，间距 69 精确命中 product-card.image-tag-right-gap', () => {
    const report = realReport()
    const find = (group: string, key: string) => report.values.find((v) => v.group === group && v.key === key)
    expect(find('gradient', 'GRADIENT_LINEAR|#FF3133:0,#EC1212:1@90')).toMatchObject({ status: 'exact', tokens: ['button.danger-gradient-bg'] })
    expect(find('spacing', '69')).toMatchObject({ status: 'exact', tokens: ['product-card.image-tag-right-gap'] })
  })

  it('颜色 #333333（「商品图-三」图片角标两段文字的颜色）主归属是 product-card.image-badge-text-dark，不是缺货胶囊底色', () => {
    const value = realReport().values.find((v) => v.group === 'color' && v.key === '#333333')
    expect(value).toMatchObject({ status: 'exact', token: 'product-card.image-badge-text-dark' })
    expect(value!.tokens).toContain('product-card.image-badge-text-dark')
  })

  // 评审 Minor 1：不写死总数（1810/1819、例外 41……），和提交的最新普查报告比——以后普查或例外有正当变化，重跑 pnpm tokens:coverage 提交即可，
  // 这条只在「改了设计变量、例外或普查却没重跑覆盖率」时失败。
  it('重算结果与提交的最新普查 coverage.json 一致：总数、各类别、各层级，以及每个取值的判定与命中变量', () => {
    const report = realReport()
    const committed = JSON.parse(readFileSync(join(censusSource, 'coverage.json'), 'utf8')) as CoverageReport
    expect(report.total).toEqual(committed.total)
    expect(report.byCategory).toEqual(committed.byCategory)
    expect(report.byTier).toEqual(committed.byTier)
    const verdicts = (r: CoverageReport) => r.values.map((v) => ({ group: v.group, key: v.key, count: v.count, status: v.status, tokens: v.tokens ?? [] }))
    expect(verdicts(report)).toEqual(verdicts(committed))
  })
})
