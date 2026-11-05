// 弃用变量迁移脚本（阶段 2 任务 4 需求 2）：把 packages/*/src、apps/*/src 里对已弃用设计变量的
// 引用改写成替代变量，并打印/返回改动清单。改写范围严格对齐阶段方案 §4.2 的措辞——只处理
// Tailwind 工具类（如 `rounded-old` → `rounded-14`）与 `vars.<path>` 属性访问路径（如
// `vars.space.old` → `vars.space['9']`），不改写裸的 `var(--x)` CSS 变量引用：那种写法本来就该
// 改成引用 vars/工具类而不是直接量 CSS 变量本身，是否要保留由人工判断，token-lint 的
// TL_DEPRECATED 仍会对它报警告提醒。
//
// fix round 1（评审发现的一个 Critical、三个 Important）：
// 1. Critical——替代路径的叶子段是纯数字（如 "12"、"9"）时，不能无脑拼成 `vars.radius.12` 这种
//    点号写法：数字不是合法的 JS 标识符，`.18` 会被词法分析器当成数字字面量 0.18 吞掉，紧跟在
//    `vars.radius` 后面直接构成语法错误。改写时按"新段是否是合法标识符"决定用点号还是方括号，
//    需要方括号时优先沿用旧段的引号风格（旧段是方括号就用同一种引号，没有引号信息时默认单引号，
//    与仓库里 `vars.radius['12']` 这类既有写法一致）。
// 2. Important——不能对整份文件文本做正则替换（会连注释、无关内容一起改坏）：改成解析 TS AST，
//    只在真正的字符串/模板字面量节点（工具类）与 vars.* 属性访问节点（accessor）范围内改写；
//    CSS 只在 @apply 指令体范围内改写（选择器、声明值、注释都不会被触碰）。
// 3. Important——已弃用变量与替代变量的工具类形状对不上（数量不同）时，不再默默跳过：收集一条
//    中文提示（写清楚是哪个变量、哪些工具类没法自动配对），随结果返回并在 CLI 打印，需要人工确认。
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import ts from 'typescript'
import { loadTokenManifest, pathToAccessor, type TokenEntry, type TokenManifest } from '../src/manifest.js'

export interface MigrateChange {
  file: string
  /** 已弃用变量的路径 */
  path: string
  /** 替代变量的路径 */
  replacedBy: string
  /** 改写前的文本（工具类名，或源码里实际写的 "vars.<旧路径>" 表达式文本） */
  before: string
  /** 改写后的文本 */
  after: string
}

export interface MigrateResult {
  changes: MigrateChange[]
  filesChanged: string[]
  /** 已弃用变量与替代变量的工具类形状对不上、没法自动配对改写的中文提示（fix round 1 问题 3）；
   * 这些变量的工具类不会被自动改写，需要人工确认改成哪一个。 */
  warnings: string[]
}

export interface MigrateOptions {
  /** true 时只计算改动、返回/打印，不写回磁盘（fix round 1 问题 5a） */
  dryRun?: boolean
}

const SCAN_EXTENSIONS = ['.ts', '.tsx', '.css']
const SKIP_DIR_NAMES = new Set(['node_modules', 'dist'])

function walkFiles(dir: string): string[] {
  if (!existsSync(dir)) return []
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIR_NAMES.has(entry.name)) continue
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkFiles(full))
    else if (SCAN_EXTENSIONS.some((ext) => entry.name.endsWith(ext))) out.push(full)
  }
  return out.sort()
}

interface Rewrite {
  path: string
  replacedBy: string
  /** [旧工具类, 新工具类] 配对：只在新旧变量的 utilities 数量相同时按位置配对——这覆盖阶梯改名
   * 唯一的真实场景（同类别改名/合并，utilities 形状不变）；数量不同时不猜配对关系，进 warnings。 */
  utilityPairs: [string, string][]
  accessor: string
  newAccessor: string
}

/** 从清单里的 deprecated 字段推导出每一条要改写的规则；替代变量在清单里不存在时视为数据错误，
 * 直接抛出——迁移脚本不应该在半知半解的情况下改写文件。工具类形状对不上时不抛错，记一条中文
 * 提示进 warnings（fix round 1 问题 3）。 */
