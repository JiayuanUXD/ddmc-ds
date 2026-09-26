import { existsSync, readdirSync, readFileSync, type Dirent } from 'node:fs'
import { extname, join, relative, sep } from 'node:path'
import ts from 'typescript'
import { colorKey, colorValue, parseColorToken, round2 } from '../color.js'
import { shadowKey } from '../extract/effects.js'
import { gradientAngle, gradientKey } from '../extract/paint.js'
import { toTypography, typographyKey } from '../extract/text.js'
import type { Category, FigmaColor, FigmaPaint, FigmaTypeStyle, GradientValue, Occurrence, ShadowValue, SourceRef } from '../types.js'
import { anglesToHandles, EMPTY_FONT_CTX, normalizeAngle, parseFontToken, parsePx, splitTopLevel, type FontCtx } from './design-context.js'

/** 中文提示：省略角度、或写法本身无法识别的渐变，跳过前打一条日志；不传时静默跳过（不影响 Occurrence 结果） */
export type DddsLog = (message: string) => void
const NOOP_LOG: DddsLog = () => {}

/**
 * final-fix-D（D5）：与 log 并行的结构化跳过回调——log 是给人看的一句话提示，onSkip 把同一件事
 * 交给调用方聚合成 SkippedStat（按 reason 分组计数、收集出处），供 coverage.ts 把「扫描阶段就
 * 无法解析、从未进入 Occurrence 的取值」计入覆盖率分母。两者总是成对触发（都在同一处判定为
 * 「跳过」时调用），不传 onSkip 时行为与之前完全一致（只打日志，不影响 Occurrence 结果）。
 */
export type OnDddsSkip = (reason: string, source: SourceRef) => void
const NOOP_SKIP: OnDddsSkip = () => {}

/** 代理数据没有真实的 Figma 文件 key；用一个明显不是真实 key 的前缀标出，与 DESIGN_CONTEXT_FILE_KEY 同一约定 */
export const DDDS_SOURCE_FILE_KEY = 'proxy:ddds'
export const DDDS_SOURCE_LABEL = '旧仓库源码'

// ─── 文件发现：跳过测试、示例、故事书 ───

const SCAN_EXTS = new Set(['.tsx', '.ts', '.css'])
const SKIP_DIR_NAMES = /^(__tests__|__mocks__|node_modules|\.git)$/i
const SKIP_DIR_KEYWORD = /demo|stories/i
const SKIP_FILE_RE = /\.(test|spec|stories|demo)\.[^./]+$/i

/**
 * final-fix-B3（I5）：某个目录是否落在 exclude 列表里——目录本身，或 exclude 项的子目录都算命中
 * （用 `+ sep` 保证前缀匹配不会误伤同名前缀的兄弟目录，如排除 `foo` 不应该连带排除 `foo-bar`）。
 */
function isExcluded(dir: string, excludeDirs: string[]): boolean {
  return excludeDirs.some((ex) => dir === ex || dir.startsWith(ex + sep))
}

function collectFiles(root: string, include: string[], exclude: string[] = []): string[] {
  const out: string[] = []
  const excludeDirs = exclude.map((e) => join(root, e))
  const visit = (dir: string): void => {
    if (isExcluded(dir, excludeDirs)) return
    let entries: Dirent[]
    try {
      entries = readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (SKIP_DIR_NAMES.test(entry.name) || SKIP_DIR_KEYWORD.test(entry.name)) continue
        visit(join(dir, entry.name))
      } else if (entry.isFile()) {
        if (!SCAN_EXTS.has(extname(entry.name))) continue
        if (SKIP_FILE_RE.test(entry.name)) continue
        out.push(join(dir, entry.name))
      }
    }
  }
  for (const inc of include) {
    const dir = join(root, inc)
    if (existsSync(dir)) visit(dir)
  }
  return out.sort()
}

function makeSourceRef(rel: string, line: number): SourceRef {
  return { fileKey: DDDS_SOURCE_FILE_KEY, pageName: DDDS_SOURCE_LABEL, frameId: null, frameName: rel, nodeId: `${rel}:${line}`, nodeName: `第${line}行` }
}

/**
 * 扫描 ddds 旧仓库源码，提取「属性 + 字面量」取值。root 不存在时返回空数组（是否提示由调用方决定，
 * 这里只负责扫描）。log 用来报告扫描过程中遇到但跳过的写法（目前只有渐变：省略角度或无法解析时），
 * 不传时静默跳过，不影响返回的 Occurrence 结果。
 * final-fix-B3（I5）：exclude 是相对 root 的路径列表，与 include 同一套写法——用来把 include 范围内
 * 不是产品 UI 的目录整体排除（ddds `_draft` 楼层、iOS 系统组件 mockup：状态栏/HomeIndicator/键盘）。
 */
export function scanDddsSource(
  root: string,
  include: string[],
  log: DddsLog = NOOP_LOG,
  exclude: string[] = [],
  onSkip: OnDddsSkip = NOOP_SKIP,
): Occurrence[] {
  const out: Occurrence[] = []
  if (!existsSync(root)) return out
  for (const file of collectFiles(root, include, exclude)) {
    const rel = relative(root, file).split(/[\\/]+/).join('/')
    const text = readFileSync(file, 'utf8')
    if (file.endsWith('.css')) scanCssFile(rel, text, out, log, onSkip)
    else scanTsFile(rel, text, out, log, onSkip)
  }
  return out
}

// ─── 数值 / 颜色 / 阴影 的小工具（复用 design-context.ts 的字面量解析规则）───

function pushColor(out: Occurrence[], prop: 'text' | 'fill' | 'stroke', color: FigmaColor, source: SourceRef): void {
  const value = colorValue(color)
  out.push({ category: 'color', prop, key: colorKey(value), value, bound: null, inInstance: false, source })
}

function pushNumber(out: Occurrence[], category: Category, prop: string, raw: number, source: SourceRef): void {
  const value = round2(raw)
  out.push({ category, prop, key: String(value), value, bound: null, inInstance: false, source })
}

/** 按空白切分的多值写法（padding/margin/border-radius 的 shorthand）；含百分比等非 px 单位时整条放弃 */
function pxTokens(text: string): number[] | null {
  const parts = text.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return null
  const nums: number[] = []
  for (const p of parts) {
    if (p.includes('%')) return null
    const n = parsePx(p)
    if (n === null) return null
    nums.push(n)
  }
  return nums
}

/** CSS padding/margin shorthand 展开：1/2/3/4 个值 → top/right/bottom/left */
function expandBox(values: number[]): { top: number; right: number; bottom: number; left: number } | null {
  if (values.length === 1) return { top: values[0], right: values[0], bottom: values[0], left: values[0] }
  if (values.length === 2) return { top: values[0], right: values[1], bottom: values[0], left: values[1] }
  if (values.length === 3) return { top: values[0], right: values[1], bottom: values[2], left: values[1] }
  if (values.length === 4) return { top: values[0], right: values[1], bottom: values[2], left: values[3] }
  return null
}

/** CSS border-radius shorthand 展开：1/2/3/4 个值 → [左上, 右上, 右下, 左下]（顺时针，与 padding/margin 的配对方式不同） */
function expandCorners(values: number[]): number[] | null {
  if (values.length === 1) return [values[0], values[0], values[0], values[0]]
  if (values.length === 2) return [values[0], values[1], values[0], values[1]]
  if (values.length === 3) return [values[0], values[1], values[2], values[1]]
  if (values.length === 4) return values
  return null
}

