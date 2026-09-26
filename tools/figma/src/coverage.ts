// 阶段 2 任务 3：设计变量覆盖率——把普查取值（接口 B 的 values.json）与设计变量清单
// （packages/tokens/dist/tokens.json，接口 D）逐条比对，产出接口 C 的 CoverageReport。
//
// 判定规则（任务简报 + tools/figma/snap-rules.json）：
// - 颜色：ΔE2000 < snap-rules.color.max 且透明度差 ≤ alphaTolerance 才算「归并」；hex 与透明度都
//   完全一致算「精确」。半透明颜色只与透明度在容差内的变量比（不跨透明度找最近色）。
// - 文字：只按「字号 + 行高 + 字重」这个组合比对 text.* 类型（typography）的设计变量——字族只作
//   参考信息，不参与比对（`unknown`字族与任何变量的字族都不必相同即可命中）；字号、字重要求完全
//   相等，只有行高允许 ≤ 1px 的差（snap-rules.lineHeight）。行高为 auto 的取值永远不会命中，因为
//   清单里的行高都是具体像素值；需要收编时登记为例外。
// - 间距/圆角：与语义层对应阶梯（`space.*`/`radius.*`，按顶层路径段区分，不含组件专有的一次性
//   dimension 值）比较像素差，≤ 1px 算归并，差 0 算精确。
// - 阴影/渐变：按规范化字符串精确比对（复用普查用的 shadowKey/gradientKey），不设容差——与
//   snap-rules.json 的 exact 模式一致。渐变角度只在 dist/figma/composite.json 的
//   $extensions["com.ddmc"].angle 里（tokens.json 本身不带这个字段，见共享接口 D 的说明），
//   需要单独读取并按普查同样的方式归一化到 0–359 整数。
// - 透明度：±0.01（任务简报明确要求；snap-rules.json 里 opacity 是 exact 模式，那是阶段 0 用于
//   候选阶梯自动归并的规则，本命令按任务简报的要求单独放宽，避免两侧四舍五入精度不同时误判）。
// - 模糊：沿用 snap-rules.json 的 exact 模式，不做像素容差。
// - 字间距目前不参与任何比对（文字比对只看字号+行高+字重）：清单里的文字变量还没有 letterSpacing
//   字段，等阶段方案 §4.1 补上字间距后需要重新确认这条规则（fix round 1）。
// - 描边宽度（size.strokeWeight）自成一类（`stroke`），与 size.* 顶层路径段下的全部 dimension
//   变量按普通尺寸规则（`rules.rules.size`：差 0 精确、≤ 1px 归并）比对——fix round 1（ruling
//   P2-R4）：不再排除在覆盖率之外；候选池是整个 size.* 族（含 size.icon.* 这类具名变量），不只是
//   数值阶梯，因为简报明确要求「与 size.* 的 dimension 变量比对」。size.width/size.height（节点
//   宽高）仍然不计入覆盖率——阶段方案 §3 的决定只针对宽高：它们是布局结果，不是设计变量取值。
// - 渐变自成一类（`gradient`，fix round 1 起不再并入颜色）：共享接口 C 的 byCategory 现在有
//   color/gradient/typography/spacing/radius/stroke/shadow/opacity/blur 九个键。
// - 原始值（tier: 'primitive'）、`app` 层级、已弃用（`deprecated` 存在）的变量不参与比对
//   （ruling P2-R2；`app`/`deprecated` 字段由阶段 2 任务 4 加，这里提前做前向兼容）。
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadDecisions, type Decision } from '@ddmc-ds/governance'
import { alphaWithin } from './cluster.js'
import { colorKey, deltaEHex, round2 } from './color.js'
import { shadowKey } from './extract/effects.js'
import { gradientKey } from './extract/paint.js'
import { readJsonFile } from './json-file.js'
import { renderCoverageMarkdown, type CoverageMdContext } from './report-coverage.js'
import type { NumericRule, SnapRules } from './rules.js'
import { ratio } from './snap.js'
import type {
  ColorValue, GradientValue, ShadowValue, SourceRef, TypographyValue, ValueStat,
} from './types.js'

const EPS = 1e-9

