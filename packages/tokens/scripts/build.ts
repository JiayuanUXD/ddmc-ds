// 设计变量构建脚本：读取 src/{primitive,semantic,component}/**/*.json（DTCG 格式），
// 用 Style Dictionary 5 解析别名，输出 dist/ 下的 CSS 变量、Tailwind v4 主题、TS 常量、清单与 Figma 回写文件。
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import StyleDictionary from 'style-dictionary'

export interface BuildOptions {
  srcDir: string
  outDir: string
}

type Tier = 'primitive' | 'semantic' | 'component'

interface TokenEntry {
  path: string
  cssVar: string
  tier: Tier
  type: string
  value: unknown
  label: string
  description?: string
  provisional: boolean
  figmaPath: string
  utilities?: string[]
}

interface TokenManifest {
  version: 1
  generatedAt: string
  tokens: TokenEntry[]
}

// 与 docs/conventions/naming.md §2.6 一致：段内连字符转驼峰。
// 例外：像 "0-5" 这样纯数字的小数编码（naming.md §2.3：小数点换成连字符）驼峰化后会变成难以辨认的 "05"，
// 保留连字符更清楚地保留其含义（此时段名本身不是多词标识符，不存在真正的驼峰需求）。
function segmentToCamel(seg: string): string {
  if (/^\d+-\d+$/.test(seg)) return seg
  return seg
    .split('-')
    .map((part, i) => (i === 0 ? part : part.charAt(0).toUpperCase() + part.slice(1)))
    .join('')
}

function tierFromFilePath(filePath: string, srcDir: string): Tier {
  const rel = relative(srcDir, filePath).split(sep)
  const top = rel[0]
  if (top === 'primitive' || top === 'semantic' || top === 'component') return top
  throw new Error(`无法从源文件路径判断层级（应位于 primitive/semantic/component 目录下）：${filePath}`)
}

interface ExtShape {
  label?: string
  provisional?: boolean
}

function getExt(token: { [key: string]: unknown }): ExtShape {
  const extensions = token['$extensions'] as Record<string, unknown> | undefined
  return (extensions?.['com.ddmc'] as ExtShape | undefined) ?? {}
}

/** 该值（或别名字符串）是否是纯别名引用，如 "{color.green.500}" */
function isAliasRef(v: unknown): v is string {
  return typeof v === 'string' && v.startsWith('{') && v.endsWith('}')
}

// ── 颜色 utility 生成规则（阶段方案 §3.3） ──────────────────────────
// 品牌/价格/状态/会员/遮罩生成 text-/bg-/border- 三种；文字/背景/描边/图标各自只生成一种。
// color.text.brand、color.bg.brand、color.border.brand、color.text.price 是别名（与 brand/price 类别同值），
// 不单独占用工具类名，避免与 brand/price 类别生成的同名工具类冲突。
const ALIAS_ONLY_NO_UTILITY = new Set(['color.text.brand', 'color.bg.brand', 'color.border.brand', 'color.text.price'])
const TRIPLE_UTILITY_CATEGORIES = new Set(['brand', 'price', 'status', 'member', 'overlay'])
const SINGLE_UTILITY_PREFIX: Record<string, string> = { text: 'text', bg: 'bg', border: 'border', icon: 'icon' }

