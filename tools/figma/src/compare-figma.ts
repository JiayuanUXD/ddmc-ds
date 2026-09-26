// Figma 变量核对（阶段 2 任务 6，fix round 1 修订）：设计负责人用某个插件把 Figma 里的变量导出成
// JSON，这里跟 packages/tokens/dist/figma/{primitive,semantic,component}.json（设计变量构建生成的
// 回写文件）逐条比对，输出缺失/多余/取值不同/别名不同四类差异。composite.json 不参与——那些类型
// （文字样式/投影/渐变）在 Figma 里不是"变量"，导入插件也不会去动它们（见
// docs/guides/figma-writeback.md §3）。
//
// 我们没法要求设计负责人用某个特定插件导出，所以支持三种叶子形状（自动识别，不猜第四种）：
//   (a) 嵌套 DTCG：与我们回写文件同构的按路径分段嵌套对象，叶子是 { $type, $value, … }。
//   (b) Tokens Studio 原生格式：叶子是 { value, type }（没有 $ 前缀），插件"导出为 DTCG"之外
//       也可能直接吐出它自己内部的这套格式。
//   (c) 扁平映射：{ "color/text/primary": "#1A1A1A" }（斜杠路径），或点号路径的等价写法。
// (a)/(b) 都支持别名（"{a.b.c}" 形式的引用字符串），"别名不同"这一类只在这两种格式下才可能出现；
// (c) 没有别名概念，导出的都是字面量。
//
// fix round 1（针对真实插件导出的三处误报 + 一处数据丢失，见 task-6-report.md「## Fix round 1」）：
//   - 数字与颜色比较前先归一化（9 vs "9px"；rgba(...) vs #RRGGBBAA），不再逐字比较；
//   - 支持一次传入多个核对文件（每个文件各自识别格式后摊平再合并），并能剥掉一层"按集合分组"的
//     包裹对象（键是 Primitive/Semantic/Component，大小写不限，可带 "/Light" 之类模式后缀）；
//   - 任何格式里"形状既不是变量叶子也不是分组"的条目不再静默消失，收进中文告警。
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { readJsonFile } from './json-file.js'

export type FigmaExportFormat = 'nested-dtcg' | 'tokens-studio' | 'flat-slash' | 'flat-dot'

/** 一个变量路径（点分）对应的取值——只保留比对需要的字段，取值可能是字面量，也可能是格式
 * (a)/(b) 下形如 "{a.b.c}" 的别名引用字符串，原样保留，解析别名是比对时按需做的事，不在这里做。 */
interface FlatToken {
  value: unknown
}

export interface ValueDiff {
  path: string
  /** 已解析别名、归一化数字/颜色之前的原始比较结果——展示时保留各自的原始表示，方便设计负责人核对 */
  codeValue: unknown
  figmaValue: unknown
}

export interface AliasDiff {
  path: string
  codeTarget: string
  figmaTarget: string
  /** fix round 1：即使这条只报"别名不同"，也把两边解析到的最终字面量带出来，不用再手动去查
   * codeTarget/figmaTarget 各自指向的取值是什么 */
  codeResolved: unknown
  figmaResolved: unknown
}

/** 一个输入文件识别出的格式（多文件时每个文件独立识别，见 compareFigmaFiles） */
export interface FileFormat {
  file: string
  format: FigmaExportFormat
}

export interface CompareResult {
  /** 每个输入文件各自识别出的格式，按传入顺序 */
  formats: FileFormat[]
  /** 设计变量里有、Figma 导出里没有的路径（已排序） */
  missing: string[]
  /** Figma 导出里有、设计变量里没有的路径（已排序） */
  extra: string[]
  /** 两边都有，解析别名、归一化数字/颜色之后取值仍不同（按路径排序） */
  valueDiffs: ValueDiff[]
  /** 两边都有、都是别名（只在 (a)/(b) 格式下可能），但指向的目标路径不同（按路径排序） */
  aliasDiffs: AliasDiff[]
  /** 中文告警：跨文件路径冲突、识别不出形状被跳过的条目——不算比对差异，但要让人知道
   * 数据没有被悄悄吞掉（fix round 1） */
  warnings: string[]
}

