// Figma 变量核对（阶段 2 任务 6）：设计负责人用某个插件把 Figma 里的变量导出成 JSON，这里跟
// packages/tokens/dist/figma/{primitive,semantic,component}.json（设计变量构建生成的回写文件）
// 逐条比对，输出缺失/多余/取值不同/别名不同四类差异。composite.json 不参与——那些类型（文字样式/
// 投影/渐变）在 Figma 里不是"变量"，导入插件也不会去动它们（见 docs/guides/figma-writeback.md §3）。
//
// 我们没法要求设计负责人用某个特定插件导出，所以支持两种输入形状（自动识别，不猜第三种）：
//   (a) 嵌套 DTCG：与我们回写文件同构的按路径分段嵌套对象，叶子是 { $type, $value, … }。
//   (b) 扁平映射：{ "color/text/primary": "#1A1A1A" }（斜杠路径），或点号路径的等价写法。
// 格式 (b) 没有"别名"这个概念（导出的都是字面量），所以"别名不同"这一类只在格式 (a) 下才可能出现。
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { readJsonFile } from './json-file.js'

export type FigmaExportFormat = 'nested-dtcg' | 'flat-slash' | 'flat-dot'

/** 一个变量路径（点分）对应的取值——只保留比对需要的字段，取值可能是字面量，也可能是格式 (a) 下
 * 形如 "{a.b.c}" 的别名引用字符串，原样保留，解析别名是比对时按需做的事，不在这里做。 */
interface FlatToken {
  value: unknown
}

export interface ValueDiff {
  path: string
  /** 已解析别名、颜色已归一化之前的原始比较结果——展示时保留各自的原始表示，方便设计负责人核对 */
  codeValue: unknown
  figmaValue: unknown
}

export interface AliasDiff {
  path: string
  codeTarget: string
  figmaTarget: string
}

export interface CompareResult {
  format: FigmaExportFormat
  /** 设计变量里有、Figma 导出里没有的路径（已排序） */
  missing: string[]
  /** Figma 导出里有、设计变量里没有的路径（已排序） */
  extra: string[]
  /** 两边都有，解析别名、归一化颜色之后取值仍不同（按路径排序） */
  valueDiffs: ValueDiff[]
  /** 两边都有、都是别名（只在格式 a 下可能），但指向的目标路径不同（按路径排序） */
  aliasDiffs: AliasDiff[]
}

const ALIAS_RE = /^\{([^{}]+)\}$/

function isAlias(v: unknown): v is string {
  return typeof v === 'string' && ALIAS_RE.test(v)
}

function aliasTarget(v: string): string {
  return ALIAS_RE.exec(v)![1]!
}

function isTokenLeaf(node: unknown): node is { $value: unknown } {
  return !!node && typeof node === 'object' && !Array.isArray(node) && '$type' in (node as Record<string, unknown>)
}

/** 按路径段递归把一棵嵌套 DTCG 树摊平成 "点分路径 → 取值"；与 figma-writeback.test.ts 里
 * collectTokens 的判定标准一致（带 $type 的节点就是叶子，不再往下走）。 */
function flattenDtcg(tree: unknown, prefix: string[] = [], out: Map<string, FlatToken> = new Map()): Map<string, FlatToken> {
  if (!tree || typeof tree !== 'object' || Array.isArray(tree)) return out
  for (const [key, value] of Object.entries(tree as Record<string, unknown>)) {
    if (isTokenLeaf(value)) {
      out.set([...prefix, key].join('.'), { value: value.$value })
    } else if (value && typeof value === 'object') {
      flattenDtcg(value, [...prefix, key], out)
    }
  }
  return out
}

/** 读取 dist/figma/{primitive,semantic,component}.json 三个文件，摊平合并成一份 "点分路径 → 取值"
 * 的映射——三个文件的路径本来就互不重叠（同一份设计变量清单里每个点分路径只属于一个 tier），
 * 别名可能跨文件（语义值引用原始值、组件值引用语义值），合并成一份映射后解析别名不用关心跨文件。 */
export function loadCodeSideTokens(codeDir: string): Map<string, FlatToken> {
  const out = new Map<string, FlatToken>()
  for (const file of ['primitive.json', 'semantic.json', 'component.json']) {
    const full = join(codeDir, file)
    if (!existsSync(full)) {
      throw new Error(`缺少设计变量回写文件：${full}（请先运行 pnpm tokens:build）`)
    }
    flattenDtcg(readJsonFile(full, 'Figma 回写文件'), [], out)
  }
  return out
}

