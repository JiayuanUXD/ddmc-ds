import { existsSync, readdirSync, readFileSync, type Dirent } from 'node:fs'
import { extname, join, relative } from 'node:path'
import ts from 'typescript'
import { colorKey, colorValue, round2 } from '../color.js'
import { shadowKey } from '../extract/effects.js'
import { toTypography, typographyKey } from '../extract/text.js'
import type { Category, FigmaColor, FigmaTypeStyle, Occurrence, ShadowValue, SourceRef } from '../types.js'
import { parseColorToken, parseFontToken, parsePx } from './design-context.js'

/** 代理数据没有真实的 Figma 文件 key；用一个明显不是真实 key 的前缀标出，与 DESIGN_CONTEXT_FILE_KEY 同一约定 */
export const DDDS_SOURCE_FILE_KEY = 'proxy:ddds'
export const DDDS_SOURCE_LABEL = '旧仓库源码'

// ─── 文件发现：跳过测试、示例、故事书 ───

const SCAN_EXTS = new Set(['.tsx', '.ts', '.css'])
const SKIP_DIR_NAMES = /^(__tests__|__mocks__|node_modules|\.git)$/i
const SKIP_DIR_KEYWORD = /demo|stories/i
const SKIP_FILE_RE = /\.(test|spec|stories|demo)\.[^./]+$/i