function buildRewrites(manifest: TokenManifest): { rewrites: Rewrite[]; warnings: string[] } {
  const byPath = new Map(manifest.tokens.map((t) => [t.path, t]))
  const rewrites: Rewrite[] = []
  const warnings: string[] = []
  for (const t of manifest.tokens) {
    if (!t.deprecated) continue
    const replacement = byPath.get(t.deprecated.replacedBy)
    if (!replacement) {
      throw new Error(`设计变量 ${t.path} 标记为已弃用（deprecated.replacedBy），但替代变量 ${t.deprecated.replacedBy} 在清单里不存在，无法迁移`)
    }
    let utilityPairs: [string, string][] = []
    if (t.utilities && t.utilities.length > 0) {
      if (replacement.utilities && replacement.utilities.length === t.utilities.length) {
        utilityPairs = t.utilities.map((u, i) => [u, replacement.utilities![i]!] as [string, string])
      } else {
        const newUtilList = replacement.utilities && replacement.utilities.length > 0 ? `（${replacement.utilities.join('、')}）` : '（没有工具类）'
        warnings.push(
          `设计变量 ${t.path} 的工具类（${t.utilities.join('、')}）无法自动改写：替代变量 ${replacement.path} 的工具类${newUtilList}` +
            `数量不一致，请人工确认改成哪一个`,
        )
      }
    }
    rewrites.push({
      path: t.path,
      replacedBy: replacement.path,
      utilityPairs,
      accessor: pathToAccessor(t.path),
      newAccessor: pathToAccessor(replacement.path),
    })
  }
  return { rewrites, warnings }
}

// ============================================================
// 精确改写：只在真正的字符串/模板字面量（工具类）与 vars.* 属性访问节点（accessor）范围内动手，
// 不对整份文件文本做正则替换（fix round 1 问题 2）。
// ============================================================

interface Span {
  start: number
  end: number
  text: string
}

type PendingChange = Omit<MigrateChange, 'file'>

const IDENT_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/
function isValidIdentifier(seg: string): boolean {
  return IDENT_RE.test(seg)
}

interface VarsPathSegment {
  name: string
  notation: 'dot' | 'bracket'
  /** 只有 notation 是 bracket 时才有值：源码里实际用的引号字符（' 或 "） */
  quote?: string
}

/** 从一个 PropertyAccessExpression/ElementAccessExpression 节点往回走，尝试还原它是不是一条
 * 完整的 `vars.<path>` 访问链（点号/方括号写法皆可、可以混用），是的话按顺序返回每一段的名字与
 * 原始写法；不是以标识符 `vars` 打底、或方括号的键不是字符串字面量（如 `vars[key]` 这种动态键，
 * 没法静态改写）都返回 null。 */
function extractVarsPath(node: ts.Node, sf: ts.SourceFile): VarsPathSegment[] | null {
  const segments: VarsPathSegment[] = []
  let cur: ts.Node = node
  for (;;) {
    if (ts.isPropertyAccessExpression(cur)) {
      segments.unshift({ name: cur.name.text, notation: 'dot' })
      cur = cur.expression
    } else if (ts.isElementAccessExpression(cur) && cur.argumentExpression && ts.isStringLiteral(cur.argumentExpression)) {
      const raw = cur.argumentExpression.getText(sf)
      segments.unshift({ name: cur.argumentExpression.text, notation: 'bracket', quote: raw[0] })
      cur = cur.expression
    } else {
      break
    }
  }
  if (ts.isIdentifier(cur) && cur.text === 'vars' && segments.length > 0) return segments
  return null
}

/**
 * 按新路径的每一段，参照旧路径对应位置的写法拼出替换文本（fix round 1 问题 1，Critical）：
 * - 新段不是合法标识符（如纯数字 "18"）：必须用方括号，引号取旧段方括号的引号（旧段是点号写法、
 *   没有引号信息时默认用单引号，跟仓库里 `vars.radius['12']` 这类既有写法一致）；
 * - 新段是合法标识符：沿用旧段的写法（旧段方括号就还用方括号+原引号，点号就还用点号——不因为
 *   "新段看起来可以用点号"就擅自切换记法，减少不必要的风格漂移）；
 * - 新旧路径段数不一致（弃用改变了路径深度，理论上不会发生）：不再尝试对应旧段，纯按"是否合法
 *   标识符"逐段决定，方括号统一用单引号。
 */
function formatAccessorReplacement(oldSegs: VarsPathSegment[], newSegs: string[]): string {
  const sameLength = oldSegs.length === newSegs.length
  const parts: string[] = ['vars']
  for (let i = 0; i < newSegs.length; i++) {
    const seg = newSegs[i]!
    const old = sameLength ? oldSegs[i] : undefined
    if (!isValidIdentifier(seg)) {
      const quote = old?.quote ?? "'"
      parts.push(`[${quote}${seg}${quote}]`)
    } else if (old?.notation === 'bracket') {
      parts.push(`[${old.quote}${seg}${old.quote}]`)
    } else {
      parts.push(`.${seg}`)
    }
  }
  return parts.join('')
}