const ALIAS_RE = /^\{([^{}]+)\}$/

function isAlias(v: unknown): v is string {
  return typeof v === 'string' && ALIAS_RE.test(v)
}

function aliasTarget(v: string): string {
  return ALIAS_RE.exec(v)![1]!
}

/** 支持别名语法、也支持"别名不同"这一类判定的格式——嵌套 DTCG 与 Tokens Studio 原生都是"取值可以
 * 是引用另一个变量的字符串"，扁平映射没有这个概念（导出的都是字面量）。 */
function supportsAlias(format: FigmaExportFormat): boolean {
  return format === 'nested-dtcg' || format === 'tokens-studio'
}

function isDtcgLeaf(node: unknown): node is { $value: unknown } {
  return !!node && typeof node === 'object' && !Array.isArray(node) && '$type' in (node as Record<string, unknown>)
}

/** Tokens Studio 自己的原生格式（不是"导出为 DTCG"时）：叶子是 { value, type }，没有 $ 前缀
 * （fix round 1 新支持的第三种格式）。要求同时有 value 与 type 两个字段，避免把恰好带一个叫
 * "value" 的字段的无关对象也误认成变量叶子。 */
function isTokensStudioLeaf(node: unknown): node is { value: unknown } {
  return (
    !!node &&
    typeof node === 'object' &&
    !Array.isArray(node) &&
    'value' in (node as Record<string, unknown>) &&
    'type' in (node as Record<string, unknown>)
  )
}

/** 递归找树里第一处能识别出的叶子形状，用来判定整份文件（或剥掉包裹层之后的一个分支）是哪种格式；
 * 一处都找不到就说明这不是"嵌套树"，交给调用方按扁平映射处理。 */
function detectNestedLeafKind(node: unknown): 'nested-dtcg' | 'tokens-studio' | null {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return null
  for (const value of Object.values(node as Record<string, unknown>)) {
    if (isDtcgLeaf(value)) return 'nested-dtcg'
    if (isTokensStudioLeaf(value)) return 'tokens-studio'
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const found = detectNestedLeafKind(value)
      if (found) return found
    }
  }
  return null
}

/** 自动识别核对文件的格式：嵌套 DTCG／Tokens Studio 原生／扁平映射（键里带 "/" 就当斜杠路径，
 * 否则当点号路径）。 */
export function detectFormat(data: unknown): FigmaExportFormat {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('核对文件的顶层必须是一个 JSON 对象')
  }
  const kind = detectNestedLeafKind(data)
  if (kind) return kind
  const keys = Object.keys(data as Record<string, unknown>)
  return keys.some((k) => k.includes('/')) ? 'flat-slash' : 'flat-dot'
}

/** 按路径段递归把一棵嵌套树（DTCG 或 Tokens Studio 原生）摊平成 "点分路径 → 取值"；碰到既不是
 * 两种叶子之一、也不是能继续往下走的分组对象的节点（裸标量、数组……）不静默丢弃，记进
 * unrecognized（fix round 1：以前这种节点会被 flattenDtcg 的判断直接跳过，数据无声消失）。 */
function flattenNestedTree(tree: unknown, prefix: string[], out: Map<string, FlatToken>, unrecognized: string[]): void {
  if (!tree || typeof tree !== 'object' || Array.isArray(tree)) return
  for (const [key, value] of Object.entries(tree as Record<string, unknown>)) {
    const path = [...prefix, key]
    if (isDtcgLeaf(value)) {
      out.set(path.join('.'), { value: value.$value })
    } else if (isTokensStudioLeaf(value)) {
      out.set(path.join('.'), { value: value.value })
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      flattenNestedTree(value, path, out, unrecognized)
    } else {
      unrecognized.push(path.join('.'))
    }
  }
}

/** 按识别出的格式把一份数据摊平成 "点分路径 → 取值" 的映射，同时收集识别不出形状的条目路径
 * （fix round 1）。嵌套树两种格式（DTCG／Tokens Studio）共用同一套递归摊平；扁平映射按分隔符
 * 切分路径，取值理应是字面量——如果是对象/数组，说明这一条不符合"扁平映射"的形状，同样记进
 * unrecognized，不当成一个字面量硬塞进结果里。 */