function collectFiles(root: string, include: string[]): string[] {
  const out: string[] = []
  const visit = (dir: string): void => {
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

/** 扫描 ddds 旧仓库源码，提取「属性 + 字面量」取值。root 不存在时返回空数组（是否提示由调用方决定，这里只负责扫描）。 */
export function scanDddsSource(root: string, include: string[]): Occurrence[] {
  const out: Occurrence[] = []
  if (!existsSync(root)) return out
  for (const file of collectFiles(root, include)) {
    const rel = relative(root, file).split(/[\\/]+/).join('/')
    const text = readFileSync(file, 'utf8')
    if (file.endsWith('.css')) scanCssFile(rel, text, out)
    else scanTsFile(rel, text, out)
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

function expandAndPushBox(out: Occurrence[], key: 'padding' | 'margin', nums: number[], source: SourceRef): void {
  const box = expandBox(nums)
  if (!box) return
  // padding 不应为负（CSS 规范不允许），写死的负 padding 视为异常数据不计入；margin 的负值是常见、有意为之的写法，只排除 0
  const keep = key === 'margin' ? (v: number) => v !== 0 : (v: number) => v > 0
  if (keep(box.top)) pushNumber(out, 'spacing', `${key}Top`, box.top, source)
  if (keep(box.right)) pushNumber(out, 'spacing', `${key}Right`, box.right, source)
  if (keep(box.bottom)) pushNumber(out, 'spacing', `${key}Bottom`, box.bottom, source)
  if (keep(box.left)) pushNumber(out, 'spacing', `${key}Left`, box.left, source)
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

const TYPO_KEYS = new Set(['fontSize', 'lineHeight', 'fontWeight', 'letterSpacing', 'fontFamily'])

interface TypoBag {
  fontFamily?: string
  fontWeight?: number
  fontSize?: number
  lineHeightPx?: number
  letterSpacing?: number
  anchor?: ts.Node
}

function emitTypography(out: Occurrence[], bag: TypoBag, sourceAt: (node: ts.Node) => SourceRef, fallbackAnchor: ts.Node): void {
  if (bag.fontSize === undefined) return
  const style: FigmaTypeStyle = {
    fontFamily: bag.fontFamily,
    fontWeight: bag.fontWeight,
    fontSize: bag.fontSize,
    lineHeightPx: bag.lineHeightPx,
    letterSpacing: bag.letterSpacing,
  }
  const value = toTypography(style)
  if (!value) return
  out.push({ category: 'typography', prop: 'text', key: typographyKey(value), value, bound: null, inInstance: false, source: sourceAt(bag.anchor ?? fallbackAnchor) })
}

/** style={{ ... }} 或 CSSProperties 类型变量里的一个对象字面量：逐属性提取字面量取值，同一对象内的文字属性合并成一条组合样式 */
function handleStyleObject(obj: ts.ObjectLiteralExpression, sf: ts.SourceFile, out: Occurrence[]): void {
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
      const lit = directLiteral(prop.initializer)
      if (!lit) continue
      if (key === 'fontSize') {
        const v = lit.isString ? parsePx(lit.text) : Number(lit.text)
        if (v !== null && Number.isFinite(v)) {
          bag.fontSize = v
          bag.anchor = prop
        }
      } else if (key === 'lineHeight') {
        const v = lit.isString ? parsePx(lit.text) : Number(lit.text)
        if (v !== null && Number.isFinite(v)) bag.lineHeightPx = v
      } else if (key === 'fontWeight') {
        const v = Number(lit.text)
        if (Number.isFinite(v)) bag.fontWeight = v
      } else if (key === 'letterSpacing') {
        const v = lit.isString ? parsePx(lit.text) : Number(lit.text)
        if (v !== null && Number.isFinite(v)) bag.letterSpacing = v
      } else if (key === 'fontFamily' && lit.isString) {
        bag.fontFamily = lit.text.split(',')[0]!.trim()
      }
      continue
    }

    const leaves = collectLiteralLeaves(prop.initializer)
    if (leaves.length === 0) continue

    if (key === 'color' || key === 'backgroundColor') {
      for (const leaf of leaves) {
        if (!leaf.isString) continue
        const c = parseColorToken(leaf.text)
        if (c && c.color.a > 0) pushColor(out, key === 'color' ? 'text' : 'fill', c.color, sourceAt(leaf.node))
      }
    } else if (key === 'padding' || key === 'margin') {
      for (const leaf of leaves) {
        const nums = numsFromLeaf(leaf)
        if (nums) expandAndPushBox(out, key, nums, sourceAt(leaf.node))
      }
    } else if (SIDE_PROPS[key]) {
      const { box, side } = SIDE_PROPS[key]
      const keep = box === 'margin' ? (v: number) => v !== 0 : (v: number) => v > 0
      for (const leaf of leaves) {
        const px = numericPx(leaf)
        if (px !== null && keep(px)) pushNumber(out, 'spacing', `${box}${side}`, px, sourceAt(leaf.node))
      }
    } else if (key === 'gap') {
      for (const leaf of leaves) {
        const nums = numsFromLeaf(leaf)
        if (nums && nums.length === 1 && nums[0] > 0) pushNumber(out, 'spacing', 'gap', nums[0], sourceAt(leaf.node))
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

  emitTypography(out, bag, sourceAt, obj)
}

/** 一段 className 文本（一个字符串字面量/模板字面量片段）：Tailwind 任意值类映射同 design-context.ts；文字相关类名合并成一条组合样式 */
function scanTailwindClasses(text: string, out: Occurrence[], source: SourceRef): void {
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
    } else if ((m = /^tracking-\[(.+)\]$/.exec(token))) {
      const px = parsePx(m[1])
      if (px !== null) bag.letterSpacing = px
    } else if ((m = /^font-\[['"]([^'"]+)['"]/.exec(token))) {
      const { family, weight } = parseFontToken(m[1])
      bag.fontFamily = family
      bag.fontWeight = weight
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

  if (bag.fontSize !== undefined) {
    const value = toTypography({ fontFamily: bag.fontFamily, fontWeight: bag.fontWeight, fontSize: bag.fontSize, lineHeightPx: bag.lineHeightPx, letterSpacing: bag.letterSpacing })
    if (value) out.push({ category: 'typography', prop: 'text', key: typographyKey(value), value, bound: null, inInstance: false, source })
  }
  for (const r of radii) pushNumber(out, 'radius', 'cornerRadius', r, source)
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

function scanTsFile(rel: string, text: string, out: Occurrence[]): void {
  const sf = ts.createSourceFile(rel, text, ts.ScriptTarget.Latest, true, rel.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const sourceAt = (node: ts.Node): SourceRef => {
    const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf))
    return makeSourceRef(rel, line + 1)
  }

  const visit = (node: ts.Node, inStyle: boolean): void => {
    if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && !isModuleSpecifier(node)) {
      scanTailwindClasses(node.text, out, sourceAt(node))
    } else if (ts.isTemplateExpression(node)) {
      scanTailwindClasses(node.head.text, out, sourceAt(node.head))
      for (const span of node.templateSpans) scanTailwindClasses(span.literal.text, out, sourceAt(span.literal))
    }

    let childInStyle = inStyle
    if (ts.isJsxAttribute(node) && node.name.getText(sf) === 'style') childInStyle = true
    else if (ts.isVariableDeclaration(node) && node.type && /\bCSSProperties\b/.test(node.type.getText(sf))) childInStyle = true

    if (inStyle && ts.isObjectLiteralExpression(node)) handleStyleObject(node, sf, out)

    ts.forEachChild(node, (child) => visit(child, childInStyle))
  }

  visit(sf, false)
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

function handleCssBlock(rel: string, fullText: string, body: string, bodyStart: number, out: Occurrence[]): void {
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
        const keep = box === 'margin' ? px !== null && px !== 0 : px !== null && px > 0
        if (keep) pushNumber(out, 'spacing', `${box}${side}`, px!, source)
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
      case 'font-size': {
        const px = parsePx(rawValue)
        if (px !== null) {
          bag.fontSize = px
          bag.anchorIdx = idx
        }
        break
      }
      case 'line-height': {
        const px = parsePx(rawValue)
        if (px !== null) bag.lineHeightPx = px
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

  if (bag.fontSize !== undefined) {
    const value = toTypography({ fontFamily: bag.fontFamily, fontWeight: bag.fontWeight, fontSize: bag.fontSize, lineHeightPx: bag.lineHeightPx, letterSpacing: bag.letterSpacing })
    if (value) out.push({ category: 'typography', prop: 'text', key: typographyKey(value), value, bound: null, inInstance: false, source: makeSourceRef(rel, lineAt(fullText, bag.anchorIdx ?? bodyStart)) })
  }
}

/** 逐个大括号块处理：ddds 组件级 CSS 目前没有嵌套 @media/@supports，简单的非嵌套匹配已够用 */
function scanCssFile(rel: string, rawText: string, out: Occurrence[]): void {
  const text = stripComments(rawText)
  const blockRe = /\{([^{}]*)\}/g
  let m: RegExpExecArray | null
  while ((m = blockRe.exec(text))) {
    const body = m[1]
    const bodyStart = m.index + m[0].indexOf(body)
    handleCssBlock(rel, text, body, bodyStart, out)
  }
}