function computeUtilities(path: string[], type: string): string[] | undefined {
  const dotted = path.join('.')
  if (path[0] === 'color') {
    const category = path[1]
    if (category && TRIPLE_UTILITY_CATEGORIES.has(category)) {
      const tail = path.slice(1)
      const v = tail.length > 1 && tail.at(-1) === 'default' ? tail.slice(0, -1).join('-') : tail.join('-')
      return [`text-${v}`, `bg-${v}`, `border-${v}`]
    }
    if (category && category in SINGLE_UTILITY_PREFIX) {
      if (ALIAS_ONLY_NO_UTILITY.has(dotted)) return undefined
      const prefix = SINGLE_UTILITY_PREFIX[category]
      const v = path.slice(2).join('-')
      return [`${prefix}-${v}`]
    }
    return undefined
  }
  if (path[0] === 'font' && path[1] === 'family') return [`font-${path[2]}`]
  if (path[0] === 'text') return [`type-${path.slice(1).join('-')}`]
  if (path[0] === 'z') return [`z-${path.slice(1).join('-')}`]
  if (path[0] === 'opacity') return [`opacity-${path.slice(1).join('-')}`]
  if (path[0] === 'radius' && type === 'dimension') return [`rounded-${path.slice(1).join('-')}`]
  if (path[0] === 'blur' && type === 'dimension') return [`blur-${path.slice(1).join('-')}`, `backdrop-blur-${path.slice(1).join('-')}`]
  if (path[0] === 'shadow') return [`shadow-${path.slice(1).join('-')}`]
  return undefined
}

function cssValue(value: unknown, type: string): string {
  if (type === 'shadow' && value && typeof value === 'object') {
    const s = value as { offsetX: string; offsetY: string; blur: string; spread: string; color: string }
    return `${s.offsetX} ${s.offsetY} ${s.blur} ${s.spread} ${s.color}`
  }
  if (type === 'gradient' && Array.isArray(value)) {
    return `linear-gradient(90deg, ${value[0]}, ${value[1]})`
  }
  if (type === 'typography' && value && typeof value === 'object') {
    // CSS 的 font 简写：font: <font-weight> <font-size>/<line-height> <font-family>;
    const t = value as { fontFamily: string; fontSize: string; lineHeight: string; fontWeight: number | string }
    return `${t.fontWeight} ${t.fontSize}/${t.lineHeight} ${t.fontFamily}`
  }
  if (typeof value === 'number') return String(value)
  return String(value)
}