export function flattenFigmaExport(data: unknown, format: FigmaExportFormat): { map: Map<string, FlatToken>; unrecognized: string[] } {
  const map = new Map<string, FlatToken>()
  const unrecognized: string[] = []
  if (format === 'nested-dtcg' || format === 'tokens-studio') {
    flattenNestedTree(data, [], map, unrecognized)
    return { map, unrecognized }
  }
  const sep = format === 'flat-slash' ? '/' : '.'
  for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
    const path = key.split(sep).join('.')
    if (value !== null && typeof value === 'object') {
      unrecognized.push(path)
    } else {
      map.set(path, { value })
    }
  }
  return { map, unrecognized }
}

const COLLECTION_NAMES = new Set(['primitive', 'semantic', 'component'])

/** 包裹层键名 → 去掉可选的 "/模式" 后缀（如 "Primitive/Light" 的 "/Light"）、转小写后的集合名；
 * 不是我们认识的集合名就返回 null。 */
function collectionBaseName(key: string): string | null {
  const base = key.split('/')[0]!.trim().toLowerCase()
  return COLLECTION_NAMES.has(base) ? base : null
}

/** 把多个原始 JSON 子树按键递归合并成一棵树：两边同一个键都指向"可以继续往下走的分组对象"时
 * 递归合并（比如 Primitive 与 Semantic 都往 "color" 这个分组底下塞了不同的子路径，需要合并成同一个
 * "color" 分组，而不是后者整个覆盖前者），否则后者覆盖前者。用于剥掉"集合名包裹层"后，把
 * Primitive/Semantic/Component 各自的子树拼回一棵树，跟不带包裹层时的输入形状一致，可以直接复用
 * 同一套格式识别 + 摊平逻辑。 */
function mergeTreesInto(target: Record<string, unknown>, source: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(source)) {
    const existing = target[key]
    const bothPlainObjects =
      existing && typeof existing === 'object' && !Array.isArray(existing) && value && typeof value === 'object' && !Array.isArray(value)
    if (bothPlainObjects) mergeTreesInto(existing as Record<string, unknown>, value as Record<string, unknown>)
    else target[key] = value
  }
}

/** 顶层键如果清一色是我们的集合名（Primitive/Semantic/Component，大小写不限，可带 "/Light" 这种
 * 模式后缀），就认定这是"按集合分组"的包裹层，剥掉它、把几个集合的子树合并回一棵树；顶层键只要有
 * 一个不是集合名，就不当包裹层处理，返回 null（最常见的情况：本来就没有包裹层，原样使用）。 */
function stripCollectionWrapper(data: unknown): Record<string, unknown> | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null
  const entries = Object.entries(data as Record<string, unknown>)
  if (entries.length === 0 || !entries.every(([key]) => collectionBaseName(key) !== null)) return null
  const merged: Record<string, unknown> = {}
  for (const [, value] of entries) {
    if (value && typeof value === 'object' && !Array.isArray(value)) mergeTreesInto(merged, value as Record<string, unknown>)
  }
  return merged
}

/** 读取 dist/figma/{primitive,semantic,component}.json 三个文件，摊平合并成一份 "点分路径 → 取值"
 * 的映射——三个文件的路径本来就互不重叠（同一份设计变量清单里每个点分路径只属于一个 tier），
 * 别名可能跨文件（语义值引用原始值、组件值引用语义值），合并成一份映射后解析别名不用关心跨文件。
 * 这三个文件永远是我们自己 build.ts 生成的纯 DTCG，不会有包裹层、也不会有识别不出的条目，
 * 这里不需要跑一遍完整的"多来源"流水线，直接摊平即可。 */
export function loadCodeSideTokens(codeDir: string): Map<string, FlatToken> {
  const out = new Map<string, FlatToken>()
  for (const file of ['primitive.json', 'semantic.json', 'component.json']) {
    const full = join(codeDir, file)
    if (!existsSync(full)) {
      throw new Error(`缺少设计变量回写文件：${full}（请先运行 pnpm tokens:build）`)
    }
    flattenNestedTree(readJsonFile(full, 'Figma 回写文件'), [], out, [])
  }
  return out
}