/**
 * Fix round 1：负 margin 一律不计入，与 padding 同规则（只保留 >0）。
 * 真实 ddds 代码里的负 margin（选项卡.tsx 的边框重叠、步进器.tsx 的半像素边框折叠、灵魂菜谱/首屏信息区
 * 的图层叠盖出血）都是没有 Figma 对应含义的 CSS 布局技巧，不是需要归入设计变量的间距取值。
 */
function expandAndPushBox(out: Occurrence[], key: 'padding' | 'margin', nums: number[], source: SourceRef): void {
  const box = expandBox(nums)
  if (!box) return
  if (box.top > 0) pushNumber(out, 'spacing', `${key}Top`, box.top, source)
  if (box.right > 0) pushNumber(out, 'spacing', `${key}Right`, box.right, source)
  if (box.bottom > 0) pushNumber(out, 'spacing', `${key}Bottom`, box.bottom, source)
  if (box.left > 0) pushNumber(out, 'spacing', `${key}Left`, box.left, source)
}

function expandAndPushRadius(out: Occurrence[], nums: number[], source: SourceRef): void {
  const corners = expandCorners(nums)
  if (!corners) return
  // 四角里出现的不同非零取值各记一次；四角相同时只记一次——与 Figma 侧 extractLayout 的去重方式一致
  for (const r of new Set(corners.filter((c) => c > 0).map(round2))) pushNumber(out, 'radius', 'cornerRadius', r, source)
}

/** 在括号外按空白切分：CSS shadow shorthand 用空格分隔 x/y/blur/spread/颜色，颜色函数内部的空格（rgba(0, 0, 0, .1)）不能被切开 */
function splitOutsideParens(text: string): string[] {
  const out: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '(') depth++
    else if (c === ')') depth = Math.max(0, depth - 1)
    else if (/\s/.test(c) && depth === 0) {
      if (i > start) out.push(text.slice(start, i))
      start = i + 1
    }
  }
  if (start < text.length) out.push(text.slice(start))
  return out
}

/** CSS box-shadow shorthand（纯字面量字符串）：`[inset] x y blur [spread] color`；无法识别（含插值、变量、非法格式）时返回 null */
function parseCssShadow(raw: string): ShadowValue | null {
  const trimmed = raw.trim()
  const inset = /^inset\s+/i.test(trimmed)
  const tokens = splitOutsideParens(inset ? trimmed.replace(/^inset\s+/i, '') : trimmed)
  if (tokens.length < 3) return null
  const colorRaw = tokens[tokens.length - 1]
  const c = parseColorToken(colorRaw)
  if (!c) return null
  const nums = tokens.slice(0, -1).map(parsePx)
  if (nums.length < 2 || nums.some((n) => n === null)) return null
  const [x, y, blur = 0, spread = 0] = nums as number[]
  return { type: inset ? 'INNER_SHADOW' : 'DROP_SHADOW', x, y, blur, spread, color: colorValue(c.color) }
}

const camelToKey = (kebab: string): string => kebab.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())

// ─── 渐变（Fix round 1 新增）：字符串里的 linear-gradient(...) 字面量，来自内联样式的 background/backgroundImage，
// 或本文件顶层的字面量常量（如 `const BADGE_GRAD = 'linear-gradient(...)'`）。不区分这两种出处，统一在
// 「逐字符串扫描」的入口调用（见 scanTsFile 的 visit()、handleCssBlock 的 background/background-image 分支）。

/**
 * 在字符串里找出所有 `linear-gradient(...)` 调用的完整原文（含外层括号），按括号深度配对，能正确跳过颜色
 * 函数自带的括号（如 `rgba(0,0,0,.1)`）。排除 `repeating-linear-gradient(...)` 这类以字母/连字符紧接在前
 * 的写法（ddds 里 `品控溯源/index.tsx` 有一处，且本身带插值已经会被判定为无法解析——这里的排除是双重保险）。
 * 括号不配对（如手误写的残缺渐变）时，把从起点到字符串结尾的原样文本交给 parseDddsGradient 判断，它会
 * 因为末尾没有闭合括号而识别失败，按「无法解析」处理，不会静默产生错误数据。
 */
function extractGradientCalls(text: string): string[] {
  const out: string[] = []
  let i = 0
  const NEEDLE = 'linear-gradient('
  while (true) {
    const start = text.indexOf(NEEDLE, i)
    if (start === -1) break
    const before = text[start - 1]
    if (before !== undefined && /[A-Za-z-]/.test(before)) {
      i = start + 1
      continue
    }
    let depth = 0
    let j = start + NEEDLE.length - 1 // 指向那个左括号
    for (; j < text.length; j++) {
      if (text[j] === '(') depth++
      else if (text[j] === ')') {
        depth--
        if (depth === 0) {
          j++
          break
        }
      }
    }
    out.push(text.slice(start, j))
    i = j
  }
  return out
}

/**
 * 解析单个 `linear-gradient(...)` 调用。省略角度时不假设 CSS 默认值（`to bottom` / 180deg）——
 * 与 design-context.ts 的 parseOneGradient 不同：那里处理的是 Figma 设计上下文，省略角度极少见且
 * 有专门测试兜底；这里处理的是手写源码，省略角度更常见（`to left`/`to right` 这类关键字方向），
 * 贸然假设角度可能把方向完全不同的渐变错误归并到同一个候选，所以按调用方要求直接判定为「无法识别」。
 */
function parseDddsGradient(call: string): FigmaPaint | 'no-angle' | null {
  const m = /^linear-gradient\(([\s\S]*)\)$/.exec(call.trim())
  if (!m) return null
  const parts = splitTopLevel(m[1]).map((p) => p.trim())
  if (parts.length === 0) return null
  const angleMatch = /^(-?[\d.]+)deg$/.exec(parts[0])
  if (!angleMatch) return 'no-angle'
  const angle = normalizeAngle(Number(angleMatch[1]))
  const stops: { position: number; color: FigmaColor }[] = []
  for (const part of parts.slice(1)) {
    const stopMatch = /^(.*)\s+(-?[\d.]+)%$/.exec(part)
    const colorRaw = stopMatch ? stopMatch[1] : part
    const position = stopMatch ? round2(Number(stopMatch[2]) / 100) : stops.length === 0 ? 0 : 1
    const c = parseColorToken(colorRaw)
    if (!c) continue
    stops.push({ position, color: c.color })
  }
  if (stops.length === 0) return null
  return { type: 'GRADIENT_LINEAR', gradientStops: stops, gradientHandlePositions: anglesToHandles(angle) }
}

/**
 * 一段文本（属性值或常量声明的字符串）里可能出现一个或多个 linear-gradient(...)（同一个 background
 * 叠两层是常见写法）；每个都尝试解析成渐变取值，用 extract/paint.ts 现成的 gradientAngle/gradientKey
 * 归一化，保证与 dc 来源的渐变落到同一个 key。省略角度或无法解析的，按要求打中文提示后跳过，不抛错。
 */
