// 阶段 2 任务 3：设计变量覆盖率——把普查取值（接口 B 的 values.json）与设计变量清单
// （packages/tokens/dist/tokens.json，接口 D）逐条比对，产出接口 C 的 CoverageReport。
//
// 判定规则（任务简报 + tools/figma/snap-rules.json）：
// - 颜色：ΔE2000 < snap-rules.color.max 且透明度差 ≤ alphaTolerance 才算「归并」；hex 与透明度都
//   完全一致算「精确」。半透明颜色只与透明度在容差内的变量比（不跨透明度找最近色）。
// - 文字：按「字号 + 行高 + 字重 + 字族 + 字距」比对 text.* 类型（typography）的设计变量。
//   fix round 2（final-fix-C C1）：字族现在真的参与比对——双方都已知字族时，census 的字族必须
//   等于设计变量字族栈里的第一个字族（变量的字族允许写成 CSS 后备栈，如
//   "DdmcSans, 'PingFang SC', sans-serif"，只比较第一个）；census 字族是 `unknown`（Figma 没
//   解析出字族，或普查来源本身不带字族信息）时当通配符，与任何变量字族都算一致。字距在 ±0.01
//   容差内算一致（变量没有 letterSpacing 字段时按 0 算）。字号、字重仍要求完全相等，只有行高
//   允许 ≤ 1px 的差（snap-rules.lineHeight）。行高为 auto 的取值永远不会命中，因为清单里的行高
//   都是具体像素值；需要收编时登记为例外。
// - 间距/圆角：与语义层对应阶梯（`space.*`/`radius.*`，按顶层路径段区分，不含组件专有的一次性
//   dimension 值）比较像素差，≤ 1px 算归并，差 0 算精确。
// - 阴影/渐变：按规范化字符串精确比对（复用普查用的 shadowKey/gradientKey），不设容差——与
//   snap-rules.json 的 exact 模式一致。渐变角度只在 dist/figma/composite.json 的
//   $extensions["com.ddmc"].angle 里（tokens.json 本身不带这个字段，见共享接口 D 的说明），
//   需要单独读取并按普查同样的方式归一化到 0–359 整数。
// - 透明度：±0.01（任务简报明确要求；snap-rules.json 里 opacity 是 exact 模式，那是阶段 0 用于
//   候选阶梯自动归并的规则，本命令按任务简报的要求单独放宽，避免两侧四舍五入精度不同时误判）。
// - 模糊：沿用 snap-rules.json 的 exact 模式，不做像素容差。
// - 描边宽度（size.strokeWeight）自成一类（`stroke`），与 size.* 顶层路径段下的全部 dimension
//   变量比对；fix round 2（final-fix-C C1）：改用 `rules.rules.strokeWeight`（snap-rules.json
//   里单独一档，exact 模式），不再借用 `rules.rules.size` 的 ≤1px 归并——描边宽度差 0 才算命中。
//   候选池仍是整个 size.* 族（含 size.icon.* 这类具名变量），不只是数值阶梯（ruling P2-R4）。
//   size.width/size.height（节点宽高）仍然不计入覆盖率——阶段方案 §3 的决定只针对宽高：它们是
//   布局结果，不是设计变量取值。
// - 渐变自成一类（`gradient`，fix round 1 起不再并入颜色）：共享接口 C 的 byCategory 现在有
//   color/gradient/typography/spacing/radius/stroke/shadow/opacity/blur 九个键。
// - 原始值（tier: 'primitive'）、`app` 层级、已弃用（`deprecated` 存在）的变量不参与比对
//   （ruling P2-R2；`app`/`deprecated` 字段由阶段 2 任务 4 加，这里提前做前向兼容）。
// - 归属（credit，final-fix-C C2/ruling P2-R9）：颜色按 census 记录的属性角色（fill/stroke/text）
//   优先命中角色匹配的语义变量（`color.text.*` 对应 text、`color.border.*` 对应 stroke、其余
//   语义颜色变量默认对应 fill），角色信息缺失或没有角色匹配的候选时退回任意语义变量；语义变量
//   始终优先于组件层变量。组件层变量（tier: 'component'）只有当这条取值的出处（census 的
//   samples，最多 5 条代表性样本）经 `census/proxy/config.json` 的 componentMap 映射到与该
//   变量同名的组件时才能被归属——出处不在 componentMap 里（未映射）时组件层变量整批不参与比对，
//   只能命中语义变量或判未覆盖，避免像 #FF4D4F 出自「商品图标签-单」却被记到 title-tag 组件
//   变量头上这种跨组件误记（架构方案 §4.1：组件值只能被对应组件使用）。同一比对结果里所有并列
//   的候选变量都列进 `tokens[]`（`token` 字段保留、等于 `tokens[0]`，向后兼容）。
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { latestDecisionsById, loadDecisions, type Decision } from '@ddmc-ds/governance'
import { loadTokenManifest, type TokenEntry, type TokenManifest } from '@ddmc-ds/tokens/manifest'
import { alphaWithin } from './cluster.js'
import { colorKey, colorValue, deltaEHex, parseColorToken, round2 } from './color.js'
import { shadowKey } from './extract/effects.js'
import { gradientKey } from './extract/paint.js'
import { readJsonFile } from './json-file.js'
import { renderCoverageMarkdown, type CoverageMdContext } from './report-coverage.js'
import type { NumericRule, SnapRules } from './rules.js'
import { ratio } from './snap.js'
import type {
  ColorValue, GradientValue, ScaleGroup, ShadowValue, SkippedStat, SourceRef, TypographyValue, ValueStat,
} from './types.js'