const MAX_ALIAS_DEPTH = 20

/** 解析别名到最终字面量，跨文件、可多跳，与 loadCodeSideTokens / 多文件合并出的映射配合使用；
 * 目标不存在或层数过深（大概率是循环引用，我们自己的回写文件不会出现，但这里读的是外部数据，
 * 不能假设它干净）时不抛异常中断整个核对，只把情况原样写进返回的字符串里，让这处比对自然地表现成
 * "取值不同"。 */
function resolveValue(map: Map<string, FlatToken>, raw: unknown, depth = 0): unknown {
  if (!isAlias(raw)) return raw
  if (depth >= MAX_ALIAS_DEPTH) return `${raw}（解析层数过深，可能存在循环引用）`
  const token = map.get(aliasTarget(raw))
  if (!token) return `${raw}（别名指向的路径不在比对范围内，无法解析）`
  return resolveValue(map, token.value, depth + 1)
}

interface RgbaColor {
  r: number
  g: number
  b: number
  /** 0..1 */
  a: number
}

const HEX_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/
const RGB_RE = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*([\d.]+)\s*)?\)$/i

/** 把十六进制（3/6/8 位，大小写不限）或 rgb()/rgba()（大小写不限、逗号两侧空格不限、alpha 可选，
 * 省略时视为 1）颜色字符串解析成统一的 { r, g, b, a } 结构；不是这两种写法之一就返回 null，
 * 交给调用方按原样比较（fix round 1：rgba() 之前完全没有归一化，逐字符串比较，与同一个颜色的
 * hex 写法、甚至逗号间距不同的另一个 rgba() 写法都会被判定成"取值不同"——真实回写文件里至少
 * 18 个颜色的取值就是 rgba()，比如 color.bg.mask）。 */
function parseColor(v: string): RgbaColor | null {
  const s = v.trim()
  const hexMatch = HEX_RE.exec(s)
  if (hexMatch) {
    let hex = hexMatch[1]!
    if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('')
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
      a: hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1,
    }
  }
  const rgbMatch = RGB_RE.exec(s)
  if (rgbMatch) {
    const r = Number(rgbMatch[1])
    const g = Number(rgbMatch[2])
    const b = Number(rgbMatch[3])
    if (r > 255 || g > 255 || b > 255) return null
    return { r, g, b, a: rgbMatch[4] !== undefined ? Number(rgbMatch[4]) : 1 }
  }
  return null
}

/** 颜色的比较键：alpha 归一化到 2 位小数（fix round 1 要求），R/G/B 是 0-255 整数——不管原始写法是
 * hex 还是 rgb()/rgba()，只要解析出的 { r, g, b, a } 相同就是同一个颜色。 */
function colorKey(c: RgbaColor): string {
  const alpha = Math.round(c.a * 100) / 100
  return `${c.r},${c.g},${c.b},${alpha.toFixed(2)}`
}

const NUMERIC_RE = /^(-?\d+(?:\.\d+)?)(px|ms)?$/

/** 把数字、或去掉可选 "px"/"ms" 单位后缀之后的数字字符串解析成 number；两边都能解析出数字时按
 * 数值比较（容差见 valuesEqual），不再死板地按字符串/类型比较（fix round 1：Figma 的 Number
 * 变量本来就是无单位的裸数字，插件把 `space.9` 这类 dimension 变量导出成 9 而不是 "9px" 是完全
 * 合理的行为；`motion.duration` 这类语义上是"毫秒数"的 number 变量，插件也可能加或不加 "ms"）。
 * 不是数字、也不是这种"数字+可选单位"的字符串时返回 null，交给调用方按原样比较（不会误吞字体名、
 * 颜色这些本来就该按字符串比较的取值）。 */
function parseNumericToken(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v !== 'string') return null
  const m = NUMERIC_RE.exec(v.trim())
  return m ? Number(m[1]) : null
}