function scanGradients(text: string, out: Occurrence[], source: SourceRef, log: DddsLog, onSkip: OnDddsSkip = NOOP_SKIP): void {
  if (!text.includes('linear-gradient(')) return
  for (const call of extractGradientCalls(text)) {
    const parsed = parseDddsGradient(call)
    if (parsed === null) {
      log(`提示：渐变写法无法解析，已跳过（${source.nodeId}）：${call}`)
      onSkip('渐变写法无法解析', source)
      continue
    }
    if (parsed === 'no-angle') {
      log(`提示：渐变省略了角度，未假设默认值，已跳过（${source.nodeId}）：${call}`)
      onSkip('渐变省略了角度', source)
      continue
    }
    const value: GradientValue = {
      type: 'GRADIENT_LINEAR',
      stops: parsed.gradientStops!.map((s) => ({ position: round2(s.position), color: colorValue(s.color) })),
      angle: gradientAngle(parsed.gradientHandlePositions),
    }
    out.push({ category: 'gradient', prop: 'fill', key: gradientKey(value), value, bound: null, inInstance: false, source })
  }
}

// ─── .tsx / .ts：TypeScript AST 扫描 ───

/** 字面量叶子：递归展开三元表达式/`||`/`??` 的两个分支，跳过标识符、属性访问、函数调用（那些是变量引用，不是字面量） */
interface Leaf {
  node: ts.Node
  text: string
  isString: boolean
}

function collectLiteralLeaves(expr: ts.Expression): Leaf[] {
  const out: Leaf[] = []
  const walk = (e: ts.Expression): void => {
    if (ts.isConditionalExpression(e)) {
      walk(e.whenTrue)
      walk(e.whenFalse)
    } else if (ts.isParenthesizedExpression(e)) {
      walk(e.expression)
    } else if (
      ts.isBinaryExpression(e) &&
      (e.operatorToken.kind === ts.SyntaxKind.BarBarToken || e.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken)
    ) {
      walk(e.left)
      walk(e.right)
    } else if (ts.isPrefixUnaryExpression(e) && e.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(e.operand)) {
      out.push({ node: e, text: `-${e.operand.text}`, isString: false })
    } else if (ts.isNumericLiteral(e)) {
      out.push({ node: e, text: e.text, isString: false })
    } else if (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) {
      out.push({ node: e, text: e.text, isString: true })
    }
    // 标识符 / 属性访问（dark.black90、accentGreen.primary）/ 调用表达式 / 带插值的模板字符串：
    // 引用变量或无法静态解析，不是字面量，跳过
  }
  walk(expr)
  return out
}

/** 只接受"直接"字面量（可选套一层负号），不展开三元——用于合成文字组合样式时，条件分支一律按缺省值处理，
 * 避免把 `fontWeight: isActive ? 500 : 400` 交叉组合成不存在的样式（cartesian product 会捏造从未真正同时出现的组合） */
function directLiteral(expr: ts.Expression): { text: string; isString: boolean } | null {
  if (ts.isPrefixUnaryExpression(expr) && expr.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(expr.operand))
    return { text: `-${expr.operand.text}`, isString: false }
  if (ts.isNumericLiteral(expr)) return { text: expr.text, isString: false }
  if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) return { text: expr.text, isString: true }
  return null
}

/** 同文件 const 字面量表：标识符名 → directLiteral 认得的字面量（见 collectFileConstLiterals） */
type ConstLiteralMap = Map<string, { text: string; isString: boolean }>

/**
 * final-fix-D2：整份文件里所有 `const IDENT = <字面量>` 声明——不区分作用域（简报原文判定范围是
 * 「同文件」，不是「同作用域」），只收录初始化表达式本身就是 directLiteral 认得的字面量（字符串/
 * 无插值模板/数字/带负号数字）的情形。用于解析「标识符引用局部字面量常量」这种写法，如
 * `const DDMC_SANS = "DdmcSans, 'PingFang SC', sans-serif"` 之后 `style={{ fontFamily: DDMC_SANS }}`——
 * 此前 directLiteral 遇到标识符一律返回 null，这类字面量常量的取值因此从未被解析（fontFamily 缺失时
 * 回落到 DDDS_DEFAULT_FONT_FAMILY，产出与真实字族不符的 typography key）。对象、函数调用、条件表达式、
 * 属性访问（哪怕是 `as const` 对象的成员访问）等更复杂的初始化式不收录——保持现状，交给
 * resolveLiteral 的调用方决定是否记录「无法解析」的提示。
 */