// ── 设计变量清单：按需复制的最小形状（同 tools/governance/src/seeds-phase1.ts、
// packages/page/scripts/manifest.ts 的既有做法——各处按需复制字段，不建立包依赖）。
// tier/deprecated 按共享接口 D 声明为阶段 2 任务 4 才会写入的字段，这里用 string/可选字段做
// 前向兼容：任务 4 落地前，真实数据里 tier 只会是 primitive/semantic/component、deprecated 恒为
// undefined，判定逻辑已经按「以防万一」写好。
export interface TokenEntry {
  path: string
  cssVar: string
  tier: string
  type: string
  value: unknown
  label: string
  provisional: boolean
  figmaPath: string
  deprecated?: unknown
}
export interface TokenManifest {
  version: number
  generatedAt: string
  tokens: TokenEntry[]
}

export function loadTokenManifest(path: string): TokenManifest {
  if (!existsSync(path)) throw new Error(`找不到设计变量清单：${path}，请先运行 pnpm tokens:build`)
  return JSON.parse(readFileSync(path, 'utf8')) as TokenManifest
}

/** dist/figma/composite.json：typography/shadow/gradient 的回写文件，渐变角度只在这里 */
export function loadFigmaComposite(path: string): unknown {
  if (!existsSync(path)) throw new Error(`找不到 Figma 复合类型回写文件：${path}，请先运行 pnpm tokens:build`)
  return JSON.parse(readFileSync(path, 'utf8'))
}

function lookupGradientAngle(composite: unknown, path: string): number | undefined {
  let cur: unknown = composite
  for (const seg of path.split('.')) {
    if (!cur || typeof cur !== 'object') return undefined
    cur = (cur as Record<string, unknown>)[seg]
  }
  if (!cur || typeof cur !== 'object') return undefined
  const ext = (cur as Record<string, unknown>).$extensions as Record<string, unknown> | undefined
  const ddmc = ext?.['com.ddmc'] as Record<string, unknown> | undefined
  const angle = ddmc?.angle
  return typeof angle === 'number' ? angle : undefined
}

// ── 颜色取值解析：tokens.json 的颜色要么是 #RRGGBB，要么是 rgba(r,g,b,a)/rgb(r,g,b) ──────
const HEX6 = /^#([0-9A-Fa-f]{6})$/
const RGBA = /^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*(?:,\s*([\d.]+)\s*)?\)$/

export function parseCssColor(value: string): ColorValue {
  const trimmed = value.trim()
  const hex = HEX6.exec(trimmed)
  if (hex) return { hex: `#${hex[1]!.toUpperCase()}`, alpha: 1 }
  const rgba = RGBA.exec(trimmed)
  if (rgba) {
    const toHex = (c: string): string => Math.max(0, Math.min(255, Math.round(Number(c)))).toString(16).padStart(2, '0').toUpperCase()
    const hexStr = `#${toHex(rgba[1]!)}${toHex(rgba[2]!)}${toHex(rgba[3]!)}`
    return { hex: hexStr, alpha: rgba[4] !== undefined ? round2(Number(rgba[4])) : 1 }
  }
  throw new Error(`无法识别的颜色取值（应为 #RRGGBB 或 rgb()/rgba()）：${value}`)
}

function parsePx(value: unknown, label: string): number {
  if (typeof value !== 'string') throw new Error(`设计变量 ${label} 的取值不是字符串：${JSON.stringify(value)}`)
  const m = /^(-?\d+(?:\.\d+)?)px$/.exec(value.trim())
  if (!m) throw new Error(`设计变量 ${label} 的取值不是形如 "12px" 的长度：${value}`)
  return Number(m[1])
}

interface RawTypography { fontFamily?: string; fontSize: string; lineHeight: string; fontWeight: number; letterSpacing?: string }
function tokenTypographyValue(t: TokenEntry): TypographyValue {
  const v = t.value as RawTypography
  return {
    fontFamily: v.fontFamily ?? 'unknown',
    fontWeight: v.fontWeight,
    fontSize: parsePx(v.fontSize, `${t.path}.fontSize`),
    lineHeight: parsePx(v.lineHeight, `${t.path}.lineHeight`),
    letterSpacing: v.letterSpacing !== undefined ? parsePx(v.letterSpacing, `${t.path}.letterSpacing`) : 0,
  }
}

interface RawShadow { offsetX: string; offsetY: string; blur: string; spread: string; color: string }
function tokenShadowKey(t: TokenEntry): string {
  const v = t.value as RawShadow
  const value: ShadowValue = {
    type: 'DROP_SHADOW',
    x: parsePx(v.offsetX, `${t.path}.offsetX`),
    y: parsePx(v.offsetY, `${t.path}.offsetY`),
    blur: parsePx(v.blur, `${t.path}.blur`),
    spread: parsePx(v.spread, `${t.path}.spread`),
    color: parseCssColor(v.color),
  }
  return shadowKey(value)
}