function valuesEqual(a: unknown, b: unknown): boolean {
  if (typeof a === 'string' && typeof b === 'string') {
    const ca = parseColor(a)
    const cb = parseColor(b)
    if (ca && cb) return colorKey(ca) === colorKey(cb)
  }
  const na = parseNumericToken(a)
  const nb = parseNumericToken(b)
  if (na !== null && nb !== null) return Math.abs(na - nb) <= 0.01
  return a === b
}

/** 核对的主逻辑：给定已经摊平好的两份映射，逐个共同路径比较，产出四类差异。missing/extra 直接是
 * 集合差；common 路径先看"两边都是别名但指向不同目标"（只有支持别名的格式才有意义，扁平映射的
 * 取值永远是字面量），命中就归入别名不同、不再继续比较取值——即使解析后的字面量恰好相等，指向的
 * 目标不一样也值得报出来（原始值将来改了，两边就会分道扬镳）；否则解析两边别名到字面量、归一化
 * 数字/颜色后比较。
 *
 * format 可以是单个格式（原来的单文件用法，所有路径按同一种格式判断是否支持别名），也可以是
 * "路径 → 格式" 的映射（fix round 1：多文件合并后，同一次核对里不同路径可能来自识别出不同格式的
 * 文件，要按各自来源判断，不能整份核对只认一种格式）。 */
export function compareFigmaVariables(
  codeMap: Map<string, FlatToken>,
  figmaMap: Map<string, FlatToken>,
  format: FigmaExportFormat | Map<string, FigmaExportFormat>,
): { missing: string[]; extra: string[]; valueDiffs: ValueDiff[]; aliasDiffs: AliasDiff[] } {
  const formatAt = (path: string): FigmaExportFormat | undefined => (typeof format === 'string' ? format : format.get(path))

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
    const pathFormat = formatAt(path)
    const aliasCapable = pathFormat !== undefined && supportsAlias(pathFormat)

    if (aliasCapable && isAlias(codeRaw) && isAlias(figmaRaw)) {
      const codeTarget = aliasTarget(codeRaw)
      const figmaTarget = aliasTarget(figmaRaw)
      if (codeTarget !== figmaTarget) {
        aliasDiffs.push({
          path,
          codeTarget,
          figmaTarget,
          codeResolved: resolveValue(codeMap, codeRaw),
          figmaResolved: resolveValue(figmaMap, figmaRaw),
        })
        continue
      }
    }

    const codeValue = resolveValue(codeMap, codeRaw)
    const figmaValue = aliasCapable ? resolveValue(figmaMap, figmaRaw) : figmaRaw
    if (!valuesEqual(codeValue, figmaValue)) {
      valueDiffs.push({ path, codeValue, figmaValue })
    }
  }

  return { missing, extra, valueDiffs, aliasDiffs }
}

/** 摊平一个输入文件的内容：先尝试剥掉"集合名包裹层"，再对（剥完或原本就没有包裹层的）数据识别
 * 格式并摊平。返回的 unrecognized/format 都是这一个文件自己的。 */
function flattenOneInputFile(rawData: unknown): { map: Map<string, FlatToken>; format: FigmaExportFormat; unrecognized: string[] } {
  const data = stripCollectionWrapper(rawData) ?? rawData
  const format = detectFormat(data)
  const { map, unrecognized } = flattenFigmaExport(data, format)
  return { map, format, unrecognized }
}

function formatValue(v: unknown): string {
  return typeof v === 'string' ? v : JSON.stringify(v)
}

/** 端到端入口（多文件，fix round 1）：读代码侧三个回写文件 + N 个核对文件，每个核对文件各自剥包裹
 * 层、识别格式、摊平，再合并成一份"点分路径 → 取值"的映射后跑比对。同一个路径在多个文件里都出现、
 * 取值又不一致时，保留先出现的文件的取值、把冲突写进中文告警（不是相加/覆盖，好让结果是确定的）；
 * 任何文件里识别不出形状的条目也写进告警，不静默丢弃。cli.ts 与测试都从这里进入（单文件场景走
 * compareFigmaFile，只是这里的一层薄封装）。 */