// ============================================================
// final-fix A1（Critical）：整词匹配 Tailwind 工具类，不因共享前缀误伤
// ------------------------------------------------------------
// 旧实现用 `\b${oldUtil}\b` 做全局正则替换：`-` 在正则的 \b 判定里算"非单词字符"，"1" 是单词字符，
// 两者之间恰好构成一个 \b——于是 `\brounded-1\b` 会命中 "rounded-1-5" 的前半段（"1" 后面紧跟的
// "-5" 与 "1" 之间就有一个词边界），把半步命名（*-0-5、*-1-5，仓库既有命名约定）跟着改错。
// 改法：按空白把 className/@apply 指令体拆成一个个完整的类名 token，剥掉变体前缀
// （hover:、md: 等，可多段复合）、首尾 !important、开头的负号（-mt-1），只用剩下的"核心类名"
// 与已弃用工具类做精确字符串比较（不再是正则子串/边界匹配），命中后把核心替换成新工具类，
// 变体前缀、!、负号原样拼回去——与 tools/token-lint/src/checks.ts 的 splitVariants/
// extractUtilityTokens 是同一套归一化算法，但 packages/tokens 不能依赖 tools/**
// （依赖方向单向：tools/* 可以读任何包，包不能反过来读 tools），两处各自独立维护一份。
// ============================================================

/** 按方括号、圆括号外的冒号拆出变体前缀（`hover:md:rounded-1` → ['hover','md','rounded-1']）。 */
function splitVariants(token: string): string[] {
  const parts: string[] = []
  let depth = 0
  let current = ''
  for (const ch of token) {
    if (ch === '[' || ch === '(') depth++
    else if (ch === ']' || ch === ')') depth--
    if (ch === ':' && depth === 0) {
      parts.push(current)
      current = ''
    } else current += ch
  }
  parts.push(current)
  return parts
}

interface ClassToken {
  /** "hover:md:" 这样的复合变体前缀；没有变体时是空字符串 */
  variantPrefix: string
  /** Tailwind v3 写法：!放在核心类名前（!rounded-1） */
  bangBefore: boolean
  /** Tailwind v4 写法：!放在核心类名后（rounded-1!） */
  bangAfter: boolean
  /** 负值工具类的开头 -（-mt-1） */
  negative: boolean
  /** 剥掉变体前缀、!、负号之后剩下的核心类名，用来跟已弃用工具类精确比较 */
  core: string
}

function parseClassToken(token: string): ClassToken {
  const variants = splitVariants(token)
  const last = variants.at(-1) ?? ''
  const variantPrefix = variants.length > 1 ? variants.slice(0, -1).map((v) => `${v}:`).join('') : ''
  const bangBefore = last.startsWith('!')
  let core = bangBefore ? last.slice(1) : last
  const bangAfter = core.endsWith('!')
  if (bangAfter) core = core.slice(0, -1)
  const negative = core.startsWith('-')
  if (negative) core = core.slice(1)
  return { variantPrefix, bangBefore, bangAfter, negative, core }
}

function formatClassToken(t: ClassToken, core: string): string {
  return `${t.variantPrefix}${t.bangBefore ? '!' : ''}${t.negative ? '-' : ''}${core}${t.bangAfter ? '!' : ''}`
}

const QUOTE_CHARS = new Set(['"', "'", '`'])

/** 在一段文本（字符串/模板字面量的原始文本，或 CSS @apply 的指令体）里，按空白拆出每一个完整的
 * Tailwind 类名 token，只在剥掉变体前缀/!/负号后的核心类名与某条弃用规则的旧工具类精确相等时才
 * 改写——不再是子串/词边界匹配，"rounded-1-5" 的核心类名是 "rounded-1-5" 本身，永远不会等于
 * "rounded-1"，天然不会被误伤。一段文本可能同时命中好几条弃用规则的好几个 token。
 *
 * 调用方传入的 text 对字符串/模板字面量节点是 `node.getText(sf)`——包含首尾定界符（引号或反引号），
 * 因为替换结果要整段拼回原始源码（含定界符）的位置。按空白分词前先剥掉这一对定界符（不剥的话
 * 头一个/最后一个类名会被定界符粘在一起，永远匹配不上），分词、改写完再原样拼回去；CSS 的
 * @apply 指令体没有定界符，首尾字符不会命中判断，整段直接分词。已知局限：带插值的模板字符串
 * （TemplateHead/Middle/Tail，如 `` `p-3 ${x}` `` 里紧贴反引号/`${`/`}` 的类名）不会被这一层
 * 剥离覆盖，仍可能因为定界符粘连而漏改——现有测试与真实代码里的 Tailwind 类名都不是这种写法，
 * 不在本次修复范围内。 */