/** 递归判断一个节点是不是"看起来像 DTCG 树"：只要某处有一个带 $type 的 token 叶子就算——
 * 扁平映射的取值只会是字符串/数字/布尔字面量，不会有这种带 $ 前缀字段的嵌套对象。 */
function looksLikeDtcg(node: unknown): boolean {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return false
  for (const value of Object.values(node as Record<string, unknown>)) {
    if (isTokenLeaf(value)) return true
    if (value && typeof value === 'object' && !Array.isArray(value) && looksLikeDtcg(value)) return true
  }
  return false
}

/** 自动识别核对文件的格式：嵌套 DTCG，或扁平映射（键里带 "/" 就当斜杠路径，否则当点号路径）。 */
export function detectFormat(data: unknown): FigmaExportFormat {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('核对文件的顶层必须是一个 JSON 对象')
  }
  if (looksLikeDtcg(data)) return 'nested-dtcg'
  const keys = Object.keys(data as Record<string, unknown>)
  return keys.some((k) => k.includes('/')) ? 'flat-slash' : 'flat-dot'
}

/** 按识别出的格式把核对文件摊平成与 loadCodeSideTokens 相同形状的 "点分路径 → 取值" 映射。 */
export function flattenFigmaExport(data: unknown, format: FigmaExportFormat): Map<string, FlatToken> {
  if (format === 'nested-dtcg') return flattenDtcg(data)
  const sep = format === 'flat-slash' ? '/' : '.'
  const out = new Map<string, FlatToken>()
  for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
    out.set(key.split(sep).join('.'), { value })
  }
  return out
}

const MAX_ALIAS_DEPTH = 20

/** 解析别名到最终字面量，跨文件、可多跳，与 loadCodeSideTokens 合并出的映射配合使用；目标不存在或
 * 层数过深（大概率是循环引用，我们自己的回写文件不会出现，但这里读的是外部数据，不能假设它干净）
 * 时不抛异常中断整个核对，只把情况原样写进返回的字符串里，让这处比对自然地表现成"取值不同"。 */
function resolveValue(map: Map<string, FlatToken>, raw: unknown, depth = 0): unknown {
  if (!isAlias(raw)) return raw
  if (depth >= MAX_ALIAS_DEPTH) return `${raw}（解析层数过深，可能存在循环引用）`
  const token = map.get(aliasTarget(raw))
  if (!token) return `${raw}（别名指向的路径不在比对范围内，无法解析）`
  return resolveValue(map, token.value, depth + 1)
}

const HEX_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/

/** 颜色归一化：忽略十六进制大小写；6 位（无透明度）与 8 位（透明度 FF）视为同一个颜色；
 * 3 位简写展开成 6 位。不是十六进制颜色字符串时返回 null，交给调用方按原样比较。 */
function normalizeColor(v: string): string | null {
  const m = HEX_RE.exec(v.trim())
  if (!m) return null
  let hex = m[1]!
  if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('')
  const rgb = hex.slice(0, 6).toUpperCase()
  const alpha = hex.length === 8 ? hex.slice(6, 8).toUpperCase() : 'FF'
  return alpha === 'FF' ? `#${rgb}` : `#${rgb}${alpha}`
}

function valuesEqual(a: unknown, b: unknown): boolean {
  if (typeof a === 'string' && typeof b === 'string') {
    const na = normalizeColor(a)
    const nb = normalizeColor(b)
    if (na !== null && nb !== null) return na === nb
    return a === b
  }
  return a === b
}

/** 核对的主逻辑：给定已经摊平好的两份映射，逐个共同路径比较，产出四类差异。missing/extra 直接是
 * 集合差；common 路径先看"两边都是别名但指向不同目标"（只有格式 (a) 才有意义，格式 (b) 的取值
 * 永远是字面量），命中就归入别名不同、不再继续比较取值——即使解析后的字面量恰好相等，指向的目标
 * 不一样也值得报出来（原始值将来改了，两边就会分道扬镳）；否则解析两边别名到字面量、归一化颜色后
 * 比较。 */