export async function build(options: BuildOptions): Promise<void> {
  const { srcDir, outDir } = options

  const sd = new StyleDictionary({
    source: [join(srcDir, 'primitive/**/*.json'), join(srcDir, 'semantic/**/*.json'), join(srcDir, 'component/**/*.json')],
    usesDtcg: true,
    log: { verbosity: 'silent' },
    platforms: { all: { transforms: [] } },
  })
  await sd.hasInitialized

  const dictionary = await sd.getPlatformTokens('all')

  // ── 校验：每个变量必须有中文名 ────────────────────────────────
  const missingLabels: string[] = []
  for (const token of dictionary.allTokens) {
    const ext = getExt(token)
    if (!ext.label || ext.label.trim() === '') missingLabels.push(`${token.path.join('.')}（${token.filePath}）`)
  }
  if (missingLabels.length > 0) {
    throw new Error(`以下设计变量缺少中文名（$extensions["com.ddmc"].label）：\n${missingLabels.map((m) => `  - ${m}`).join('\n')}`)
  }

  // ── 组装 TokenEntry ──────────────────────────────────────────
  const entries: TokenEntry[] = dictionary.allTokens.map((token) => {
    const path = token.path as string[]
    const dotted = path.join('.')
    const type = (token.$type as string) ?? 'string'
    const ext = getExt(token)
    const tier = tierFromFilePath(token.filePath as string, srcDir)
    const entry: TokenEntry = {
      path: dotted,
      cssVar: `--${path.join('-')}`,
      tier,
      type,
      value: token.$value,
      label: ext.label!,
      provisional: ext.provisional ?? false,
      figmaPath: path.join('/'),
    }
    if (token.$description) entry.description = token.$description as string
    const utilities = computeUtilities(path, type)
    if (utilities) entry.utilities = utilities
    return entry
  })
  entries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))

  // 部分语义值互为别名（如 color.bg.brand-subtle 与 color.brand.subtle 同值），
  // 两者按各自类别规则都会想生成同名工具类（如 bg-brand-subtle）。按排序后的路径顺序，
  // 先出现的那个「拥有」这个工具类名，后出现的从自己的 utilities 里去掉，避免 theme.css 出现重复的
  // @utility 同名定义，也让 tokens.json 的 utilities 字段与 theme.css 实际生成的内容保持一致。
  const claimedUtilities = new Set<string>()
  for (const e of entries) {
    if (!e.utilities) continue
    const kept = e.utilities.filter((u) => !claimedUtilities.has(u))
    for (const u of kept) claimedUtilities.add(u)
    if (kept.length > 0) e.utilities = kept
    else delete e.utilities
  }

  const rawByPath = new Map(dictionary.allTokens.map((t) => [(t.path as string[]).join('.'), t]))

  // ── tokens.css：:root 下语义值 + 组件值（已解析，不出现原始值变量） ──
  const nonPrimitive = entries.filter((e) => e.tier !== 'primitive')
  const tokensCssLines = nonPrimitive.map((e) => `  ${e.cssVar}: ${cssValue(e.value, e.type)};`)
  const tokensCss = `:root {\n${tokensCssLines.join('\n')}\n}\n`

  // ── primitives.css：只含原始值，供文档站设计变量页使用 ──────────
  const primitiveEntries = entries.filter((e) => e.tier === 'primitive')
  const primitivesCssLines = primitiveEntries.map((e) => `  ${e.cssVar}: ${cssValue(e.value, e.type)};`)
  const primitivesCss = `:root {\n${primitivesCssLines.join('\n')}\n}\n`

  // ── theme.css：Tailwind v4 主题 + @utility（阶段方案 §3.3） ─────
  // font.family.* 没有语义层（naming.md §2.2：font 类别的语义值示例为空），
  // 但 §3.3 的 theme.css 骨架明确要求 --font-<名>，因此这里是唯一直接暴露原始值给 theme.css 的例外。
  const fontFamilyEntries = primitiveEntries.filter((e) => e.path.startsWith('font.family.'))
  const themeCss = buildThemeCss(nonPrimitive, fontFamilyEntries)

  // ── index.js / index.d.ts：vars（语义+组件，CSS 变量引用）、values（全部层级） ──
  const { js: indexJs, dts: indexDts } = buildIndex(entries)

  // ── tokens.json：共享接口 A ──────────────────────────────────
  const manifest: TokenManifest = { version: 1, generatedAt: new Date().toISOString(), tokens: entries }

  // ── figma/variables.json：按级别分三个集合，语义/组件保留别名写法 ──
  const figmaJson = buildFigmaVariables(entries, rawByPath)

  writeFile(join(outDir, 'tokens.css'), tokensCss)
  writeFile(join(outDir, 'primitives.css'), primitivesCss)
  writeFile(join(outDir, 'theme.css'), themeCss)
  writeFile(join(outDir, 'index.js'), indexJs)
  writeFile(join(outDir, 'index.d.ts'), indexDts)
  writeFile(join(outDir, 'tokens.json'), JSON.stringify(manifest, null, 2) + '\n')
  writeFile(join(outDir, 'figma/variables.json'), JSON.stringify(figmaJson, null, 2) + '\n')
}

function writeFile(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content)
}