interface RawGradientStop { color: string; position: number }
function tokenGradientKey(t: TokenEntry, angle: number | undefined): string {
  const stops = (t.value as RawGradientStop[]).map((s) => ({ position: round2(s.position), color: parseCssColor(s.color) }))
  const normAngle = angle === undefined ? undefined : Math.round(((angle % 360) + 360) % 360)
  const value: GradientValue = { type: 'GRADIENT_LINEAR', stops, angle: normAngle }
  return gradientKey(value)
}

function tokenNumberValue(t: TokenEntry): number {
  if (typeof t.value !== 'number') throw new Error(`设计变量 ${t.path} 的取值不是数字：${JSON.stringify(t.value)}`)
  return t.value
}

// ── 排除规则（ruling P2-R2） ──────────────────────────────────────
function isUsable(t: TokenEntry): boolean {
  return t.tier !== 'primitive' && t.tier !== 'app' && !t.deprecated
}

const topSegment = (path: string): string => path.split('.')[0]!

// ── 逐类比对：每个 matcher 返回 status(null 代表既非精确也非归并，交给例外/未覆盖兜底)、
// 命中的变量路径、与目标的差距 ───────────────────────────────────
interface Candidate<T> { path: string; value: T }
interface Verdict { status: 'exact' | 'snapped' | null; token?: string; distance?: number }
const NO_MATCH: Verdict = { status: null }

function matchColor(v: ColorValue, candidates: Candidate<ColorValue>[], rules: SnapRules): Verdict {
  const targetKey = colorKey(v)
  const exact = candidates.find((c) => colorKey(c.value) === targetKey)
  if (exact) return { status: 'exact', token: exact.path, distance: 0 }
  let best: { path: string; de: number } | null = null
  for (const c of candidates) {
    if (!alphaWithin(c.value.alpha, v.alpha, rules.rules.color.alphaTolerance)) continue
    const de = deltaEHex(c.value.hex, v.hex)
    if (!best || de < best.de) best = { path: c.path, de }
  }
  if (best && best.de < rules.rules.color.max) return { status: 'snapped', token: best.path, distance: round2(best.de) }
  return NO_MATCH
}

/** 字号、字重要求完全相等；字族不参与比对（只作参考信息）；只有行高允许 snap-rules.lineHeight 的差 */
function matchTypography(v: TypographyValue, candidates: Candidate<TypographyValue>[], rules: SnapRules): Verdict {
  if (v.lineHeight === 'auto') return NO_MATCH // 清单里的行高都是具体像素值，auto 永远无法比较
  let best: { path: string; diff: number } | null = null
  for (const c of candidates) {
    if (c.value.fontSize !== v.fontSize || c.value.fontWeight !== v.fontWeight) continue
    if (c.value.lineHeight === 'auto') continue
    const diff = round2(Math.abs(c.value.lineHeight - v.lineHeight))
    if (!best || diff < best.diff) best = { path: c.path, diff }
  }
  if (!best) return NO_MATCH
  if (best.diff === 0) return { status: 'exact', token: best.path, distance: 0 }
  const rule = rules.rules.lineHeight
  if (rule.mode === 'abs' && best.diff <= rule.max + EPS) return { status: 'snapped', token: best.path, distance: best.diff }
  return NO_MATCH
}

function matchNumeric(v: number, candidates: Candidate<number>[], rule: NumericRule): Verdict {
  let best: { path: string; diff: number } | null = null
  for (const c of candidates) {
    const diff = round2(Math.abs(c.value - v))
    if (!best || diff < best.diff) best = { path: c.path, diff }
  }
  if (!best) return NO_MATCH
  if (best.diff === 0) return { status: 'exact', token: best.path, distance: 0 }
  if (rule.mode === 'abs' && best.diff <= rule.max + EPS) return { status: 'snapped', token: best.path, distance: best.diff }
  return NO_MATCH
}

/** 阴影、渐变：规范化字符串精确比对，没有归并档 */
function matchExactKey(key: string, candidates: Candidate<string>[]): Verdict {
  const hit = candidates.find((c) => c.value === key)
  return hit ? { status: 'exact', token: hit.path, distance: 0 } : NO_MATCH
}