function rewriteUtilitiesInText(text: string, rewrites: Rewrite[]): { text: string; changes: PendingChange[] } {
  const changes: PendingChange[] = []
  const byOldUtil = new Map<string, { newUtil: string; path: string; replacedBy: string }>()
  for (const rw of rewrites) {
    for (const [oldUtil, newUtil] of rw.utilityPairs) byOldUtil.set(oldUtil, { newUtil, path: rw.path, replacedBy: rw.replacedBy })
  }

  const first = text.length >= 2 ? text[0] : undefined
  const hasQuotePair = first !== undefined && QUOTE_CHARS.has(first) && text.at(-1) === first
  const prefix = hasQuotePair ? first! : ''
  const inner = hasQuotePair ? text.slice(1, -1) : text

  const rewrittenInner = inner.replace(/\S+/g, (token) => {
    const parsed = parseClassToken(token)
    const hit = byOldUtil.get(parsed.core)
    if (!hit) return token
    const after = formatClassToken(parsed, hit.newUtil)
    changes.push({ path: hit.path, replacedBy: hit.replacedBy, before: token, after })
    return after
  })
  return { text: prefix + rewrittenInner + prefix, changes }
}

/**
 * 扫描一份 TS/TSX 源码的 AST，只在真正的字符串/模板字面量节点（工具类）与 vars.* 属性访问链节点
 * （accessor）上收集改写——不是对整份文件文本做正则替换，注释、这两类节点之外恰好出现的同名文本
 * 都不会被触碰（fix round 1 问题 2）。返回一组按源码位置的、不重叠的 {start, end, text} 替换区间。
 */
function collectTsSpans(sf: ts.SourceFile, rewrites: Rewrite[]): { spans: Span[]; changes: PendingChange[] } {
  const spans: Span[] = []
  const changes: PendingChange[] = []

  const handleLiteral = (node: ts.Node): void => {
    const raw = node.getText(sf)
    const { text: newText, changes: literalChanges } = rewriteUtilitiesInText(raw, rewrites)
    if (newText !== raw) {
      spans.push({ start: node.getStart(sf), end: node.getEnd(), text: newText })
      changes.push(...literalChanges)
    }
  }

  const visit = (node: ts.Node): void => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      handleLiteral(node)
      return // 字符串/模板字面量是叶子，没有需要继续下钻的子节点
    }
    if (ts.isTemplateExpression(node)) {
      handleLiteral(node.head)
      for (const span of node.templateSpans) {
        visit(span.expression) // 插值表达式里可能还有别的字符串/vars.* 访问
        handleLiteral(span.literal)
      }
      return
    }
    if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) {
      const extracted = extractVarsPath(node, sf)
      if (extracted) {
        const accessor = extracted.map((s) => s.name).join('.')
        const rw = rewrites.find((r) => r.accessor === accessor)
        if (rw) {
          const replacement = formatAccessorReplacement(extracted, rw.newAccessor.split('.'))
          const before = node.getText(sf)
          if (replacement !== before) {
            spans.push({ start: node.getStart(sf), end: node.getEnd(), text: replacement })
            changes.push({ path: rw.path, replacedBy: rw.replacedBy, before, after: replacement })
          }
          return // 已经按完整链改写，不再往子节点（更短的前缀链）继续找
        }
        // extracted 但没有命中任何弃用路径（比如 vars.radius.old.foo 这种更长的链）：
        // 不 return，继续往下钻，让内层真正对应弃用路径的子链（vars.radius.old）有机会被匹配到。
      }
    }
    ts.forEachChild(node, visit)
  }

  visit(sf)
  return { spans, changes }
}

/** 把一组 {start, end, text} 替换区间应用到原文本——按起始位置倒序处理，保证前面区间的偏移量
 * 不会被后面的替换改变长度而打乱。 */
function applySpans(text: string, spans: Span[]): string {
  let out = text
  for (const s of [...spans].sort((a, b) => b.start - a.start)) {
    out = out.slice(0, s.start) + s.text + out.slice(s.end)
  }
  return out
}