// ============================================================
// theme.css
// ============================================================
function buildThemeCss(nonPrimitive: TokenEntry[], fontFamilyEntries: TokenEntry[]): string {
  const lines: string[] = []
  lines.push('@theme {')
  lines.push('  --*: initial;')
  lines.push('')

  // spacing：space.* 与 size.* 的并集（阶梯 + 带用途），去重按 tail
  const spacing = new Map<string, string>()
  for (const e of nonPrimitive) {
    if (e.type !== 'dimension') continue
    const path = e.path.split('.')
    if (path[0] !== 'space' && path[0] !== 'size') continue
    const tail = path.slice(1).join('-')
    spacing.set(tail, cssValue(e.value, e.type))
  }
  for (const [tail, value] of spacing) lines.push(`  --spacing-${tail}: ${value};`)
  lines.push('')

  // radius
  for (const e of nonPrimitive) {
    if (e.type !== 'dimension') continue
    const path = e.path.split('.')
    if (path[0] !== 'radius') continue
    lines.push(`  --radius-${path.slice(1).join('-')}: ${cssValue(e.value, e.type)};`)
  }
  lines.push('')

  // shadow
  for (const e of nonPrimitive) {
    const path = e.path.split('.')
    if (path[0] !== 'shadow') continue
    lines.push(`  --shadow-${path.slice(1).join('-')}: ${cssValue(e.value, e.type)};`)
  }
  lines.push('')

  // blur
  for (const e of nonPrimitive) {
    const path = e.path.split('.')
    if (path[0] !== 'blur') continue
    lines.push(`  --blur-${path.slice(1).join('-')}: ${cssValue(e.value, e.type)};`)
  }
  lines.push('')

  // font：font.family.* 没有语义层，按 §3.3 骨架直接暴露原始值（本函数唯一的原始值例外，见调用处注释）
  for (const e of fontFamilyEntries) {
    const tail = e.path.split('.').at(-1)
    lines.push(`  --font-${tail}: ${cssValue(e.value, e.type)};`)
  }
  lines.push('')

  lines.push('}')
  lines.push('')

  // ── 颜色 @utility（text-/bg-/border-/icon-） ─────────────────
  const cssProp: Record<string, string> = { text: 'color', bg: 'background-color', border: 'border-color', icon: 'color' }
  const seenUtility = new Set<string>()
  for (const e of nonPrimitive) {
    if (e.path.split('.')[0] !== 'color' || !e.utilities) continue
    for (const u of e.utilities) {
      if (seenUtility.has(u)) continue
      seenUtility.add(u)
      const kind = u.split('-')[0]!
      lines.push(`@utility ${u} {`)
      lines.push(`  ${cssProp[kind]}: var(${e.cssVar});`)
      lines.push('}')
    }
  }
  lines.push('')

  // ── 组合文字样式 @utility type-<样式> ────────────────────────
  // 引用 tokens.css 里已经生成好的组合变量（CSS font 简写：<字重> <字号>/<行高> <字族>），
  // 不把子字段展开成字面量——展开会绕过 tokens.css 的 CSS 变量，违反阶段方案 §3.3「主题里的值都引用
  // tokens.css 变量」的约束。若某个组合样式将来带 letter-spacing，需要 tokens.css 里也有对应变量
  // （如 --text-<样式>-letter-spacing）才能在这里引用；目前没有任何样式带 letter-spacing，不虚构。
  // 组件值也可以是 typography 类型（如 button.label-md），但它们的第一段是组件名而不是 "text"，
  // computeUtilities 不会为它们生成 type-* 工具类（按设计只在 vars.<组件>.<字段> 里以 CSS 变量引用使用）；
  // 这里按 utilities 是否存在跳过，不假设每个 typography 条目都有工具类。
  for (const e of nonPrimitive) {
    if (e.type !== 'typography' || !e.utilities) continue
    const u = e.utilities[0]!
    lines.push(`@utility ${u} {`)
    lines.push(`  font: var(${e.cssVar});`)
    lines.push('}')
  }
  lines.push('')

  // ── z-index @utility ─────────────────────────────────────────
  for (const e of nonPrimitive) {
    if (e.path.split('.')[0] !== 'z') continue
    const u = e.utilities![0]!
    lines.push(`@utility ${u} {`)
    lines.push(`  z-index: var(${e.cssVar});`)
    lines.push('}')
  }
  lines.push('')

  // ── opacity @utility ─────────────────────────────────────────
  for (const e of nonPrimitive) {
    if (e.path.split('.')[0] !== 'opacity') continue
    const u = e.utilities![0]!
    lines.push(`@utility ${u} {`)
    lines.push(`  opacity: var(${e.cssVar});`)
    lines.push('}')
  }

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
}