/** 透明度容差：任务简报明确要求 ±0.01，覆盖 snap-rules.json 里阶段 0 的 exact 模式（见文件顶部说明） */
const OPACITY_RULE: NumericRule = { mode: 'abs', max: 0.01 }

// ── 共享接口 C ────────────────────────────────────────────────────
export type CoverageCategory = 'color' | 'gradient' | 'typography' | 'spacing' | 'radius' | 'stroke' | 'shadow' | 'opacity' | 'blur'
export type CoverageStatus = 'exact' | 'snapped' | 'exception' | 'uncovered'

export interface CoverageStat { occurrences: number; covered: number; ratio: number }
export interface CoverageValueSample { source: string; ref: string }
export interface CoverageValue {
  group: string
  key: string
  count: number
  status: CoverageStatus
  /** 命中或归并到的设计变量路径；例外与未覆盖没有这个字段 */
  token?: string
  /** 颜色 ΔE2000 或尺寸差（px）；精确命中为 0，例外/未覆盖没有这个字段 */
  distance?: number
  samples: CoverageValueSample[]
}
export interface CoverageReport {
  generatedAt: string
  census: string
  total: CoverageStat
  byCategory: Record<CoverageCategory, CoverageStat>
  values: CoverageValue[]
}

function toSample(ref: SourceRef): CoverageValueSample {
  const frameLabel = ref.frameName ?? ref.pageName
  return { source: ref.pageName, ref: `${frameLabel} / ${ref.nodeName}（${ref.nodeId}）` }
}

const zeroStat = (): CoverageStat => ({ occurrences: 0, covered: 0, ratio: 1 })

export interface BuildCoverageInput {
  census: string
  values: ValueStat[]
  manifest: TokenManifest
  /** dist/figma/composite.json 的内容，用于取渐变角度 */
  figmaComposite: unknown
  /** 已接受的例外，键为 `${group}|${key}`（见 acceptedExceptionKeysFrom） */
  exceptionKeys: Set<string>
  rules: SnapRules
  generatedAt?: string
}