export function compareFigmaVariables(
  codeMap: Map<string, FlatToken>,
  figmaMap: Map<string, FlatToken>,
  format: FigmaExportFormat,
): CompareResult {
  const codePaths = [...codeMap.keys()]
  const figmaSet = new Set(figmaMap.keys())
  const codeSet = new Set(codePaths)

  const missing = codePaths.filter((p) => !figmaSet.has(p)).sort()
  const extra = [...figmaMap.keys()].filter((p) => !codeSet.has(p)).sort()

  const valueDiffs: ValueDiff[] = []
  const aliasDiffs: AliasDiff[] = []

  const common = codePaths.filter((p) => figmaSet.has(p)).sort()
  for (const path of common) {
    const codeRaw = codeMap.get(path)!.value
    const figmaRaw = figmaMap.get(path)!.value

    if (format === 'nested-dtcg' && isAlias(codeRaw) && isAlias(figmaRaw)) {
      const codeTarget = aliasTarget(codeRaw)
      const figmaTarget = aliasTarget(figmaRaw)
      if (codeTarget !== figmaTarget) {
        aliasDiffs.push({ path, codeTarget, figmaTarget })
        continue
      }
    }

    const codeValue = resolveValue(codeMap, codeRaw)
    const figmaValue = format === 'nested-dtcg' ? resolveValue(figmaMap, figmaRaw) : figmaRaw
    if (!valuesEqual(codeValue, figmaValue)) {
      valueDiffs.push({ path, codeValue, figmaValue })
    }
  }

  return { format, missing, extra, valueDiffs, aliasDiffs }
}

/** 端到端入口：读代码侧三个回写文件 + 核对文件，识别格式后跑比对。cli.ts 与测试都从这里进入。 */
export function compareFigmaFile(codeDir: string, figmaFilePath: string): CompareResult {
  const codeMap = loadCodeSideTokens(codeDir)
  const figmaData = readJsonFile(figmaFilePath, '核对文件')
  const format = detectFormat(figmaData)
  const figmaMap = flattenFigmaExport(figmaData, format)
  return compareFigmaVariables(codeMap, figmaMap, format)
}

export function hasDifferences(result: CompareResult): boolean {
  return result.missing.length > 0 || result.extra.length > 0 || result.valueDiffs.length > 0 || result.aliasDiffs.length > 0
}

const FORMAT_LABEL: Record<FigmaExportFormat, string> = {
  'nested-dtcg': '嵌套 DTCG（与回写文件同构）',
  'flat-slash': '扁平映射（斜杠路径，如 "color/text/primary"）',
  'flat-dot': '扁平映射（点号路径，如 "color.text.primary"）',
}

function formatValue(v: unknown): string {
  return typeof v === 'string' ? v : JSON.stringify(v)
}

/** 中文报告：按缺失/多余/取值不同/别名不同分组，每条带路径，末尾给出差异总数与结论。 */
export function formatCompareReport(result: CompareResult): string {
  const lines: string[] = []
  lines.push(`检测到核对文件格式：${FORMAT_LABEL[result.format]}`)
  lines.push('')

  lines.push(`缺失（设计变量里有，Figma 导出里没有）：${result.missing.length} 项`)
  for (const p of result.missing) lines.push(`  - ${p}`)
  lines.push('')

  lines.push(`多余（Figma 导出里有，设计变量里没有）：${result.extra.length} 项`)
  for (const p of result.extra) lines.push(`  - ${p}`)
  lines.push('')

  lines.push(`取值不同：${result.valueDiffs.length} 项`)
  for (const d of result.valueDiffs) lines.push(`  - ${d.path}：设计变量 ${formatValue(d.codeValue)}，Figma ${formatValue(d.figmaValue)}`)
  lines.push('')

  lines.push(`别名不同：${result.aliasDiffs.length} 项`)
  for (const d of result.aliasDiffs) lines.push(`  - ${d.path}：设计变量指向 ${d.codeTarget}，Figma 指向 ${d.figmaTarget}`)

  const total = result.missing.length + result.extra.length + result.valueDiffs.length + result.aliasDiffs.length
  lines.push('')
  lines.push(total === 0 ? '核对完成：设计变量与 Figma 导出完全一致。' : `核对完成：共发现 ${total} 处差异。`)
  return lines.join('\n')
}