function collectFileConstLiterals(sf: ts.SourceFile): ConstLiteralMap {
  const map: ConstLiteralMap = new Map()
  const visit = (node: ts.Node): void => {
    if (ts.isVariableStatement(node) && (node.declarationList.flags & ts.NodeFlags.Const) !== 0) {
      for (const decl of node.declarationList.declarations) {
        if (!ts.isIdentifier(decl.name) || !decl.initializer) continue
        const lit = directLiteral(decl.initializer)
        if (lit) map.set(decl.name.text, lit)
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  return map
}

/**
 * directLiteral 的标识符版本：先按原样试字面量，失败且本身是标识符时查 consts（collectFileConstLiterals
 * 收集的同文件 const 字面量表）；两者都不行返回 null——调用方据此保持"跳过该属性"的现状不变。
 */
function resolveLiteral(expr: ts.Expression, consts: ConstLiteralMap): { text: string; isString: boolean } | null {
  const direct = directLiteral(expr)
  if (direct) return direct
  return ts.isIdentifier(expr) ? consts.get(expr.text) ?? null : null
}

function numericPx(leaf: Leaf): number | null {
  if (leaf.isString) return parsePx(leaf.text)
  const n = Number(leaf.text)
  return Number.isFinite(n) ? round2(n) : null
}

function numsFromLeaf(leaf: Leaf): number[] | null {
  if (leaf.isString) return pxTokens(leaf.text)
  const n = Number(leaf.text)
  return Number.isFinite(n) ? [round2(n)] : null
}

function propName(name: ts.PropertyName): string | null {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) return name.text
  return null
}

const SIDE_PROPS: Record<string, { box: 'padding' | 'margin'; side: 'Top' | 'Right' | 'Bottom' | 'Left' }> = {
  paddingTop: { box: 'padding', side: 'Top' },
  paddingRight: { box: 'padding', side: 'Right' },
  paddingBottom: { box: 'padding', side: 'Bottom' },
  paddingLeft: { box: 'padding', side: 'Left' },
  marginTop: { box: 'margin', side: 'Top' },
  marginRight: { box: 'margin', side: 'Right' },
  marginBottom: { box: 'margin', side: 'Bottom' },
  marginLeft: { box: 'margin', side: 'Left' },
}

// ─── final-fix-B2：内联 border shorthand（border / borderTop… / borderColor / borderWidth）───

/** `border`/`borderTop`/… 这四个方向 key，取值形如 `'0.6px solid white'` 或带 token 插值的模板字符串 */
const BORDER_SHORTHAND_KEYS = new Set(['border', 'borderTop', 'borderBottom', 'borderLeft', 'borderRight'])

/** 从 shorthand 静态文本的开头取宽度——不要求整串都是字面量，模板字符串的 head（插值前的部分）也能用这个取宽度 */
function parseBorderWidth(text: string): number | null {
  const m = /^\s*(-?[\d.]+px)\b/.exec(text)
  return m ? parsePx(m[1]) : null
}

/** 整串都是字面量时（纯字符串或无插值模板字符串）：`宽度 [style] [颜色]`，颜色只在有多于一个 token 时才尝试解析末尾那个 */
function parseBorderLiteral(raw: string): { width: number | null; color: FigmaColor | null } {
  const tokens = splitOutsideParens(raw.trim())
  const width = tokens.length > 0 ? parseBorderWidth(tokens[0]) : null
  const color = tokens.length > 1 ? (parseColorToken(tokens[tokens.length - 1])?.color ?? null) : null
  return { width, color }
}

const TYPO_KEYS = new Set(['fontSize', 'lineHeight', 'fontWeight', 'letterSpacing', 'fontFamily'])

/**
 * Fix round 2：JSX 祖先字重（可选带字族）继承上下文。ddds 里价格类组件常把字重（Tailwind `font-bold`
 * 类或内联 `style.fontWeight`）写在包一层的祖先元素上，字号/行高写在没有自己字重的子元素（`<span>`）上——
 * 之前逐元素独立扫描，子元素读不到祖先的字重，一律按 toTypography 的缺省值 400 记账。
 * weight/family 未定义表示「这层没有继承到任何声明」，交给 toTypography 的缺省值兜底。
 * fix round 2（design-context 补丁）：FontCtx/EMPTY_FONT_CTX 改从 design-context.ts 导入——
 * 那边「祖先」按 data-node-id 节点定义，这里按 JSX 嵌套定义，两者对「祖先」的判定方式不同，
 * 但继承规则本身（自己声明优先，否则沿用祖先）是同一个概念，共用类型与空值常量，少一处重复定义。
 */

/** Tailwind 具名字重工具类 → 数字字重（100…900），CSS `font-weight` 关键字表的标准映射 */
const TAILWIND_WEIGHT: Record<string, number> = {
  thin: 100,
  extralight: 200,
  light: 300,
  normal: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  extrabold: 800,
  black: 900,
}
const WEIGHT_CLASS_RE = /^font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/

/** Tailwind 具名行高工具类 → 字号倍数（Tailwind 默认刻度，https://tailwindcss.com/docs/line-height） */
const LEADING_NAMED_MULTIPLIER: Record<string, number> = { none: 1, tight: 1.25, snug: 1.375, normal: 1.5, relaxed: 1.625, loose: 2 }
const LEADING_NAMED_RE = /^leading-(none|tight|snug|normal|relaxed|loose)$/

interface TypoBag {
  fontFamily?: string
  fontWeight?: number
  fontSize?: number
  /** lineHeight 写成 'Npx'（字符串）或 CSS `line-height: Npx` 时的绝对像素值 */
  lineHeightPx?: number
  /**
   * Fix round 1：lineHeight 写成裸数字（JS `lineHeight: 1`）或 CSS 裸数字（`line-height: 1.4`）时，
   * 这是「字号的倍数」，不是像素——CSS/React 的约定如此。先原样存倍数，等 fontSize 确定后在
   * emitTypography 里换算成像素，这样不管 fontSize 与 lineHeight 谁先出现在源码里都能正确换算。
   */
  lineHeightMultiplier?: number
  letterSpacing?: number
  anchor?: ts.Node
}

/**
 * final-fix-B2：ddds 全局默认字体（tailwind.config.js 的 fontFamily.sans 首项、globals.css body 的
 * font-family 首项都是 PingFang SC）。ddds 源码里大量文字没有显式 font-['...'] 类或 fontFamily 声明，
 * 是因为全局 CSS 已经设好了默认字体，不代表"未知"字体——dc（设计上下文）来源的同款文字样式总是显式
 * 带 PingFang SC，两边不统一兜底值就会被拆成两条不同的 key（如「B.md」举例的 22 组样式、205/275 次
 * 取值）。只在 bag 自己没有、也没有从祖先继承到字族时才用这个默认值，且只在 ddds-source.ts 生效——
 * dc 来源的节点总是显式带字族，不需要也不应该改 extract/text.ts 里 toTypography 通用的 'unknown' 兜底。
 */
const DDDS_DEFAULT_FONT_FAMILY = 'PingFang SC'

/** lineHeightPx（显式像素）优先；否则用 lineHeightMultiplier × 有效字号换算；都没有则回落到 toTypography 的 'auto' */
function resolveLineHeightPx(bag: Pick<TypoBag, 'lineHeightPx' | 'lineHeightMultiplier'>, effectiveFontSize: number | undefined): number | undefined {
  if (bag.lineHeightPx !== undefined) return bag.lineHeightPx
  if (bag.lineHeightMultiplier !== undefined && effectiveFontSize !== undefined) return round2(effectiveFontSize * bag.lineHeightMultiplier)
  return undefined
}

/**
 * 三种写法（Tailwind 任意值类 / 内联样式对象 / CSS 声明）共用的组合文字样式落地逻辑。
 * Fix round 2 → final-fix-B2：ctx 是这个元素从 JSX 祖先继承到的文字上下文（CSS 声明没有 JSX 树，
 * 调用方不传，用默认的 EMPTY_FONT_CTX）——只在 bag 自己没有该字段时才用 ctx 兜底，自己声明的永远
 * 优先。字号与行高现在也走同一套继承规则（此前只有字重/字族继承，子节点没有自己的字号就被
 * `if (bag.fontSize === undefined) return` 整条跳过，真实的字号/行高组合消失，见 final-fix-B.md B2）。
 */
function emitTypography(out: Occurrence[], bag: TypoBag, source: SourceRef, ctx: FontCtx = EMPTY_FONT_CTX): void {
  // 字号继承只在这段文本"自己声明过至少一个文字相关字段"时才生效——visit() 对文件里的每个字符串字面量
  // 都无差别调用 scanTailwindClasses（不区分它是不是某个元素的 className，注释见 scanTsFile），如果
  // 完全空的 bag 也能靠祖先的 ctx.fontSize 兜底成功，会把与文字毫不相干的字符串（如渐变常量、SVG
  // path、图片 alt 文案）都误记成一条文字样式。要求 bag 至少有一个自己的字段，才允许字号/行高借用 ctx。
  const hasOwnSignal =
    bag.fontSize !== undefined ||
    bag.fontFamily !== undefined ||
    bag.fontWeight !== undefined ||
    bag.lineHeightPx !== undefined ||
    bag.lineHeightMultiplier !== undefined ||
    bag.letterSpacing !== undefined
  if (!hasOwnSignal) return
  const fontSize = bag.fontSize ?? ctx.fontSize
  if (fontSize === undefined) return
  const style: FigmaTypeStyle = {
    fontFamily: bag.fontFamily ?? ctx.family ?? DDDS_DEFAULT_FONT_FAMILY,
    fontWeight: bag.fontWeight ?? ctx.weight,
    fontSize,
    lineHeightPx: resolveLineHeightPx(bag, fontSize) ?? ctx.lineHeightPx,
    letterSpacing: bag.letterSpacing,
  }
  const value = toTypography(style)
  if (!value) return
  out.push({ category: 'typography', prop: 'text', key: typographyKey(value), value, bound: null, inInstance: false, source })
}

/**
 * style={{ ... }} 或 CSSProperties 类型变量里的一个对象字面量：逐属性提取字面量取值，同一对象内的文字属性合并成一条组合样式。
 * Fix round 2：ctx 是这个对象所在 JSX 元素从祖先继承来的字重/字族，传给 emitTypography 在自己没有
 * fontWeight/fontFamily 字面量时兜底（详见 emitTypography 与 ownFontCtx 的说明）。
 */
function handleStyleObject(
  obj: ts.ObjectLiteralExpression,
  sf: ts.SourceFile,
  out: Occurrence[],
  ctx: FontCtx = EMPTY_FONT_CTX,
  consts: ConstLiteralMap = new Map(),
  log: DddsLog = NOOP_LOG,
): void {
  const sourceAt = (node: ts.Node): SourceRef => {
    const rel = sf.fileName
    const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf))
    return makeSourceRef(rel, line + 1)
  }
  const bag: TypoBag = {}

  for (const prop of obj.properties) {
    if (!ts.isPropertyAssignment(prop)) continue
    const key = propName(prop.name)
    if (!key) continue

    if (TYPO_KEYS.has(key)) {
      // final-fix-D2：先按字面量解析，失败且本身是标识符时查同文件 const 字面量表（resolveLiteral）——
      // 修复 `style={{ fontFamily: DDMC_SANS }}` 这类引用局部字符串常量的写法被误判为"无字面量、跳过"
      const lit = resolveLiteral(prop.initializer, consts)
      if (!lit) {
        // 看起来是标识符引用、但同文件里找不到对应的字面量 const（如引用了别的模块导入的 token、
        // 函数参数、或初始化式本身不是字面量）：保持现状——这条属性直接跳过，记一条提示以便排查，
        // 不影响 Occurrence 结果（同一 bag 的其它字段仍可能 emit 出组合文字样式，用缺省值兜底）
        if (ts.isIdentifier(prop.initializer)) {
          log(`提示：${key} 引用的标识符「${prop.initializer.text}」不是本文件可解析的字面量 const，已跳过该属性（${sourceAt(prop).nodeId}）`)
        }
        continue
      }
      if (key === 'fontSize') {
        const v = lit.isString ? parsePx(lit.text) : Number(lit.text)
        if (v !== null && Number.isFinite(v)) {
          bag.fontSize = v
          bag.anchor = prop
        }
      } else if (key === 'lineHeight') {
        if (lit.isString) {
          // 字符串形式：'18px' 这样带单位的是绝对像素；没有 px 单位（如 '1.5'）目前真实代码没有这种写法，
          // parsePx 对它返回 null，按原样丢弃，不当作倍数处理（字符串里裸数字是否也是倍数，CSS 规范上是，
          // 但缺少真实用例，保持与此前一致的保守做法）。final-fix-B2 验证过程中发现：0（或 '0px'）不是
          // 真的「行高为 0」，是「零宽度容器叠放绝对定位元素」的 CSS 技巧（摘自 配料营养/index.tsx:110
          // 的说明 icon 锚点 span），与 design-context.ts 里 leading-[0] 占位值同理，加 >0 保护
          const px = parsePx(lit.text)
          if (px !== null && px > 0) bag.lineHeightPx = px
        } else {
          // Fix round 1：裸数字（JS number）是「字号的倍数」，不是像素——CSS/React 对 lineHeight 的通用约定；
          // 0 同样是布局技巧而非真的 0 倍行高，理由同上
          const v = Number(lit.text)
          if (Number.isFinite(v) && v > 0) bag.lineHeightMultiplier = v
        }
      } else if (key === 'fontWeight') {
        const v = Number(lit.text)
        if (Number.isFinite(v)) bag.fontWeight = v
      } else if (key === 'letterSpacing') {
        const v = lit.isString ? parsePx(lit.text) : Number(lit.text)
        if (v !== null && Number.isFinite(v)) bag.letterSpacing = v
      } else if (key === 'fontFamily' && lit.isString) {
        // Fix round 1：字体名两侧可能带 CSS 惯用的引号（'"Source Han Serif CN", serif'），去掉引号再取第一个字体
        bag.fontFamily = lit.text
          .split(',')[0]!
          .trim()
          .replace(/^['"]|['"]$/g, '')
      }
      continue
    }

    // final-fix-B2：border/borderTop/…这四个方向 key 的取值经常是带 token 插值的模板字符串
    // （如 `0.5px solid ${dark.black10}`），插值部分不是字面量、collectLiteralLeaves 拿不到任何叶子，
    // 但宽度始终是模板开头的静态文本，值得单独取——所以在生成 leaves 之前就处理掉，不落到下面的
    // leaves.length===0 就跳过的通用逻辑里
    if (BORDER_SHORTHAND_KEYS.has(key)) {
      const init = prop.initializer
      if (ts.isStringLiteral(init) || ts.isNoSubstitutionTemplateLiteral(init)) {
        const { width, color } = parseBorderLiteral(init.text)
        if (width !== null && width > 0) pushNumber(out, 'size', 'strokeWeight', width, sourceAt(init))
        if (color) pushColor(out, 'stroke', color, sourceAt(init))
      } else if (ts.isTemplateExpression(init)) {
        const width = parseBorderWidth(init.head.text)
        if (width !== null && width > 0) pushNumber(out, 'size', 'strokeWeight', width, sourceAt(init.head))
      }
      continue
    }

    const leaves = collectLiteralLeaves(prop.initializer)
    if (leaves.length === 0) continue

    if (key === 'color' || key === 'backgroundColor' || key === 'background') {
      for (const leaf of leaves) {
        if (!leaf.isString) continue
        const c = parseColorToken(leaf.text)
        if (c && c.color.a > 0) pushColor(out, key === 'color' ? 'text' : 'fill', c.color, sourceAt(leaf.node))
      }
    } else if (key === 'borderColor') {
      for (const leaf of leaves) {
        if (!leaf.isString) continue
        const c = parseColorToken(leaf.text)
        if (c && c.color.a > 0) pushColor(out, 'stroke', c.color, sourceAt(leaf.node))
      }
    } else if (key === 'borderWidth') {
      for (const leaf of leaves) {
        const px = numericPx(leaf)
        if (px !== null && px > 0) pushNumber(out, 'size', 'strokeWeight', px, sourceAt(leaf.node))
      }
    } else if (key === 'padding' || key === 'margin') {
      for (const leaf of leaves) {
        const nums = numsFromLeaf(leaf)
        if (nums) expandAndPushBox(out, key, nums, sourceAt(leaf.node))
      }
    } else if (SIDE_PROPS[key]) {
      const { box, side } = SIDE_PROPS[key]
      for (const leaf of leaves) {
        const px = numericPx(leaf)
        if (px !== null && px > 0) pushNumber(out, 'spacing', `${box}${side}`, px, sourceAt(leaf.node))
      }
    } else if (key === 'gap') {
      for (const leaf of leaves) {
        const nums = numsFromLeaf(leaf)
        if (nums && nums.length === 1 && nums[0] > 0) pushNumber(out, 'spacing', 'gap', nums[0], sourceAt(leaf.node))
      }
    } else if (key === 'columnGap' || key === 'rowGap') {
      for (const leaf of leaves) {
        const nums = numsFromLeaf(leaf)
        if (nums && nums.length === 1 && nums[0] > 0) pushNumber(out, 'spacing', key, nums[0], sourceAt(leaf.node))
      }
    } else if (key === 'borderRadius') {
      for (const leaf of leaves) {
        const nums = numsFromLeaf(leaf)
        if (nums) expandAndPushRadius(out, nums, sourceAt(leaf.node))
      }
    } else if (key === 'boxShadow') {
      for (const leaf of leaves) {
        if (!leaf.isString) continue
        const shadow = parseCssShadow(leaf.text)
        if (shadow) out.push({ category: 'shadow', prop: 'effect', key: shadowKey(shadow), value: shadow, bound: null, inInstance: false, source: sourceAt(leaf.node) })
      }
    } else if (key === 'opacity') {
      for (const leaf of leaves) {
        const v = Number(leaf.text)
        if (Number.isFinite(v) && v < 1) pushNumber(out, 'opacity', 'layer', v, sourceAt(leaf.node))
      }
    }
  }

  emitTypography(out, bag, sourceAt(bag.anchor ?? obj), ctx)
}

/**
 * 一段 className 文本（一个字符串字面量/模板字面量片段）：Tailwind 任意值类映射同 design-context.ts；文字相关类名合并成一条组合样式。
 * Fix round 2：ctx 同 handleStyleObject，用于兜底这段 className 自己没有写字重/字族工具类的情况
 * （典型场景：字重写在祖先元素的 className/style 上，这个元素的 className 只有 text-[…]/leading-[…]）。
 */
function scanTailwindClasses(text: string, out: Occurrence[], source: SourceRef, ctx: FontCtx = EMPTY_FONT_CTX): void {
  const bag: TypoBag = {}
  const radii = new Set<number>()

  for (const token of text.split(/\s+/).filter(Boolean)) {
    let m: RegExpExecArray | null
    if ((m = /^bg-\[(.+)\]$/.exec(token))) {
      const c = parseColorToken(m[1])
      if (c && c.color.a > 0) pushColor(out, 'fill', c.color, source)
    } else if ((m = /^bg-(white|black)$/.exec(token))) {
      const c = parseColorToken(m[1])
      if (c) pushColor(out, 'fill', c.color, source)
    } else if ((m = /^text-\[(.+)\]$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null) bag.fontSize = px
      else {
        const c = parseColorToken(m[1])
        if (c && c.color.a > 0) pushColor(out, 'text', c.color, source)
      }
    } else if ((m = /^text-(white|black)$/.exec(token))) {
      const c = parseColorToken(m[1])
      if (c) pushColor(out, 'text', c.color, source)
    } else if ((m = /^border-\[(.+)\]$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null) {
        if (px > 0) pushNumber(out, 'size', 'strokeWeight', px, source)
      } else {
        const c = parseColorToken(m[1])
        if (c && c.color.a > 0) pushColor(out, 'stroke', c.color, source)
      }
    } else if ((m = /^border-(white|black)$/.exec(token))) {
      const c = parseColorToken(m[1])
      if (c) pushColor(out, 'stroke', c.color, source)
    } else if (token === 'border') {
      pushNumber(out, 'size', 'strokeWeight', 1, source)
    } else if ((m = /^border-(\d+)$/.exec(token))) {
      const n = Number(m[1])
      if (n > 0) pushNumber(out, 'size', 'strokeWeight', n, source)
    } else if ((m = /^rounded-\[(.+)\]$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null && px > 0) radii.add(px)
    } else if ((m = /^rounded-(?:t|r|b|l|tl|tr|bl|br)-\[(.+)\]$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null && px > 0) radii.add(px)
    } else if ((m = /^p-\[(.+)\]$/.exec(token)) || (m = /^p-(0|px)$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null && px > 0) {
        pushNumber(out, 'spacing', 'paddingLeft', px, source)
        pushNumber(out, 'spacing', 'paddingRight', px, source)
        pushNumber(out, 'spacing', 'paddingTop', px, source)
        pushNumber(out, 'spacing', 'paddingBottom', px, source)
      }
    } else if ((m = /^p([xytrbl])-\[(.+)\]$/.exec(token)) || (m = /^p([xytrbl])-(0|px)$/.exec(token))) {
      const px = parsePx(m[2])
      if (px !== null && px > 0) {
        if (m[1] === 'x' || m[1] === 'l') pushNumber(out, 'spacing', 'paddingLeft', px, source)
        if (m[1] === 'x' || m[1] === 'r') pushNumber(out, 'spacing', 'paddingRight', px, source)
        if (m[1] === 'y' || m[1] === 't') pushNumber(out, 'spacing', 'paddingTop', px, source)
        if (m[1] === 'y' || m[1] === 'b') pushNumber(out, 'spacing', 'paddingBottom', px, source)
      }
    } else if ((m = /^gap-\[(.+)\]$/.exec(token)) || (m = /^gap-(0|px)$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null && px > 0) pushNumber(out, 'spacing', 'gap', px, source)
    } else if ((m = /^gap-([xy])-\[(.+)\]$/.exec(token)) || (m = /^gap-([xy])-(0|px)$/.exec(token))) {
      const px = parsePx(m[2])
      if (px !== null && px > 0) pushNumber(out, 'spacing', m[1] === 'x' ? 'gapX' : 'gapY', px, source)
    } else if ((m = /^leading-\[(.+)\]$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null && px > 0) bag.lineHeightPx = px
    } else if ((m = LEADING_NAMED_RE.exec(token))) {
      // final-fix-B2：具名行高工具类（leading-none…leading-loose）此前不在任何分支的识别范围内，
      // 静默丢弃；这些是「字号的倍数」，与裸数字 lineHeight 同一套换算规则，交给 resolveLineHeightPx
      bag.lineHeightMultiplier = LEADING_NAMED_MULTIPLIER[m[1]]
    } else if ((m = /^tracking-\[(.+)\]$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null) bag.letterSpacing = px
    } else if ((m = /^font-\[['"]([^'"]+)['"]/.exec(token))) {
      const { family, weight } = parseFontToken(m[1])
      bag.fontFamily = family
      bag.fontWeight = weight
    } else if ((m = WEIGHT_CLASS_RE.exec(token))) {
      // Fix round 2：具名字重工具类（font-thin…font-black），此前完全没有分支处理，一律漏读、
      // 落到 toTypography 的缺省值 400（配料标识.tsx:22 的 font-semibold、加购栏.tsx:38 的 font-medium 皆属此类）
      bag.fontWeight = TAILWIND_WEIGHT[m[1]]
    } else if ((m = /^opacity-\[(.+)\]$/.exec(token))) {
      const v = Number(m[1])
      if (Number.isFinite(v) && v < 1) pushNumber(out, 'opacity', 'layer', v, source)
    } else if ((m = /^opacity-(\d+)$/.exec(token))) {
      const v = Number(m[1]) / 100
      if (v < 1) pushNumber(out, 'opacity', 'layer', v, source)
    }
    // w-/h-/size-[…]（尺寸）与 shadow-[…]（阴影）：与 dc 来源一致地不计入——
    // dc 侧的同名类只落在 FRAME 型节点上，extractLayout 只认 INSTANCE/COMPONENT 的宽高，实际从不产生 size 取值；
    // ddds 源码里的 w-/h-/size- 多是布局容器尺寸而非受控组件尺寸，同理不计入，阴影类在 ddds 里也没有真实用例
  }

  emitTypography(out, bag, source, ctx)
  for (const r of radii) pushNumber(out, 'radius', 'cornerRadius', r, source)
}

/**
 * className 表达式里「静态可数」的 class 文本：普通字符串、无插值模板字面量，或模板表达式里的静态片段
 * （head + 各 span 的字面量部分，插值本身跳过）。不展开 cn(...)/clsx(...) 等函数调用的参数——
 * JSX 祖先字重继承（ownFontCtx）只认直接写在 className 上的字面量，与 scanTailwindClasses 对每个独立
 * 字符串字面量各自扫描是同一层级的保守做法（ddds 里已确认的字重工具类用法都是直接字面量，未见 cn() 包裹）。
 */
function staticClassTokens(expr: ts.Expression): string[] {
  let text: string
  if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) text = expr.text
  else if (ts.isTemplateExpression(expr)) text = [expr.head.text, ...expr.templateSpans.map((s) => s.literal.text)].join(' ')
  else return []
  return text.split(/\s+/).filter(Boolean)
}

/**
 * Fix round 2 → final-fix-B2：摸一个 JSX 元素自己在 className/style 上声明的文字上下文字段
 * （不含继承）——
 * - className：具名字重工具类（font-bold 等）、font-['Family:Weight'] 任意值类、text-[Npx]（字号）、
 *   leading-[Npx]（行高像素）；
 * - style={{ ... }}：fontWeight/fontFamily/fontSize/lineHeight 的直接字面量（三元表达式等非直接字面量
 *   不算「自己声明」，与 handleStyleObject 对 TYPO_KEYS 的处理一致，只用 directLiteral，不展开条件分支）。
 * 字号/行高是 final-fix-B2 新增的两个字段，此前只摸字重/字族，子节点没有自己的字号时 emitTypography
 * 直接判空跳过（见该函数注释）。用于「JSX 祖先文字上下文继承」：递归下降到某个 JSX 元素时先摸一遍它
 * 自己的这些属性，得到的上下文既是它自己扫描时的缺省值来源，也是继续往下传给子树的上下文——自己没
 * 声明就沿用外层传入的（见 scanTsFile）。
 */
function ownFontCtx(attrs: ts.JsxAttributes, sf: ts.SourceFile, consts: ConstLiteralMap): FontCtx {
  let weight: number | undefined
  let family: string | undefined
  let fontSize: number | undefined
  let lineHeightPx: number | undefined
  for (const attr of attrs.properties) {
    if (!ts.isJsxAttribute(attr) || !attr.initializer) continue
    const name = attr.name.getText(sf)
    if (name === 'className') {
      const init = attr.initializer
      const expr = ts.isJsxExpression(init) ? init.expression : init
      if (!expr) continue
      for (const token of staticClassTokens(expr)) {
        const wm = WEIGHT_CLASS_RE.exec(token)
        if (wm) weight = TAILWIND_WEIGHT[wm[1]]
        const fm = /^font-\[['"]([^'"]+)['"]/.exec(token)
        if (fm) {
          const parsed = parseFontToken(fm[1])
          family = parsed.family
          weight = parsed.weight
        }
        const sm = /^text-\[(.+)\]$/.exec(token)
        if (sm) {
          const px = parsePx(sm[1])
          if (px !== null && px > 0) fontSize = px
        }
        const lm = /^leading-\[(.+)\]$/.exec(token)
        if (lm) {
          const px = parsePx(lm[1])
          if (px !== null && px > 0) lineHeightPx = px
        }
      }
    } else if (name === 'style' && ts.isJsxExpression(attr.initializer) && attr.initializer.expression && ts.isObjectLiteralExpression(attr.initializer.expression)) {
      for (const prop of attr.initializer.expression.properties) {
        if (!ts.isPropertyAssignment(prop)) continue
        const key = propName(prop.name)
        // final-fix-D2：这四个字段都改用 resolveLiteral（先字面量、再查同文件 const 字面量表）——
        // 摸祖先「自己声明的文字上下文」时同样可能撞上标识符引用（如 价格/价格.tsx、优惠券卡片/
        // 优惠券卡片.tsx 的祖先 div `style={{ fontFamily: DDMC_SANS }}`），不解析的话，字族/字重
        // 的祖先继承（childCtx）会一直缺这个字段，没有自己声明字族的子节点也就跟着继承不到
        if (key === 'fontWeight') {
          const lit = resolveLiteral(prop.initializer, consts)
          if (lit && !lit.isString) {
            const n = Number(lit.text)
            if (Number.isFinite(n)) weight = n
          }
        } else if (key === 'fontFamily') {
          const lit = resolveLiteral(prop.initializer, consts)
          if (lit?.isString) family = lit.text.split(',')[0]!.trim().replace(/^['"]|['"]$/g, '')
        } else if (key === 'fontSize') {
          const lit = resolveLiteral(prop.initializer, consts)
          if (lit) {
            const v = lit.isString ? parsePx(lit.text) : Number(lit.text)
            if (v !== null && Number.isFinite(v)) fontSize = v
          }
        } else if (key === 'lineHeight') {
          const lit = resolveLiteral(prop.initializer, consts)
          if (lit?.isString) {
            const px = parsePx(lit.text)
            if (px !== null) lineHeightPx = px
          }
        }
      }
    }
  }
  return { weight, family, fontSize, lineHeightPx }
}

/** final-fix-B2：<b>/<strong> 标签本身隐含粗体（浏览器默认样式就是 font-weight: bold），没有额外声明时按 700 记账 */
function impliedBoldWeight(tagName: string): number | undefined {
  return tagName === 'b' || tagName === 'strong' ? 700 : undefined
}

function isModuleSpecifier(node: ts.Node): boolean {
  const parent = node.parent
  return (
    !!parent &&
    (ts.isImportDeclaration(parent) ||
      ts.isExportDeclaration(parent) ||
      ts.isExternalModuleReference(parent) ||
      (ts.isCallExpression(parent) && parent.expression.kind === ts.SyntaxKind.ImportKeyword))
  )
}

function scanTsFile(rel: string, text: string, out: Occurrence[], log: DddsLog, onSkip: OnDddsSkip = NOOP_SKIP): void {
  const sf = ts.createSourceFile(rel, text, ts.ScriptTarget.Latest, true, rel.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  // final-fix-D2：整份文件的同文件 const 字面量表，只算一次，供 handleStyleObject/ownFontCtx 解析标识符引用
  const consts = collectFileConstLiterals(sf)
  const sourceAt = (node: ts.Node): SourceRef => {
    const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf))
    return makeSourceRef(rel, line + 1)
  }

  const visit = (node: ts.Node, inStyle: boolean, ctx: FontCtx): void => {
    // 逐字符串扫描，不区分它出现在哪个属性/常量里——className、变体映射表、渐变常量声明都是普通字符串字面量，
    // Tailwind 任意值类扫描与渐变扫描各自只认自己认识的形状，互不影响。ctx 是当前节点所在 JSX 元素
    // （从最近的祖先 JsxElement/JsxSelfClosingElement 算起）继承到的字重/字族，见下面的 childCtx 计算
    if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && !isModuleSpecifier(node)) {
      const source = sourceAt(node)
      scanTailwindClasses(node.text, out, source, ctx)
      scanGradients(node.text, out, source, log, onSkip)
    } else if (ts.isTemplateExpression(node)) {
      const headSource = sourceAt(node.head)
      scanTailwindClasses(node.head.text, out, headSource, ctx)
      scanGradients(node.head.text, out, headSource, log, onSkip)
      for (const span of node.templateSpans) {
        const spanSource = sourceAt(span.literal)
        scanTailwindClasses(span.literal.text, out, spanSource, ctx)
        scanGradients(span.literal.text, out, spanSource, log, onSkip)
      }
    }

    let childInStyle = inStyle
    if (ts.isJsxAttribute(node) && node.name.getText(sf) === 'style') childInStyle = true
    else if (ts.isVariableDeclaration(node) && node.type && /\bCSSProperties\b/.test(node.type.getText(sf))) childInStyle = true
    // final-fix-B2：const X = { ... } as const 没有类型标注（不会匹配上面的 CSSProperties 判断），
    // 但 as const 后的对象字面量在 ddds 里常被当样式对象通过 style={X.foo} 使用（如 配料营养/index.tsx:43）。
    // 按"对象字面量 + as const"这个形状识别，不要求键名——handleStyleObject 只认它认识的 CSS 属性名，
    // 不是样式对象的话（如枚举/查找表）里面的键名不会命中任何分支，天然不会误报
    else if (ts.isAsExpression(node) && ts.isObjectLiteralExpression(node.expression) && node.type.getText(sf) === 'const') childInStyle = true

    if (inStyle && ts.isObjectLiteralExpression(node)) handleStyleObject(node, sf, out, ctx, consts, log)

    // Fix round 2 → final-fix-B2：JSX 祖先文字上下文继承——在下降到某个 JSX 元素（非自闭合用
    // openingElement，自闭合用它自己）时，先摸一遍它自己 className/style 声明的文字属性（ownFontCtx），
    // 得到「这个元素及其子树应该用的上下文」：自己声明了就用自己的，否则沿用外层传入的 ctx。必须在
    // 这一层（JsxElement 本身）算，不能等递归到 JsxOpeningElement 再算——openingElement 与「JSX 子节点」
    // 是 JsxElement 的兄弟子节点，在 openingElement 那一层才更新 ctx 的话，真正需要继承的子元素
    // （JsxElement 的子节点，不是 openingElement 的子节点）反而拿不到。
    // final-fix-B2（<b>/<strong> 隐含粗体）：这两个标签本身就是"加粗"的语义，没有额外的 font-bold 类
    // 或 fontWeight 声明时也应该按 700 记账——隐含字重的优先级低于元素自己的声明（own.weight 优先），
    // 但高于祖先继承（ctx.weight），因为标签隐含的语义比"沿用外层"更具体
    let childCtx = ctx
    if (ts.isJsxElement(node)) {
      const tagName = node.openingElement.tagName.getText(sf)
      const own = ownFontCtx(node.openingElement.attributes, sf, consts)
      const implied = impliedBoldWeight(tagName)
      childCtx = { weight: own.weight ?? implied ?? ctx.weight, family: own.family ?? ctx.family, fontSize: own.fontSize ?? ctx.fontSize, lineHeightPx: own.lineHeightPx ?? ctx.lineHeightPx }
    } else if (ts.isJsxSelfClosingElement(node)) {
      const tagName = node.tagName.getText(sf)
      const own = ownFontCtx(node.attributes, sf, consts)
      const implied = impliedBoldWeight(tagName)
      childCtx = { weight: own.weight ?? implied ?? ctx.weight, family: own.family ?? ctx.family, fontSize: own.fontSize ?? ctx.fontSize, lineHeightPx: own.lineHeightPx ?? ctx.lineHeightPx }
    }

    ts.forEachChild(node, (child) => visit(child, childInStyle, childCtx))
  }

  visit(sf, false, EMPTY_FONT_CTX)
}

// ─── .css：正则扫描声明块 ───

/** 把注释替换成等长空白（保留换行，不影响行号），避免注释里的文字被误当成声明 */
function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
}

function lineAt(text: string, index: number): number {
  let line = 1
  for (let i = 0; i < index && i < text.length; i++) if (text[i] === '\n') line++
  return line
}

function handleCssBlock(rel: string, fullText: string, body: string, bodyStart: number, out: Occurrence[], log: DddsLog, onSkip: OnDddsSkip = NOOP_SKIP): void {
  const bag: TypoBag & { anchorIdx?: number } = {}
  const declRe = /([a-zA-Z-]+)\s*:\s*([^;]+);?/g
  let d: RegExpExecArray | null
  while ((d = declRe.exec(body))) {
    const prop = d[1].trim()
    const rawValue = d[2].trim()
    if (rawValue === '' || rawValue.includes('var(')) continue // var(--x)：引用自定义属性，视为变量，不计入
    const idx = bodyStart + (d.index ?? 0) + d[0].indexOf(d[2])
    const source = makeSourceRef(rel, lineAt(fullText, idx))

    switch (prop) {
      case 'color':
      case 'background-color': {
        const c = parseColorToken(rawValue)
        if (c && c.color.a > 0) pushColor(out, prop === 'color' ? 'text' : 'fill', c.color, source)
        break
      }
      case 'padding':
      case 'margin': {
        const nums = pxTokens(rawValue)
        if (nums) expandAndPushBox(out, prop, nums, source)
        break
      }
      case 'padding-top':
      case 'padding-right':
      case 'padding-bottom':
      case 'padding-left':
      case 'margin-top':
      case 'margin-right':
      case 'margin-bottom':
      case 'margin-left': {
        const camel = camelToKey(prop)
        const { box, side } = SIDE_PROPS[camel]!
        const px = parsePx(rawValue)
        if (px !== null && px > 0) pushNumber(out, 'spacing', `${box}${side}`, px, source)
        break
      }
      case 'gap': {
        const nums = pxTokens(rawValue)
        if (nums && nums.length === 1 && nums[0] > 0) pushNumber(out, 'spacing', 'gap', nums[0], source)
        break
      }
      case 'border-radius': {
        const nums = pxTokens(rawValue)
        if (nums) expandAndPushRadius(out, nums, source)
        break
      }
      case 'box-shadow': {
        const shadow = parseCssShadow(rawValue)
        if (shadow) out.push({ category: 'shadow', prop: 'effect', key: shadowKey(shadow), value: shadow, bound: null, inInstance: false, source })
        break
      }
      case 'opacity': {
        const v = Number(rawValue)
        if (Number.isFinite(v) && v < 1) pushNumber(out, 'opacity', 'layer', v, source)
        break
      }
      case 'background':
      case 'background-image': {
        scanGradients(rawValue, out, source, log, onSkip)
        break
      }
      case 'font-size': {
        const px = parsePx(rawValue)
        if (px !== null) {
          bag.fontSize = px
          bag.anchorIdx = idx
        }
        break
      }
      case 'line-height': {
        // 0 同样是布局技巧而非真的 0 倍/0px 行高，理由见 handleStyleObject 对应分支的注释
        const px = parsePx(rawValue)
        if (px !== null && px > 0) bag.lineHeightPx = px
        // Fix round 1：没有单位的裸数字（如 `line-height: 1.4;`）是字号的倍数，不是像素
        else if (px === null) {
          const multiplier = Number(rawValue)
          if (Number.isFinite(multiplier) && multiplier > 0) bag.lineHeightMultiplier = multiplier
        }
        break
      }
      case 'font-weight': {
        const v = Number(rawValue)
        if (Number.isFinite(v)) bag.fontWeight = v
        break
      }
      case 'letter-spacing': {
        const px = parsePx(rawValue)
        if (px !== null) bag.letterSpacing = px
        break
      }
      case 'font-family': {
        bag.fontFamily = rawValue
          .split(',')[0]!
          .trim()
          .replace(/^['"]|['"]$/g, '')
        break
      }
      default:
        break
    }
  }

  emitTypography(out, bag, makeSourceRef(rel, lineAt(fullText, bag.anchorIdx ?? bodyStart)))
}

/** 逐个大括号块处理：ddds 组件级 CSS 目前没有嵌套 @media/@supports，简单的非嵌套匹配已够用 */
function scanCssFile(rel: string, rawText: string, out: Occurrence[], log: DddsLog, onSkip: OnDddsSkip = NOOP_SKIP): void {
  const text = stripComments(rawText)
  const blockRe = /\{([^{}]*)\}/g
  let m: RegExpExecArray | null
  while ((m = blockRe.exec(text))) {
    const body = m[1]
    const bodyStart = m.index + m[0].indexOf(body)
    handleCssBlock(rel, text, body, bodyStart, out, log, onSkip)
  }
}