export function buildCoverageReport(input: BuildCoverageInput): CoverageReport {
  const { values, manifest, figmaComposite, exceptionKeys, rules } = input
  const usable = manifest.tokens.filter(isUsable)

  const colorTokens: Candidate<ColorValue>[] = usable.filter((t) => t.type === 'color').map((t) => ({ path: t.path, value: parseCssColor(t.value as string) }))
  const typographyTokens: Candidate<TypographyValue>[] = usable.filter((t) => t.type === 'typography').map((t) => ({ path: t.path, value: tokenTypographyValue(t) }))
  const shadowTokens: Candidate<string>[] = usable.filter((t) => t.type === 'shadow').map((t) => ({ path: t.path, value: tokenShadowKey(t) }))
  const gradientTokens: Candidate<string>[] = usable
    .filter((t) => t.type === 'gradient')
    .map((t) => ({ path: t.path, value: tokenGradientKey(t, lookupGradientAngle(figmaComposite, t.path)) }))
  const spacingTokens: Candidate<number>[] = usable.filter((t) => t.type === 'dimension' && topSegment(t.path) === 'space').map((t) => ({ path: t.path, value: parsePx(t.value, t.path) }))
  const radiusTokens: Candidate<number>[] = usable.filter((t) => t.type === 'dimension' && topSegment(t.path) === 'radius').map((t) => ({ path: t.path, value: parsePx(t.value, t.path) }))
  const blurTokens: Candidate<number>[] = usable.filter((t) => t.type === 'dimension' && topSegment(t.path) === 'blur').map((t) => ({ path: t.path, value: parsePx(t.value, t.path) }))
  const opacityTokens: Candidate<number>[] = usable.filter((t) => t.type === 'number' && topSegment(t.path) === 'opacity').map((t) => ({ path: t.path, value: tokenNumberValue(t) }))
  // fix round 1（ruling P2-R4）：描边宽度按 size.* 的全部 dimension 变量比对（既有数值阶梯
  // size.0-5/size.1/…，也有 size.icon.24 这类具名变量），不再排除在覆盖率之外。
  const strokeTokens: Candidate<number>[] = usable.filter((t) => t.type === 'dimension' && topSegment(t.path) === 'size').map((t) => ({ path: t.path, value: parsePx(t.value, t.path) }))

  const byCategory: Record<CoverageCategory, CoverageStat> = {
    color: zeroStat(), gradient: zeroStat(), typography: zeroStat(), spacing: zeroStat(), radius: zeroStat(),
    stroke: zeroStat(), shadow: zeroStat(), opacity: zeroStat(), blur: zeroStat(),
  }
  const outputValues: CoverageValue[] = []

  for (const stat of values) {
    let category: CoverageCategory
    let verdict: Verdict
    switch (stat.group) {
      // size.width/size.height（节点宽高）、smoothing（圆角平滑度，设计上下文不含这个字段，
      // 真实普查数据目前也不会出现这个分组）：本命令不计入覆盖率，直接跳过这条取值。
      case 'size.width':
      case 'size.height':
      case 'smoothing':
        continue
      case 'color':
        category = 'color'
        verdict = matchColor(stat.value as ColorValue, colorTokens, rules)
        break
      case 'gradient':
        category = 'gradient'
        verdict = matchExactKey(stat.key, gradientTokens)
        break
      case 'size.strokeWeight':
        category = 'stroke'
        verdict = matchNumeric(stat.value as number, strokeTokens, rules.rules.size)
        break
      case 'typography':
        category = 'typography'
        verdict = matchTypography(stat.value as TypographyValue, typographyTokens, rules)
        break
      case 'spacing':
        category = 'spacing'
        verdict = matchNumeric(stat.value as number, spacingTokens, rules.rules.spacing)
        break
      case 'radius':
        category = 'radius'
        verdict = matchNumeric(stat.value as number, radiusTokens, rules.rules.radius)
        break
      case 'shadow':
        category = 'shadow'
        verdict = matchExactKey(stat.key, shadowTokens)
        break
      case 'opacity':
        category = 'opacity'
        verdict = matchNumeric(stat.value as number, opacityTokens, OPACITY_RULE)
        break
      case 'blur':
        category = 'blur'
        verdict = matchNumeric(stat.value as number, blurTokens, rules.rules.blur)
        break
      default: {
        // ScaleGroup 只有 12 种取值，上面 3 个 continue 分支 + 9 个判定分支已经穷尽；这里的
        // 类型标注让「以后新增一种分组却忘了在这里处理」在编译期就报错，而不是悄悄漏计。
        const exhaustive: never = stat.group
        throw new Error(`未处理的普查分组：${String(exhaustive)}`)
      }
    }

    const status: CoverageStatus = verdict.status ?? (exceptionKeys.has(`${stat.group}|${stat.key}`) ? 'exception' : 'uncovered')
    const covered = status !== 'uncovered'
    byCategory[category].occurrences += stat.count
    if (covered) byCategory[category].covered += stat.count

    outputValues.push({
      group: stat.group,
      key: stat.key,
      count: stat.count,
      status,
      ...(verdict.token !== undefined ? { token: verdict.token } : {}),
      ...(verdict.distance !== undefined ? { distance: verdict.distance } : {}),
      samples: stat.samples.map(toSample),
    })
  }

  for (const category of Object.keys(byCategory) as CoverageCategory[]) {
    const c = byCategory[category]
    c.ratio = ratio(c.covered, c.occurrences)
  }

  outputValues.sort((a, b) => b.count - a.count || a.group.localeCompare(b.group) || a.key.localeCompare(b.key))

  const totalOccurrences = Object.values(byCategory).reduce((sum, c) => sum + c.occurrences, 0)
  const totalCovered = Object.values(byCategory).reduce((sum, c) => sum + c.covered, 0)

  return {
    generatedAt: input.generatedAt ?? new Date().toISOString(),
    census: input.census,
    total: { occurrences: totalOccurrences, covered: totalCovered, ratio: ratio(totalCovered, totalOccurrences) },
    byCategory,
    values: outputValues,
  }
}

// ── 例外：governance/decisions/phase-*.json 中 kind: 'exception'、status: 'accepted' 的决定 ──
export function acceptedExceptionKeysFrom(decisions: Decision[]): Set<string> {
  const keys = new Set<string>()
  for (const d of decisions) {
    if (d.kind !== 'exception' || d.status !== 'accepted') continue
    for (const v of d.values ?? []) keys.add(`${v.group}|${v.key}`)
  }
  return keys
}