/** CSS 文件里只有 @apply 指令体会出现 Tailwind 工具类（声明值是 var()/像素/颜色等，选择器是
 * CSS 选择器，都不会出现工具类名）：先把注释整体抹掉（保留换行、位置不变，避免匹配到注释里提到
 * 的工具类名——与 tools/token-lint 的 scan-css.ts 同一手法），再只在 @apply 指令体范围内做整词
 * 替换（fix round 1 问题 2）。 */
function rewriteCssText(text: string, rewrites: Rewrite[]): { text: string; changes: PendingChange[] } {
  const spans: Span[] = []
  const changes: PendingChange[] = []
  const blank = (s: string): string => s.replace(/[^\n]/g, ' ')
  const noComments = text.replace(/\/\*[\s\S]*?\*\//g, blank)
  for (const m of noComments.matchAll(/@apply\s+([^;}]+)/g)) {
    const body = m[1]!
    const { text: newBody, changes: bodyChanges } = rewriteUtilitiesInText(body, rewrites)
    if (newBody !== body) {
      const start = (m.index ?? 0) + m[0].indexOf(body)
      spans.push({ start, end: start + body.length, text: newBody })
      changes.push(...bodyChanges)
    }
  }
  return { text: applySpans(text, spans), changes }
}

/**
 * 对一份 TokenManifest 执行迁移：扫描 targetDirs（通常是各包/app 的 src 目录）下的 .ts/.tsx/.css
 * 文件，把已弃用变量的 Tailwind 工具类与 `vars.*` 路径改写成替代项，返回改动清单；`dryRun: true`
 * 时只计算不写回磁盘（fix round 1 问题 5a）。没有任何已弃用变量时直接返回空结果，不遍历文件系统
 * （真实仓库今天就是这种情况）。
 */
export function migrate(manifest: TokenManifest, targetDirs: string[], options: MigrateOptions = {}): MigrateResult {
  const { rewrites, warnings } = buildRewrites(manifest)
  if (rewrites.length === 0) return { changes: [], filesChanged: [], warnings }

  const files = targetDirs.flatMap((d) => walkFiles(d))
  const changes: MigrateChange[] = []
  const filesChanged: string[] = []

  for (const file of files) {
    const text = readFileSync(file, 'utf8')
    let nextText = text
    let fileChanges: PendingChange[] = []

    if (/\.tsx?$/.test(file)) {
      const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
      const { spans, changes: astChanges } = collectTsSpans(sf, rewrites)
      if (spans.length > 0) {
        nextText = applySpans(text, spans)
        fileChanges = astChanges
      }
    } else if (file.endsWith('.css')) {
      const result = rewriteCssText(text, rewrites)
      if (result.text !== text) {
        nextText = result.text
        fileChanges = result.changes
      }
    }

    if (fileChanges.length > 0) {
      if (!options.dryRun) writeFileSync(file, nextText)
      filesChanged.push(file)
      for (const c of fileChanges) changes.push({ file, ...c })
    }
  }

  return { changes, filesChanged, warnings }
}

/** packages/、apps/ 下每个包各自的 src 目录（不存在就跳过），阶段方案 §4.2 明确的迁移范围——
 * 不含 content/pages 草稿、tools/**、apps/*\/scripts/**：弃用迁移只针对组件库自身的引用代码。 */
function findSrcDirs(repoRoot: string, group: 'packages' | 'apps'): string[] {
  const base = join(repoRoot, group)
  if (!existsSync(base)) return []
  return readdirSync(base, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => join(base, e.name, 'src'))
    .filter((d) => existsSync(d))
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
if (isMain) {
  const dryRun = process.argv.slice(2).includes('--dry-run')
  const repoRoot = fileURLToPath(new URL('../../../', import.meta.url))
  const manifest = loadTokenManifest()
  const dirs = [...findSrcDirs(repoRoot, 'packages'), ...findSrcDirs(repoRoot, 'apps')]
  const result = migrate(manifest, dirs, { dryRun })
  for (const w of result.warnings) console.warn(`⚠ ${w}`)
  if (result.changes.length === 0) {
    console.log('没有发现对已弃用设计变量的引用，无需迁移。')
  } else {
    const suffix = dryRun ? '（--dry-run：以上改动未写入磁盘）' : ''
    console.log(`共改写 ${result.changes.length} 处、涉及 ${result.filesChanged.length} 个文件：${suffix}`)
    for (const c of result.changes) {
      console.log(`  ${c.file}：${c.before} → ${c.after}（${c.path} 已弃用，替代变量 ${c.replacedBy}）`)
    }
  }
}