// ============================================================
// index.js / index.d.ts
// ============================================================
function buildIndex(entries: TokenEntry[]): { js: string; dts: string } {
  function setDeep(root: Record<string, unknown>, segs: string[], value: unknown): void {
    let cur = root
    for (let i = 0; i < segs.length - 1; i++) {
      const key = segmentToCamel(segs[i]!)
      cur[key] ??= {}
      cur = cur[key] as Record<string, unknown>
    }
    cur[segmentToCamel(segs.at(-1)!)] = value
  }

  const varsTree: Record<string, unknown> = {}
  const valuesTree: Record<string, unknown> = {}
  const valuesByTier: Record<Tier, Record<string, unknown>> = { primitive: {}, semantic: {}, component: {} }

  for (const e of entries) {
    const segs = e.path.split('.')
    if (e.tier !== 'primitive') setDeep(varsTree, segs, `var(${e.cssVar})`)
    setDeep(valuesTree, segs, e.value)
    setDeep(valuesByTier[e.tier], segs, e.value)
  }
  ;(valuesTree as Record<string, unknown>).primitive = valuesByTier.primitive
  ;(valuesTree as Record<string, unknown>).semantic = valuesByTier.semantic
  ;(valuesTree as Record<string, unknown>).component = valuesByTier.component

  const js = `// 由 packages/tokens/scripts/build.ts 生成，请勿手改。\nexport const vars = ${JSON.stringify(varsTree, null, 2)}\n\nexport const values = ${JSON.stringify(valuesTree, null, 2)}\n`

  function typeOf(v: unknown): string {
    if (typeof v === 'string') return JSON.stringify(v)
    if (typeof v === 'number') return 'number'
    if (typeof v === 'boolean') return 'boolean'
    if (Array.isArray(v)) return `[${v.map(() => 'string').join(', ')}]`
    if (v && typeof v === 'object') return objType(v as Record<string, unknown>)
    return 'unknown'
  }
  function objType(o: Record<string, unknown>): string {
    const fields = Object.entries(o)
      .map(([k, v]) => `${JSON.stringify(k)}: ${typeOf(v)}`)
      .join('; ')
    return `{ ${fields} }`
  }
  function varsDtsType(o: Record<string, unknown>): string {
    const fields = Object.entries(o)
      .map(([k, v]) => `${quoteKey(k)}: ${typeof v === 'object' && v !== null && !isLeafRecord(v) ? varsDtsType(v as Record<string, unknown>) : 'string'}`)
      .join('; ')
    return `{ ${fields} }`
  }
  function isLeafRecord(v: unknown): boolean {
    return typeof v === 'string'
  }
  function quoteKey(k: string): string {
    return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k)
  }

  const dts = `// 由 packages/tokens/scripts/build.ts 生成，请勿手改。\nexport declare const vars: ${varsDtsType(varsTree)}\nexport declare const values: ${objType(valuesTree)}\n`

  return { js, dts }
}

// ============================================================
// figma/variables.json
// ============================================================
function buildFigmaVariables(entries: TokenEntry[], rawByPath: Map<string, { original?: { $value?: unknown } }>): unknown {
  const collectionName: Record<Tier, string> = { primitive: 'Primitive', semantic: 'Semantic', component: 'Component' }
  const collections: Record<string, Record<string, unknown>> = { Primitive: {}, Semantic: {}, Component: {} }

  for (const e of entries) {
    const raw = rawByPath.get(e.path)
    const rawValue = raw?.original?.$value
    const isAlias = e.tier !== 'primitive' && (isAliasRef(rawValue) || (Array.isArray(rawValue) && rawValue.some(isAliasRef)) || (rawValue && typeof rawValue === 'object' && Object.values(rawValue).some(isAliasRef)))
    collections[collectionName[e.tier]]![e.figmaPath] = {
      $type: e.type,
      $value: isAlias ? rawValue : e.value,
      ...(e.description ? { $description: e.description } : {}),
      label: e.label,
    }
  }

  return { collections }
}

// ── CLI 入口 ─────────────────────────────────────────────────
const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`
if (isMain) {
  const pkgRoot = fileURLToPath(new URL('..', import.meta.url))
  build({ srcDir: join(pkgRoot, 'src'), outDir: join(pkgRoot, 'dist') })
    .then(() => console.log('设计变量构建完成：packages/tokens/dist/'))
    .catch((err) => {
      console.error(err instanceof Error ? err.message : err)
      process.exitCode = 1
    })
}