const EPS = 1e-9

// ── 设计变量清单：改用 @ddmc-ds/tokens/manifest 的唯一定义（阶段 2 任务 4 需求 4） ──────────
// 此前这里按需复制了一份 TokenEntry/TokenManifest 形状与一个不做校验的 loadTokenManifest，
// tier/deprecated 用 string/可选字段手动做「前向兼容」；现在改成直接用共享的类型与校验过的
// loadTokenManifest，tier 已经是真正的 'primitive' | 'semantic' | 'component' | 'app' 枚举，
// deprecated/modes 也是共享接口 D 里定义好的形状，不用再自己猜。继续原样导出这两个类型与
// loadTokenManifest，本文件其余代码与 test/coverage.test.ts 都不用跟着改导入路径。
export type { TokenEntry, TokenManifest }
export { loadTokenManifest }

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
// 阶段 3 任务 4 需求 3：解析委托给 color.js 的唯一实现 parseColorToken（三处颜色解析合并为一处），
// 这里只做「取不到合法颜色时报中文错误」这层薄适配——tokens.json 里的颜色永远来自 build.ts 自己
// 生成的 #RRGGBB（toHex 的输出，6 位大写十六进制）或字面量 rgba()/rgb()，parseColorToken 支持的
// 3/8 位十六进制、var()、具名颜色等写法从不会真的出现在这里，多支持这些写法不改变本函数的实际
// 输出（tools/figma/test/coverage.test.ts 零改动全部通过是证据）。
export function parseCssColor(value: string): ColorValue {
  const parsed = parseColorToken(value)
  if (!parsed) throw new Error(`无法识别的颜色取值（应为 #RRGGBB 或 rgb()/rgba()）：${value}`)
  return colorValue(parsed.color)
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
// 命中的变量路径（可能不止一条，见 tokens）、与目标的差距 ─────────────────
interface Candidate<T> { path: string; value: T }
interface Verdict { status: 'exact' | 'snapped' | null; tokens?: string[]; distance?: number }
const NO_MATCH: Verdict = { status: null }

// ── 归属（credit，final-fix-C C2/ruling P2-R9）─────────────────────────
// 语义变量始终优先于组件层变量；颜色额外按角色（fill/stroke/text）细分优先级。
// tiers 按优先级从高到低排列，调用方在第一个「有命中」的档位停下——同一档位内可能有多个并列候选
// （tokens[] 全部列出），不同档位不比较谁的差距更小，只看谁先有命中（简报明确的偏好顺序，而不是
// 「全局找差距最小」）。
type ColorRole = 'text' | 'fill' | 'stroke'

/** census 记录的属性角色（Occurrence.prop，见 ValueStat.props 的键）→ 颜色角色；未识别的 prop
 * （如 effect、cornerRadius 混进同一个 ValueStat 的极端情况）不贡献任何角色 */
const PROP_TO_COLOR_ROLE: Record<string, ColorRole> = { text: 'text', fill: 'fill', stroke: 'stroke', border: 'stroke' }

function colorRolesFromProps(props: Record<string, number>): Set<ColorRole> {
  const roles = new Set<ColorRole>()
  for (const p of Object.keys(props)) {
    const r = PROP_TO_COLOR_ROLE[p]
    if (r) roles.add(r)
  }
  return roles
}

/** 语义颜色变量路径 → 角色：`color.text.*` 对应 text、`color.border.*` 对应 stroke，其余（`color.bg.*`
 * 及任何其它语义颜色，如 `color.brand.*`、功能色）默认对应 fill——简报原文「text → color.text.*，
 * fill → color.bg.* 或 color.*，stroke → color.border.*」，fill 是除 text/border 外的兜底桶 */
function semanticColorRole(path: string): ColorRole {
  if (path.startsWith('color.text.')) return 'text'
  if (path.startsWith('color.border.')) return 'stroke'
  return 'fill'
}

/**
 * final-fix-C（C2）：从取值的出处（samples，最多 5 条代表性样本）推出「这条取值可能属于哪些组件」——
 * ddds 来源的 frameName 是相对文件路径（如 `src/components/商品图标签-单/商品图标签-单.tsx`），取
 * `src/components/` 或 `src/blocks/` 之后的第一段目录名；设计上下文（dc）来源的 frameName 本身就是
 * 屏的中文名。两种名字都通过 componentMap（census/proxy/config.json）映射到设计变量的组件 kebab
 * 名；不在 componentMap 里（未映射）的样本不贡献任何组件——整条取值的组件层候选因此可能是空集，
 * 这时组件层变量整批不参与比对（简报「unmapped sources → semantic only」）。
 */
const DDDS_DIR_RE = /^src\/(?:components|blocks)\/([^/]+)\//

/**
 * final-fix-D（D5）：componentMap 的值现在允许是字符串（一对一，原样式）或字符串数组（一对多）——
 * 同一个 ddds 目录/设计上下文根屏可能被拆分成好几个组件层设计变量文件（如「评价区」既对应
 * review-area 又对应 member-badge），取值出处映射到其中任意一个都应该参与该组件的比对。
 */
export type ComponentMapValue = string | string[]

function componentNamesOf(mapped: ComponentMapValue | undefined): string[] {
  if (!mapped) return []
  return Array.isArray(mapped) ? mapped : [mapped]
}

function sourceComponentNames(samples: SourceRef[], componentMap: Record<string, ComponentMapValue>): Set<string> {
  const names = new Set<string>()
  for (const ref of samples) {
    const raw = ref.frameName
    if (!raw) continue
    const ddds = DDDS_DIR_RE.exec(raw)
    const key = ddds ? ddds[1]! : raw
    for (const kebab of componentNamesOf(componentMap[key])) names.add(kebab)
  }
  return names
}

/** 把候选按「同值/同差距」分组取出并列的那一组：candidates 已经是某个档位内的池子，diffOf 返回
 * 排序用的差距（越小越好），filterOk 先过滤掉根本不合格的候选（如字号/字重不符、透明度差太远） */
function bestGroup<T>(candidates: Candidate<T>[], diffOf: (c: Candidate<T>) => number | null): { paths: string[]; diff: number } | null {
  let best: number | null = null
  let paths: string[] = []
  for (const c of candidates) {
    const d = diffOf(c)
    if (d === null) continue
    if (best === null || d < best) {
      best = d
      paths = [c.path]
    } else if (d === best) {
      paths.push(c.path)
    }
  }
  return best === null ? null : { paths, diff: best }
}

/**
 * 阶段 3 任务 4 需求 1：一条渐变取值的全部色标（含透明度）是否完全同色——这种"伪渐变"视觉与语义上
 * 就是纯色，只是 ddds/设计上下文源码里为了跟另一层渐变用 CSS 逗号语法叠加在同一个 background 上，
 * 才字面上写成了两个（或更多）色标位置不同、颜色相同的渐变。是就返回这个纯色（供退回按颜色比对），
 * 不是（真正的多色渐变）返回 null。 */
function soleColorOfGradient(v: GradientValue): ColorValue | null {
  const first = v.stops[0]?.color
  if (!first) return null
  return v.stops.every((s) => s.color.hex === first.hex && s.color.alpha === first.alpha) ? first : null
}

function matchColorTiered(v: ColorValue, tiers: Candidate<ColorValue>[][], rules: SnapRules): Verdict {
  const targetKey = colorKey(v)
  for (const tier of tiers) {
    const exact = tier.filter((c) => colorKey(c.value) === targetKey).map((c) => c.path)
    if (exact.length > 0) return { status: 'exact', tokens: exact, distance: 0 }
  }
  for (const tier of tiers) {
    const group = bestGroup(tier, (c) => (alphaWithin(c.value.alpha, v.alpha, rules.rules.color.alphaTolerance) ? deltaEHex(c.value.hex, v.hex) : null))
    if (group && group.diff < rules.rules.color.max) return { status: 'snapped', tokens: group.paths, distance: round2(group.diff) }
  }
  return NO_MATCH
}

/** 字距容差：简报明确要求 ±0.01（变量没有 letterSpacing 字段时按 0 算，见 tokenTypographyValue） */
const LETTER_SPACING_TOLERANCE = 0.01

/** 变量字族允许写成 CSS 后备栈（如 "DdmcSans, 'PingFang SC', sans-serif"），只取第一个、去掉可能
 * 包着的引号，与 census 的单一字族比较 */
function firstFamily(stack: string): string {
  return stack.split(',')[0]!.trim().replace(/^['"]|['"]$/g, '')
}

/** census 字族为 'unknown' 时是通配符（Figma 没解析出字族，或普查来源不带字族信息），与任何变量
 * 字族都算一致；否则要求与变量字族栈的第一个字族完全相等 */
function familyCompatible(censusFamily: string, tokenFamilyStack: string): boolean {
  return censusFamily === 'unknown' || firstFamily(tokenFamilyStack) === censusFamily
}

/** 字号、字重要求完全相等；字族按 familyCompatible 比较；字距在 ±0.01 容差内；只有行高允许
 * snap-rules.lineHeight 的差 */
function typographyCandidatesFilter(v: TypographyValue, candidates: Candidate<TypographyValue>[]): Candidate<TypographyValue>[] {
  return candidates.filter((c) => {
    if (c.value.fontSize !== v.fontSize || c.value.fontWeight !== v.fontWeight) return false
    if (c.value.lineHeight === 'auto') return false
    if (!familyCompatible(v.fontFamily, c.value.fontFamily)) return false
    if (Math.abs(c.value.letterSpacing - v.letterSpacing) > LETTER_SPACING_TOLERANCE + EPS) return false
    return true
  })
}

function matchTypographyTiered(v: TypographyValue, tiers: Candidate<TypographyValue>[][], rules: SnapRules): Verdict {
  if (v.lineHeight === 'auto') return NO_MATCH // 清单里的行高都是具体像素值，auto 永远无法比较
  const targetLineHeight = v.lineHeight // 提成 const 局部变量：闭包里窄化后的类型才会稳定保留
  for (const tier of tiers) {
    const filtered = typographyCandidatesFilter(v, tier)
    const exact = filtered.filter((c) => c.value.lineHeight === targetLineHeight).map((c) => c.path)
    if (exact.length > 0) return { status: 'exact', tokens: exact, distance: 0 }
  }
  const rule = rules.rules.lineHeight
  for (const tier of tiers) {
    const filtered = typographyCandidatesFilter(v, tier)
    const group = bestGroup(filtered, (c) => round2(Math.abs((c.value.lineHeight as number) - targetLineHeight)))
    if (group && rule.mode === 'abs' && group.diff <= rule.max + EPS) return { status: 'snapped', tokens: group.paths, distance: group.diff }
  }
  return NO_MATCH
}

/**
 * 数值类比对（间距/圆角/描边宽度/透明度/模糊）：分档版本，语义阶梯优先于组件层（同
 * matchColorTiered/matchTypographyTiered/matchExactKeyTiered 的既定分档结构——每个档位都完整走一遍
 * exact 再走一遍 snapped，先有命中的档位赢，不同档位不比较谁的差距更小）。
 *
 * 阶段 3 任务 4 需求 1：间距/圆角/透明度新增组件层候选档位（一次性 dimension/number 组件值，按
 * componentMap 归属限定），替代例外 exception.component-scoped-values-outside-category-matching；
 * 描边宽度/模糊仍然只传语义阶梯这一个档位（tiers 长度为 1），行为与原 matchNumeric 完全一致
 * （单档时，"每个档位都走一遍 exact 再走一遍 snapped" 退化成原来的"先看 diff 是否为 0，否则按
 * 容差归并"，见本文件 tools/figma/test/coverage.test.ts 全量测试零改动通过的验证）。
 */
function matchNumericTiered(v: number, tiers: Candidate<number>[][], rule: NumericRule): Verdict {
  for (const tier of tiers) {
    const exact = tier.filter((c) => round2(Math.abs(c.value - v)) === 0).map((c) => c.path)
    if (exact.length > 0) return { status: 'exact', tokens: exact, distance: 0 }
  }
  for (const tier of tiers) {
    const group = bestGroup(tier, (c) => round2(Math.abs(c.value - v)))
    if (group && rule.mode === 'abs' && group.diff <= rule.max + EPS) return { status: 'snapped', tokens: group.paths, distance: group.diff }
  }
  return NO_MATCH
}

/** 阴影、渐变：规范化字符串精确比对，没有归并档；语义变量优先于组件层变量（同 matchColorTiered 的分档） */
function matchExactKeyTiered(key: string, tiers: Candidate<string>[][]): Verdict {
  for (const tier of tiers) {
    const hits = tier.filter((c) => c.value === key).map((c) => c.path)
    if (hits.length > 0) return { status: 'exact', tokens: hits, distance: 0 }
  }
  return NO_MATCH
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
  /** 命中或归并到的设计变量路径；等于 tokens[0]；例外与未覆盖没有这个字段（向后兼容既有读者，
   * 新读者应该看 tokens） */
  token?: string
  /** final-fix-C（C2）：与 token 并列的全部候选变量路径（同一优先档位内取值/差距都相同的变量，
   * 比如多个变量恰好取相同的颜色/像素值）；例外与未覆盖没有这个字段 */
  tokens?: string[]
  /** 颜色 ΔE2000 或尺寸差（px）；精确命中为 0，例外/未覆盖没有这个字段 */
  distance?: number
  samples: CoverageValueSample[]
}

/** final-fix-C（C3，I5 data）：已覆盖出现次数按「凭什么覆盖」拆分——语义变量、阶段 1 就已经存在的
 * 组件层变量、阶段 2 新增（含还没落地组件实现的「未来组件」）的组件层变量、已登记例外。四档之和
 * 等于 total.covered。一条取值有多个并列候选（tokens 长度 > 1）时按 tokens[0]（即 token）归类——
 * 同一档位内的并列候选理论上都属于同一大类（语义或组件），只在「具体哪个组件」上可能不同，用
 * 首选项归类不影响语义/组件层这个大类的统计。 */
export interface CoverageByTier {
  semantic: number
  componentPhase1: number
  componentPhase2: number
  exception: number
}

export interface CoverageReport {
  generatedAt: string
  census: string
  total: CoverageStat
  byCategory: Record<CoverageCategory, CoverageStat>
  byTier: CoverageByTier
  /** final-fix-C（C3）：排除「阶段 2 新增组件层变量」credit 的出现次数后的覆盖率——组件层变量是
   * 本阶段才出现的归属层级，这个数字回答「如果不算这批还没经过组件层实现验证的变量，覆盖率还有
   * 多少」，比总覆盖率更保守、更接近语义变量+已经用了一整个阶段的旧组件变量能覆盖到的比例 */
  coverageWithoutPhase2Components: number
  values: CoverageValue[]
}

function toSample(ref: SourceRef): CoverageValueSample {
  const frameLabel = ref.frameName ?? ref.pageName
  return { source: ref.pageName, ref: `${frameLabel} / ${ref.nodeName}（${ref.nodeId}）` }
}

const zeroStat = (): CoverageStat => ({ occurrences: 0, covered: 0, ratio: 1 })

/** final-fix-D（D5）：SkippedStat.group → CoverageCategory，与主循环 switch 的分类方式一一对应；
 * size.width/size.height/smoothing 不计入覆盖率（与主循环的 continue 分支一致），返回 null */
function categoryForSkippedGroup(group: ScaleGroup): CoverageCategory | null {
  switch (group) {
    case 'size.width':
    case 'size.height':
    case 'smoothing':
      return null
    case 'size.strokeWeight':
      return 'stroke'
    default:
      return group
  }
}

/**
 * final-fix-C（C3，I5 data）：「组件层变量在阶段 2 之前是否已经存在」——按显式清单判定，清单取自
 * 阶段 1 验收记录定稿那次提交（`git show 44e691b:packages/tokens/src/component`，commit
 * 44e691b 是 docs/superpowers/reports/2026-09-25-phase1-acceptance.md 最后一次改动落地的提交）
 * 里 packages/tokens/src/component/ 下已有的文件名，去掉 docs/viewer（那两个是文档站/查看器
 * 自用的 app 层级变量，阶段 2 才移出 component/ 目录，本来就不算「组件」，isUsable 也已经把
 * tier: 'app' 排除在比对之外）。选这个方法而不是给每个变量加 since/provenance 字段：不用改
 * 设计变量清单的 schema（共享接口 D 没有为此新增字段的诉求），阶段 1 之后新出现的组件层文件
 * 一律落入 componentPhase2（含「未来组件」——阶段 2 只新增设计变量、组件实现留给阶段 3，所以
 * 阶段 2 新增的组件层变量目前全部都还没有对应的真实组件代码）。
 */
const PHASE1_COMPONENTS = new Set([
  'add-to-cart-bar', 'button', 'cell', 'coupon-card', 'home-indicator', 'mind-belt', 'nav-bar',
  'price-estimate', 'product-gallery', 'product-summary', 'promo-bar', 'service-bar', 'sheet',
  'status-bar', 'tag', 'title-tag',
])

type CoverageTierKey = keyof CoverageByTier

function tierBucketFor(status: CoverageStatus, creditedToken: TokenEntry | undefined): CoverageTierKey | null {
  if (status === 'exception') return 'exception'
  if ((status !== 'exact' && status !== 'snapped') || !creditedToken) return null
  if (creditedToken.tier === 'semantic') return 'semantic'
  if (creditedToken.tier === 'component') return PHASE1_COMPONENTS.has(topSegment(creditedToken.path)) ? 'componentPhase1' : 'componentPhase2'
  return null
}

export interface BuildCoverageInput {
  census: string
  values: ValueStat[]
  manifest: TokenManifest
  /** dist/figma/composite.json 的内容，用于取渐变角度 */
  figmaComposite: unknown
  /** 已接受的例外，键为 `${group}|${key}`（见 acceptedExceptionKeysFrom） */
  exceptionKeys: Set<string>
  rules: SnapRules
  /** final-fix-C（C2）：ddds 组件/楼层目录名、设计上下文根屏中文名 → 设计变量组件 kebab 名
   *（census/proxy/config.json 的 componentMap）；不传视为空表——这时组件层变量整批不参与比对，
   * 只能命中语义变量（与「未映射来源」的处理方式一致），已有调用方（测试）不用为此改动。
   * final-fix-D（D5）：值现在允许是字符串数组（一对多），见 ComponentMapValue。 */
  componentMap?: Record<string, ComponentMapValue>
  /** final-fix-D（D5）：扫描阶段就无法解析、从未进入 values 的取值（目前只有渐变，见
   * sources.json 的同名字段）；计入对应类别的覆盖率分母，按未覆盖列进 values */
  skipped?: SkippedStat[]
  generatedAt?: string
}

export function buildCoverageReport(input: BuildCoverageInput): CoverageReport {
  const { values, manifest, figmaComposite, exceptionKeys, rules, componentMap = {} } = input
  const usable = manifest.tokens.filter(isUsable)
  const tokenByPath = new Map(usable.map((t) => [t.path, t]))

  const isSemantic = (t: TokenEntry): boolean => t.tier === 'semantic'
  const isComponent = (t: TokenEntry): boolean => t.tier === 'component'

  const colorAll = usable.filter((t) => t.type === 'color').map((t) => ({ path: t.path, value: parseCssColor(t.value as string) }))
  const colorSemantic: Candidate<ColorValue>[] = colorAll.filter((c) => isSemantic(tokenByPath.get(c.path)!))
  const colorComponent: Candidate<ColorValue>[] = colorAll.filter((c) => isComponent(tokenByPath.get(c.path)!))

  const typographyAll = usable.filter((t) => t.type === 'typography').map((t) => ({ path: t.path, value: tokenTypographyValue(t) }))
  const typographySemantic: Candidate<TypographyValue>[] = typographyAll.filter((c) => isSemantic(tokenByPath.get(c.path)!))
  const typographyComponent: Candidate<TypographyValue>[] = typographyAll.filter((c) => isComponent(tokenByPath.get(c.path)!))

  const shadowAll = usable.filter((t) => t.type === 'shadow').map((t) => ({ path: t.path, value: tokenShadowKey(t) }))
  const shadowSemantic: Candidate<string>[] = shadowAll.filter((c) => isSemantic(tokenByPath.get(c.path)!))
  const shadowComponent: Candidate<string>[] = shadowAll.filter((c) => isComponent(tokenByPath.get(c.path)!))

  const gradientAll = usable
    .filter((t) => t.type === 'gradient')
    .map((t) => ({ path: t.path, value: tokenGradientKey(t, lookupGradientAngle(figmaComposite, t.path)) }))
  const gradientSemantic: Candidate<string>[] = gradientAll.filter((c) => isSemantic(tokenByPath.get(c.path)!))
  const gradientComponent: Candidate<string>[] = gradientAll.filter((c) => isComponent(tokenByPath.get(c.path)!))

  const spacingTokens: Candidate<number>[] = usable.filter((t) => t.type === 'dimension' && topSegment(t.path) === 'space').map((t) => ({ path: t.path, value: parsePx(t.value, t.path) }))
  const radiusTokens: Candidate<number>[] = usable.filter((t) => t.type === 'dimension' && topSegment(t.path) === 'radius').map((t) => ({ path: t.path, value: parsePx(t.value, t.path) }))
  const blurTokens: Candidate<number>[] = usable.filter((t) => t.type === 'dimension' && topSegment(t.path) === 'blur').map((t) => ({ path: t.path, value: parsePx(t.value, t.path) }))
  const opacityTokens: Candidate<number>[] = usable.filter((t) => t.type === 'number' && topSegment(t.path) === 'opacity').map((t) => ({ path: t.path, value: tokenNumberValue(t) }))
  // 阶段 3 任务 4 需求 1：间距/圆角/透明度的组件层候选——组件专有的一次性 dimension/number 取值
  // （路径首段是组件 kebab 名，不是 space/radius/opacity），按这条取值的出处限定（componentMap），
  // 替代例外 exception.component-scoped-values-outside-category-matching。不区分"这个 dimension
  // 变量原本是间距还是圆角"（DTCG 的 $type: dimension 本身不区分，与组件层颜色/文字/阴影/渐变按
  // $type 分类是同一件事——只有语义层才靠固定的顶层路径段 space.*/radius.*/blur.* 区分含义），
  // 间距/圆角两个类别共用同一份组件层候选池，靠"这条取值来自 componentMap 归属到的哪个组件"
  // 加上精确数值比对本身来避免误判，不会因为共用候选池而混淆（真实场景里一个组件不会同时有
  // 数值相同的间距值和圆角值需要区分）。
  const dimensionComponent: Candidate<number>[] = usable.filter((t) => t.type === 'dimension' && isComponent(t)).map((t) => ({ path: t.path, value: parsePx(t.value, t.path) }))
  const numberComponent: Candidate<number>[] = usable.filter((t) => t.type === 'number' && isComponent(t)).map((t) => ({ path: t.path, value: tokenNumberValue(t) }))
  // fix round 1（ruling P2-R4）：描边宽度按 size.* 的全部 dimension 变量比对（既有数值阶梯
  // size.0-5/size.1/…，也有 size.icon.24 这类具名变量），不再排除在覆盖率之外。size.* 家族全部
  // 是语义/原始层，架构上不存在组件层的 size.* 变量（组件层变量的路径首段永远是组件 kebab 名，
  // 不会是 size），不需要像颜色/文字/阴影/渐变那样分档。
  const strokeTokens: Candidate<number>[] = usable.filter((t) => t.type === 'dimension' && topSegment(t.path) === 'size').map((t) => ({ path: t.path, value: parsePx(t.value, t.path) }))

  const byCategory: Record<CoverageCategory, CoverageStat> = {
    color: zeroStat(), gradient: zeroStat(), typography: zeroStat(), spacing: zeroStat(), radius: zeroStat(),
    stroke: zeroStat(), shadow: zeroStat(), opacity: zeroStat(), blur: zeroStat(),
  }
  const byTier: CoverageByTier = { semantic: 0, componentPhase1: 0, componentPhase2: 0, exception: 0 }
  const outputValues: CoverageValue[] = []

  for (const stat of values) {
    let category: CoverageCategory
    let verdict: Verdict
    // 组件层候选按这条取值的出处限定（final-fix-C C2）：出处经 componentMap 映射不到任何组件时，
    // allowedComponents 是空集，下面几个 .filter(...) 天然得到空数组——组件层变量整批不参与比对。
    const allowedComponents = sourceComponentNames(stat.samples, componentMap)
    switch (stat.group) {
      // size.width/size.height（节点宽高）、smoothing（圆角平滑度，设计上下文不含这个字段，
      // 真实普查数据目前也不会出现这个分组）：本命令不计入覆盖率，直接跳过这条取值。
      case 'size.width':
      case 'size.height':
      case 'smoothing':
        continue
      case 'color': {
        category = 'color'
        const roles = colorRolesFromProps(stat.props)
        const roleTier = colorSemantic.filter((c) => roles.has(semanticColorRole(c.path)))
        const componentTier = colorComponent.filter((c) => allowedComponents.has(topSegment(c.path)))
        verdict = matchColorTiered(stat.value as ColorValue, [roleTier, colorSemantic, componentTier], rules)
        break
      }
      case 'gradient': {
        category = 'gradient'
        const componentTier = gradientComponent.filter((c) => allowedComponents.has(topSegment(c.path)))
        verdict = matchExactKeyTiered(stat.key, [gradientSemantic, componentTier])
        // 阶段 3 任务 4 需求 1：gradient-key 精确比对失败时，如果这条渐变取值全部色标同色（本质
        // 是纯色，只是 ddds/设计上下文里为了跟另一层渐变用逗号语法叠加而写成了渐变），退回按该
        // 纯色的颜色比对——复用颜色比对已有的角色优先 + componentMap 归属逻辑，不新写一套。替代
        // 例外 exception.component-scoped-values-outside-category-matching 里的 3 条渐变值
        // （对应的组件层变量已经在 final-fix A4 改成 $type: color，不再是 $type: gradient）。
        if (verdict.status === null) {
          const solid = soleColorOfGradient(stat.value as GradientValue)
          if (solid) {
            const roles = colorRolesFromProps(stat.props)
            const roleTier = colorSemantic.filter((c) => roles.has(semanticColorRole(c.path)))
            const colorComponentTier = colorComponent.filter((c) => allowedComponents.has(topSegment(c.path)))
            verdict = matchColorTiered(solid, [roleTier, colorSemantic, colorComponentTier], rules)
          }
        }
        break
      }
      case 'size.strokeWeight':
        category = 'stroke'
        // fix round 2（final-fix-C C1）：strokeWeight 是 snap-rules.json 里单独一档的 exact 模式，
        // 不再借用 size 的 ≤1px 归并（阶段方案 §3、共享 rules.strokeWeight）。单档调用，行为与
        // 原 matchNumeric 一致（阶段 3 任务 4 需求 1 明确只widen 间距/圆角/透明度/渐变四类，不含
        // 描边宽度——size.* 家族架构上没有组件层变量，见上面 strokeTokens 定义处注释）。
        verdict = matchNumericTiered(stat.value as number, [strokeTokens], rules.rules.strokeWeight)
        break
      case 'typography': {
        category = 'typography'
        const componentTier = typographyComponent.filter((c) => allowedComponents.has(topSegment(c.path)))
        verdict = matchTypographyTiered(stat.value as TypographyValue, [typographySemantic, componentTier], rules)
        break
      }
      case 'spacing': {
        category = 'spacing'
        const componentTier = dimensionComponent.filter((c) => allowedComponents.has(topSegment(c.path)))
        verdict = matchNumericTiered(stat.value as number, [spacingTokens, componentTier], rules.rules.spacing)
        break
      }
      case 'radius': {
        category = 'radius'
        const componentTier = dimensionComponent.filter((c) => allowedComponents.has(topSegment(c.path)))
        verdict = matchNumericTiered(stat.value as number, [radiusTokens, componentTier], rules.rules.radius)
        break
      }
      case 'shadow': {
        category = 'shadow'
        const componentTier = shadowComponent.filter((c) => allowedComponents.has(topSegment(c.path)))
        verdict = matchExactKeyTiered(stat.key, [shadowSemantic, componentTier])
        break
      }
      case 'opacity': {
        category = 'opacity'
        const componentTier = numberComponent.filter((c) => allowedComponents.has(topSegment(c.path)))
        verdict = matchNumericTiered(stat.value as number, [opacityTokens, componentTier], OPACITY_RULE)
        break
      }
      case 'blur':
        category = 'blur'
        // 阶段 3 任务 4 需求 1 不含模糊类别（任务简报明确列的是"间距、圆角、透明度、渐变"），
        // 单档调用，行为与原 matchNumeric 一致。
        verdict = matchNumericTiered(stat.value as number, [blurTokens], rules.rules.blur)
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

    const tier = tierBucketFor(status, verdict.tokens?.[0] !== undefined ? tokenByPath.get(verdict.tokens[0]) : undefined)
    if (tier) byTier[tier] += stat.count

    outputValues.push({
      group: stat.group,
      key: stat.key,
      count: stat.count,
      status,
      ...(verdict.tokens !== undefined && verdict.tokens.length > 0 ? { token: verdict.tokens[0], tokens: verdict.tokens } : {}),
      ...(verdict.distance !== undefined ? { distance: verdict.distance } : {}),
      samples: stat.samples.map(toSample),
    })
  }

  // final-fix-D（D5）：扫描阶段就跳过、从未进入 values 的取值——计入对应类别的分母（永远不算
  // covered，status 固定 uncovered），不贡献任何 tier（tierBucketFor 只处理 exact/snapped/exception）。
  for (const sk of input.skipped ?? []) {
    const category = categoryForSkippedGroup(sk.group)
    if (!category) continue // size.width/size.height/smoothing：与未跳过的取值一样不计入覆盖率
    byCategory[category].occurrences += sk.count
    outputValues.push({
      group: sk.group,
      key: `已跳过：${sk.reason}`,
      count: sk.count,
      status: 'uncovered',
      samples: sk.samples.map(toSample),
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
    byTier,
    coverageWithoutPhase2Components: ratio(totalCovered - byTier.componentPhase2, totalOccurrences),
    values: outputValues,
  }
}

// ── 例外：governance/decisions/phase-*.json 中 kind: 'exception'、status: 'accepted' 的决定 ──
// final-fix-C（C4，I6）：只看每个 id 最新（文件里最后）一条决定——一条例外被后续决定推翻（比如
// 设计负责人追认时改判 rejected，或本任务用 resolve 的委托路径推翻自己代为决定的例外）后，旧的
// accepted 不能继续被当作生效例外，否则覆盖率会把已经推翻的例外仍然算作已覆盖。
export function acceptedExceptionKeysFrom(decisions: Decision[]): Set<string> {
  const keys = new Set<string>()
  for (const d of latestDecisionsById(decisions).values()) {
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
// 3. 日期相同且都有后缀（如两次代理普查 -proxy、-proxy-2）时，按后缀里数字大小降序（数字越大
//    越新），不是按字典序——控制者说明（controller notes）指出字典序会让 '-proxy-10' 排在
//    '-proxy-9' 前面（'1' < '9'），与 run.ts 的 pickCensusDir 用 -2/-3… 处理同目录冲突时
//    「数字越大越新」的约定不一致。后缀里没有数字（如 '-proxy' 本身，相当于隐含的第 1 份）与
//    带数字的比较时，按 1 处理。前缀（数字之前的部分）不同时说明不是同一批次的编号序列，退回
//    字典序（如 '-proxy' 与假设的 '-rest' 这种不同来源的后缀，彼此没有大小关系可言）。
interface ParsedCensusDirName { name: string; date: string; suffix: string }

function parseCensusDirName(name: string): ParsedCensusDirName | null {
  const m = /^(\d{4}-\d{2}-\d{2})(-.*)?$/.exec(name)
  return m ? { name, date: m[1]!, suffix: m[2] ?? '' } : null
}

/** 后缀里的「前缀 + 末尾数字」，如 '-proxy-10' → { base: '-proxy', n: 10 }；没有末尾数字的
 * （如 '-proxy'）视为 n=1（与 run.ts pickCensusDir 里「无编号即第一份，从 -2 开始编号」的约定一致） */
function parseSuffixOrdinal(suffix: string): { base: string; n: number } {
  const m = /^(.*)-(\d+)$/.exec(suffix)
  return m ? { base: m[1]!, n: Number(m[2]) } : { base: suffix, n: 1 }
}

/** 降序比较两个后缀：同一编号序列（前缀相同）按数字大小，数字大的排前面；前缀不同退回字典序降序 */
export function compareCensusSuffixDesc(a: string, b: string): number {
  const pa = parseSuffixOrdinal(a)
  const pb = parseSuffixOrdinal(b)
  if (pa.base === pb.base) return pb.n - pa.n
  return a < b ? 1 : a > b ? -1 : 0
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
    return compareCensusSuffixDesc(a.suffix, b.suffix)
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

interface SourcesJson {
  sources?: CoverageMdContext['sources']
  /** final-fix-D（D5，接口 B 最小扩展）：扫描阶段就跳过、从未进入 values.json 的取值 */
  skipped?: SkippedStat[]
}
interface ProxyConfigJson { componentMap?: unknown }

/**
 * final-fix-C（C2）：census/proxy/config.json 的 componentMap 字段——ddds 组件/楼层目录名、设计
 * 上下文根屏中文名 → 设计变量组件 kebab 名。文件不存在、没有这个字段、或字段本身不是「字符串到
 * 字符串」的映射时都返回空表（不报错）：componentMap 是本命令新增的可选字段，旧的 config.json
 * （只有 dddsRoot/include/exclude，供 census proxy 扫描用）没有它也该继续正常工作，只是组件层
 * 变量整批不参与比对（与「取值出处未映射」的效果一致）。
 */
/**
 * final-fix-D（D5）：值现在允许是字符串（一对一）或字符串数组（一对多，见 ComponentMapValue）；
 * 两种形状都不是就整条丢弃（旧规则：只接受非空字符串）。
 */
export function loadComponentMap(root: string): Record<string, ComponentMapValue> {
  const configPath = join(root, 'census', 'proxy', 'config.json')
  if (!existsSync(configPath)) return {}
  let raw: ProxyConfigJson
  try {
    raw = JSON.parse(readFileSync(configPath, 'utf8')) as ProxyConfigJson
  } catch {
    return {}
  }
  const map = raw.componentMap
  if (!map || typeof map !== 'object') return {}
  const out: Record<string, ComponentMapValue> = {}
  for (const [k, v] of Object.entries(map)) {
    if (typeof v === 'string' && v.length > 0) {
      out[k] = v
    } else if (Array.isArray(v)) {
      const names = v.filter((x): x is string => typeof x === 'string' && x.length > 0)
      if (names.length > 0) out[k] = names
    }
  }
  return out
}

export function runCoverage(o: RunCoverageOptions): RunCoverageOutcome {
  const valuesPath = join(o.censusDir, 'values.json')
  if (!existsSync(valuesPath)) throw new Error(`普查目录缺少 values.json：${valuesPath}`)
  const values = readJsonFile<ValueStat[]>(valuesPath, '普查取值')

  const manifest = loadTokenManifest(join(o.root, 'packages/tokens/dist/tokens.json'))
  const figmaComposite = loadFigmaComposite(join(o.root, 'packages/tokens/dist/figma/composite.json'))
  const exceptionKeys = loadAcceptedExceptionKeys(o.root)
  const componentMap = loadComponentMap(o.root)

  const sourcesPath = join(o.censusDir, 'sources.json')
  const sourcesJson = existsSync(sourcesPath) ? readJsonFile<SourcesJson>(sourcesPath, '普查来源') : {}

  const report = buildCoverageReport({
    census: o.censusName, values, manifest, figmaComposite, exceptionKeys, rules: o.rules, componentMap,
    skipped: sourcesJson.skipped,
  })

  const sources = sourcesJson.sources ?? []
  const dcDir = join(o.root, 'census', 'proxy', 'dc')
  const dcFileCount = existsSync(dcDir) ? readdirSync(dcDir).filter((f) => f.endsWith('.txt')).length : undefined

  writeFileSync(join(o.censusDir, 'coverage.json'), `${JSON.stringify(report, null, 2)}\n`)
  writeFileSync(join(o.censusDir, 'coverage.md'), renderCoverageMarkdown(report, { sources, dcFileCount }))
  o.log(`覆盖率报告已写入：${join(o.censusDir, 'coverage.json')}、${join(o.censusDir, 'coverage.md')}`)

  return { outDir: o.censusDir, report }
}