export function compareFigmaFiles(codeDir: string, figmaFilePaths: string[]): CompareResult {
  const codeMap = loadCodeSideTokens(codeDir)

  const formats: FileFormat[] = []
  const warnings: string[] = []
  const figmaMap = new Map<string, FlatToken>()
  const formatByPath = new Map<string, FigmaExportFormat>()
  const firstSeenBy = new Map<string, { file: string; value: unknown }>()

  for (const filePath of figmaFilePaths) {
    const outcome = flattenOneInputFile(readJsonFile(filePath, '核对文件'))
    formats.push({ file: filePath, format: outcome.format })
    for (const p of outcome.unrecognized) {
      warnings.push(`${filePath} 中路径 "${p}" 的取值无法识别（不是受支持的变量叶子，也不是普通分组/字面量），已跳过，不参与比对。`)
    }
    for (const [path, token] of outcome.map) {
      const seen = firstSeenBy.get(path)
      if (!seen) {
        figmaMap.set(path, token)
        formatByPath.set(path, outcome.format)
        firstSeenBy.set(path, { file: filePath, value: token.value })
        continue
      }
      if (JSON.stringify(seen.value) !== JSON.stringify(token.value)) {
        warnings.push(
          `路径 "${path}" 在多个核对文件中取值不一致：${seen.file} 给出 ${formatValue(seen.value)}，${filePath} 给出 ${formatValue(token.value)}；` +
            `比对时使用 ${seen.file} 的取值。`,
        )
      }
      // 一致的重复、或已经报过冲突：保留第一次出现时的取值，不覆盖
    }
  }

  const { missing, extra, valueDiffs, aliasDiffs } = compareFigmaVariables(codeMap, figmaMap, formatByPath)
  return { formats, missing, extra, valueDiffs, aliasDiffs, warnings }
}

/** 单文件场景的薄封装，保持原有的两参数调用方式不变。 */
export function compareFigmaFile(codeDir: string, figmaFilePath: string): CompareResult {
  return compareFigmaFiles(codeDir, [figmaFilePath])
}

export function hasDifferences(result: CompareResult): boolean {
  return result.missing.length > 0 || result.extra.length > 0 || result.valueDiffs.length > 0 || result.aliasDiffs.length > 0
}

const FORMAT_LABEL: Record<FigmaExportFormat, string> = {
  'nested-dtcg': '嵌套 DTCG（与回写文件同构）',
  'tokens-studio': 'Tokens Studio 原生格式（{ value, type } 叶子）',
  'flat-slash': '扁平映射（斜杠路径，如 "color/text/primary"）',
  'flat-dot': '扁平映射（点号路径，如 "color.text.primary"）',
}

/** 中文报告：先说明每个输入文件识别出的格式（只有一个文件时用旧的单行措辞，避免无必要的改动），
 * 有告警就列出来，再按缺失/多余/取值不同/别名不同分组，每条带路径，末尾给出差异总数与结论。 */
export function formatCompareReport(result: CompareResult): string {
  const lines: string[] = []
  if (result.formats.length === 1) {
    lines.push(`检测到核对文件格式：${FORMAT_LABEL[result.formats[0]!.format]}`)
  } else {
    lines.push(`检测到 ${result.formats.length} 个核对文件：`)
    for (const f of result.formats) lines.push(`  - ${f.file}：${FORMAT_LABEL[f.format]}`)
  }

  if (result.warnings.length > 0) {
    lines.push('')
    lines.push(`警告：${result.warnings.length} 条`)
    for (const w of result.warnings) lines.push(`  - ${w}`)
  }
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
  for (const d of result.aliasDiffs) {
    lines.push(
      `  - ${d.path}：设计变量指向 ${d.codeTarget}（解析为 ${formatValue(d.codeResolved)}），` +
        `Figma 指向 ${d.figmaTarget}（解析为 ${formatValue(d.figmaResolved)}）`,
    )
  }

  const total = result.missing.length + result.extra.length + result.valueDiffs.length + result.aliasDiffs.length
  lines.push('')
  lines.push(total === 0 ? '核对完成：设计变量与 Figma 导出完全一致。' : `核对完成：共发现 ${total} 处差异。`)
  return lines.join('\n')
}