export function loadAcceptedExceptionKeys(root: string): Set<string> {
  const dir = join(root, 'governance', 'decisions')
  if (!existsSync(dir)) return new Set()
  const phases = readdirSync(dir)
    .map((f) => /^phase-(\d+)\.json$/.exec(f)?.[1])
    .filter((x): x is string => x !== undefined)
    .map(Number)
  const all = phases.flatMap((phase) => loadDecisions(root, phase).decisions)
  return acceptedExceptionKeysFrom(all)
}

// ── 默认普查目录：governance/census/ 下取「最新」一个 ─────────────────
// fix round 1（Important）：不能把整个目录名当字符串直接降序比较——'2026-09-26-proxy' 会排在
// '2026-09-26' 前面（多出的 '-proxy' 让它在字典序上「更大」），但两者其实是同一天。规则改成：
// 1. 先比较解析出的 YYYY-MM-DD 日期，日期新的赢；
// 2. 日期相同时，无后缀的（REST 普查）赢——Figma 令牌到位后，同一天可能先有旧的代理普查、
//    当天又补跑了更可信的 REST 普查，这种情况必须选 REST；
// 3. 日期相同且都有后缀（如两次代理普查 -proxy、-proxy-2）时，按后缀字典序降序，
//    与 run.ts 的 pickCensusDir 用 -2/-3… 处理同目录冲突的约定一致（数字越大越新）。
interface ParsedCensusDirName { name: string; date: string; suffix: string }

function parseCensusDirName(name: string): ParsedCensusDirName | null {
  const m = /^(\d{4}-\d{2}-\d{2})(-.*)?$/.exec(name)
  return m ? { name, date: m[1]!, suffix: m[2] ?? '' } : null
}

export function findLatestCensusDir(censusRoot: string): string {
  if (!existsSync(censusRoot)) throw new Error(`普查根目录不存在：${censusRoot}`)
  const parsed = readdirSync(censusRoot, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => parseCensusDirName(e.name))
    .filter((p): p is ParsedCensusDirName => p !== null)
  if (parsed.length === 0) throw new Error(`${censusRoot} 下没有普查目录（形如 governance/census/2026-09-26-proxy/）`)
  parsed.sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1
    if ((a.suffix === '') !== (b.suffix === '')) return a.suffix === '' ? -1 : 1
    return a.suffix < b.suffix ? 1 : a.suffix > b.suffix ? -1 : 0
  })
  return parsed[0]!.name
}

// ── CLI 用的编排函数：读普查目录 + 设计变量清单，写 coverage.json / coverage.md ──────
export interface RunCoverageOptions {
  /** 仓库根目录 */
  root: string
  /** 普查目录的绝对路径 */
  censusDir: string
  /** 普查目录名（写进报告的 census 字段） */
  censusName: string
  rules: SnapRules
  log: (message: string) => void
}
export interface RunCoverageOutcome {
  outDir: string
  report: CoverageReport
}

interface SourcesJson { sources?: CoverageMdContext['sources'] }

export function runCoverage(o: RunCoverageOptions): RunCoverageOutcome {
  const valuesPath = join(o.censusDir, 'values.json')
  if (!existsSync(valuesPath)) throw new Error(`普查目录缺少 values.json：${valuesPath}`)
  const values = readJsonFile<ValueStat[]>(valuesPath, '普查取值')

  const manifest = loadTokenManifest(join(o.root, 'packages/tokens/dist/tokens.json'))
  const figmaComposite = loadFigmaComposite(join(o.root, 'packages/tokens/dist/figma/composite.json'))
  const exceptionKeys = loadAcceptedExceptionKeys(o.root)

  const report = buildCoverageReport({ census: o.censusName, values, manifest, figmaComposite, exceptionKeys, rules: o.rules })

  const sourcesPath = join(o.censusDir, 'sources.json')
  const sources = existsSync(sourcesPath) ? (readJsonFile<SourcesJson>(sourcesPath, '普查来源').sources ?? []) : []
  const dcDir = join(o.root, 'census', 'proxy', 'dc')
  const dcFileCount = existsSync(dcDir) ? readdirSync(dcDir).filter((f) => f.endsWith('.txt')).length : undefined

  writeFileSync(join(o.censusDir, 'coverage.json'), `${JSON.stringify(report, null, 2)}\n`)
  writeFileSync(join(o.censusDir, 'coverage.md'), renderCoverageMarkdown(report, { sources, dcFileCount }))
  o.log(`覆盖率报告已写入：${join(o.censusDir, 'coverage.json')}、${join(o.censusDir, 'coverage.md')}`)

  return { outDir: o.censusDir, report }
}
