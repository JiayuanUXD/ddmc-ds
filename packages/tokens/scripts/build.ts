// 设计变量构建脚本：读取 src/{primitive,semantic,component}/**/*.json（DTCG 格式），
// 用 Style Dictionary 5 解析别名，输出 dist/ 下的 CSS 变量、Tailwind v4 主题、TS 常量、清单与多份 Figma 回写文件。
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, relative, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import StyleDictionary from 'style-dictionary'
import type { LiteTokenManifest, PlannedComponent, TokenEntry, TokenManifest, ThemeKey } from '../src/manifest.js'
import { cssVarFromPathSegments, segmentToCamel } from '../src/path-utils.js'
import { buildDocsCjkFontsCss, DOCS_CJK_FONTS_FILE } from './docs-cjk-fonts.js'

export interface BuildOptions {
  srcDir: string
  outDir: string
}

// TokenEntry/TokenManifest/ThemeKey（共享接口 D）现在只在 src/manifest.ts 定义一次（阶段 2 任务 4
// 需求 4）：本构建脚本是产出 tokens.json 的地方，但类型形状与 governance/figma/page 脚本/token-lint/
// apps/docs 共用同一份，不再各自维护副本。ThemeKey 见 manifest.ts 里的说明（数值阶梯类变量对应
// Tailwind 主题键，见 packages/tokens/README.md 的对照表）。
export type { TokenEntry, TokenManifest, LiteTokenManifest, ThemeKey }

type Tier = TokenEntry['tier']

// segmentToCamel 现在从 src/manifest.ts 唯一定义处导入（阶段 2 任务 4 需求 2）：token-lint 的
// TL_DEPRECATED、`pnpm tokens:migrate` 都要用同一份"路径段 → 驼峰"算法反过来识别/改写源码里的
// `vars.<path>` 引用，三处必须是同一份实现，不再各自维护。

function tierFromFilePath(filePath: string, srcDir: string): Tier {
  const rel = relative(srcDir, filePath).split(sep)
  const top = rel[0]
  if (top === 'primitive' || top === 'semantic' || top === 'component' || top === 'app') return top
  throw new Error(`无法从源文件路径判断层级（应位于 primitive/semantic/component/app 目录下）：${filePath}`)
}

interface ExtShape {
  label?: string
  provisional?: boolean
  /** 渐变角度（单位 deg），仅 `$type: "gradient"` 的变量需要（阶段 1 任务 1） */
  angle?: number
  /** 弃用信息（阶段 2 任务 4 需求 2）：源文件里 $extensions["com.ddmc"].deprecated 原样带过来，
   * 校验（替代变量存在、取值一致）在 build() 里做，这里只负责读出来。 */
  deprecated?: { replacedBy: string; since: string }
  /** 预先登记的组件值规划元数据（阶段 3 任务 4 需求 2）：源文件里
   * $extensions["com.ddmc"].plannedComponent 原样带过来，形状校验在 build() 里做（未知形状不在
   * 这里报错，交给下面统一收集成中文错误列表，跟 missingLabels 等既有校验保持同一种呈现方式）。 */
  plannedComponent?: unknown
}

// ── 模式（阶段 2 任务 4 需求 6）──────────────────────────────────────
// 源文件按 "<名>.<模式>.json" 命名即可声明所属模式（如 semantic/color.light.json）；不带模式段的
// 文件名（"dimension.json"、"home-indicator.json"）不参与模式机制。判断只看文件名本身，与文件在
// 哪个 tier 目录下无关——modes 结构目前只用在 semantic 的颜色文件，但机制不局限于某个 tier。
//
// 已知模式白名单（fix round 1 问题 5b）：文件名一旦带了点号后缀就必须是这个名单里的模式名，
// 不认识的后缀直接报错，而不是把它当成一个从没登记过的新模式悄悄接受——像 "button.v2.json"
// 这种命名（版本号、草稿标记等与模式无关的意图）如果被静默当成模式 "v2"，会在没有任何提示的情况下
// 产出一个没人预期的 [data-theme="v2"] 覆盖块，且这个文件里的路径只要与浅色不同名就会走到"模式
// 只能覆盖已有路径"的报错，报错信息却在说"路径不存在"而不是"这不是一个模式"，容易让人摸不着头脑。
const KNOWN_MODES = new Set(['light', 'dark'])
/** tokens.css 覆盖块注释里的模式中文名 */
const MODE_LABEL: Record<string, string> = { dark: '深色' }

function modeOfFile(filePath: string): string | null {
  const base = basename(filePath).replace(/\.json$/, '')
  const parts = base.split('.')
  if (parts.length < 2) return null
  const mode = parts.at(-1)!
  if (!KNOWN_MODES.has(mode)) {
    throw new Error(
      `设计变量源文件名 ${filePath} 带了一个点号后缀（"${mode}"），看起来是想声明模式，但这不是已知的模式名` +
        `（目前只有 ${[...KNOWN_MODES].join('、')}）。如果不是想声明模式，请给文件改一个不带这个后缀的名字；` +
        `如果确实要新增模式，请先把 "${mode}" 加进 build.ts 的 KNOWN_MODES。`,
    )
  }
  return mode
}

/** 递归收集一个目录下全部 .json 源文件的绝对路径（目录不存在时返回空数组，与 Style Dictionary
 * 的 glob 对不存在目录不报错的行为一致）；结果排序，构建结果不受文件系统 readdir 顺序影响。 */
function listJsonFiles(dir: string): string[] {
  if (!existsSync(dir)) return []
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...listJsonFiles(full))
    else if (entry.isFile() && entry.name.endsWith('.json')) out.push(full)
  }
  return out.sort()
}

/** 渐变色标：DTCG `$value` 数组的元素形状，`position` 是 0..1 的小数（对应 CSS 百分比 / 100） */
interface GradientStop {
  color: string
  position: number
}

function getExt(token: { [key: string]: unknown }): ExtShape {
  const extensions = token['$extensions'] as Record<string, unknown> | undefined
  return (extensions?.['com.ddmc'] as ExtShape | undefined) ?? {}
}

/** plannedComponent 的形状校验（阶段 3 任务 4 需求 2）：必须是 { name, phase } 对象，name 是非空
 * 字符串，phase 是整数——与 src/manifest.ts 的 tokenEntrySchema 里 plannedComponent 的 zod 校验
 * 是同一条约束，这里在构建期先做一遍是为了能报出「源文件里第几个变量写错了」这种指名道姓的中文
 * 错误（zod 校验发生在 loadTokenManifest 读 tokens.json 的时候，那时已经丢失了「哪个源文件」的
 * 上下文）。 */
function isValidPlannedComponent(v: unknown): v is PlannedComponent {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false
  const { name, phase } = v as Record<string, unknown>
  return typeof name === 'string' && name.trim() !== '' && typeof phase === 'number' && Number.isInteger(phase)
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

// ── Tailwind 主题键计算（阶段 1 任务 5） ────────────────────────────
// 与 buildThemeCss 里 `@theme` 块实际生成的命名空间一一对应：space.*/size.* 两种源都折进
// Tailwind 统一的 spacing 阶梯（Tailwind v4 下 p-*/m-*/gap-*/w-*/h-*/size-*/inset-*… 都读这一个
// 主题键，没有单独的 --size-* 命名空间），因此两者的 namespace 都是 "spacing"，不是 "size"。
function computeThemeKey(path: string[], type: string): ThemeKey | undefined {
  if (type === 'dimension' && (path[0] === 'space' || path[0] === 'size')) {
    return { namespace: 'spacing', key: path.slice(1).join('-') }
  }
  if (type === 'dimension' && path[0] === 'radius') {
    return { namespace: 'radius', key: path.slice(1).join('-') }
  }
  if (type === 'dimension' && path[0] === 'blur') {
    return { namespace: 'blur', key: path.slice(1).join('-') }
  }
  if (path[0] === 'shadow') {
    return { namespace: 'shadow', key: path.slice(1).join('-') }
  }
  if (path[0] === 'font' && path[1] === 'family') {
    return { namespace: 'font', key: path[2]! }
  }
  return undefined
}

// 变量路径对应的 CSS 变量名（阶段 2 任务 4 需求 5：字族变量命名统一）：`cssVarFromPathSegments`，
// 从 src/manifest.ts 唯一定义处导入（阶段 3 任务 8：token-ref.ts 也要用同一份算法从已校验的设计
// 变量路径直接算出 CSS 变量名，不再各自实现一份）。规则本身（含 `font.family.*` 的例外）见该函数
// 的文档注释。

/**
 * 渐变色标的百分比格式化：`position`（0..1 小数）× 100 后可能有浮点误差（如 0.55×100 =
 * 55.00000000000001），四舍五入到 6 位小数再转字符串消除误差，同时不产生多余的尾部 0
 * （JS 数字转字符串本身就是"最短可回读"表示）。
 */
function formatGradientStopPercent(position: number): string {
  const pct = Math.round(position * 100 * 1e6) / 1e6
  return `${pct}%`
}

/**
 * 文字样式的字间距（阶段 2 任务 5）：`$value.letterSpacing` 是可选字段，格式与 fontSize/lineHeight
 * 一样是 "<数字>px" 字符串（可以带负号，如 "-0.5px"）。CSS 的 `font` 简写不含 letter-spacing，
 * 所以不能塞进 cssValue() 的 typography 分支——那条分支只负责 `font: <字重> <字号>/<行高> <字族>;`
 * 这一行；字间距要单独一条 CSS 变量（`<cssVar>-letter-spacing`），供 tokens.css 输出、
 * theme.css 的 `@utility type-*` 引用（见 buildThemeCss 里的用法）。没有这个字段的文字样式
 * （阶段 1 遗留的 34 种组合）不受影响，也不会凭空长出这条变量。
 */
function typographyLetterSpacing(value: unknown): string | undefined {
  if (!value || typeof value !== 'object') return undefined
  const ls = (value as { letterSpacing?: unknown }).letterSpacing
  return typeof ls === 'string' ? ls : undefined
}

function cssValue(value: unknown, type: string, angle?: number): string {
  if (type === 'shadow' && value && typeof value === 'object') {
    const s = value as { offsetX: string; offsetY: string; blur: string; spread: string; color: string }
    return `${s.offsetX} ${s.offsetY} ${s.blur} ${s.spread} ${s.color}`
  }
  if (type === 'gradient' && Array.isArray(value)) {
    const stops = value as GradientStop[]
    const stopStrs = stops.map((s) => `${s.color} ${formatGradientStopPercent(s.position)}`)
    return `linear-gradient(${angle}deg, ${stopStrs.join(', ')})`
  }
  if (type === 'typography' && value && typeof value === 'object') {
    // CSS 的 font 简写：font: <font-weight> <font-size>/<line-height> <font-family>;
    const t = value as { fontFamily: string; fontSize: string; lineHeight: string; fontWeight: number | string }
    return `${t.fontWeight} ${t.fontSize}/${t.lineHeight} ${t.fontFamily}`
  }
  // fix round 1（P3-R11）：duration 类型必须让 CSS 变量的值本身带单位（"200ms"），不能是裸数字
  // "200"——CSS 的 <time> 语法不接受不带单位的数字，拼进 transition 简写会让整条声明失效（曾经
  // Switch.tsx 的过渡永远不生效就是这个根因）。两种 $value 写法都支持：字符串形式（"200ms"，与
  // dimension 类型 "4px" 同一种"单位写进字符串里"的约定，本仓库 motion.json 实际用这种）、
  // DTCG 规范的结构化对象形式（{ value: 200, unit: "ms" }，供以后其它作者按 DTCG 原文写法登记）。
  if (type === 'duration') {
    if (typeof value === 'string') return value
    if (value && typeof value === 'object') {
      const d = value as { value: number; unit: string }
      return `${d.value}${d.unit}`
    }
  }
  if (typeof value === 'number') return String(value)
  return String(value)
}

export async function build(options: BuildOptions): Promise<void> {
  const { srcDir, outDir } = options

  // ── 模式（阶段 2 任务 4 需求 6）：按文件名分出「主文件」（不带模式段，或模式段是 light）与
  // 「其它模式文件」（如 <名>.dark.json）。主文件走原来的单一 Style Dictionary 实例——今天仓库里
  // 除了刚改名的 color.light.json 之外没有别的模式文件，primaryFiles 因此与改动前 4 条 glob 匹配到
  // 的文件集合完全一致，tokens.css 等产物逐字节不变。其它模式文件单独处理（见下），不进入这个
  // 实例——两个文件定义同一个路径时如果混在一起交给 Style Dictionary 合并，同名叶子取值会按加载
  // 顺序静默覆盖，没法同时保留 light 与其它模式各自的取值。
  const allFiles = (['primitive', 'semantic', 'component', 'app'] as const).flatMap((t) => listJsonFiles(join(srcDir, t)))
  const fileMode = new Map(allFiles.map((f) => [f, modeOfFile(f)] as const))
  const primaryFiles = allFiles.filter((f) => { const m = fileMode.get(f); return m === null || m === 'light' })
  const altFilesByMode = new Map<string, string[]>()
  for (const f of allFiles) {
    const m = fileMode.get(f)
    if (m && m !== 'light') altFilesByMode.set(m, [...(altFilesByMode.get(m) ?? []), f])
  }
  const sd = new StyleDictionary({
    source: primaryFiles,
    usesDtcg: true,
    log: { verbosity: 'silent' },
    platforms: { all: { transforms: [] } },
  })
  await sd.hasInitialized

  const dictionary = await sd.getPlatformTokens('all')

  // ── 校验：每个变量必须有中文名；非 app 层级必须有说明；渐变必须声明角度与合法的色标数组；
  // plannedComponent（若存在）形状必须合法 ──────────────────────────────────
  const missingLabels: string[] = []
  const missingDescriptions: string[] = []
  const badGradients: string[] = []
  const badPlannedComponents: string[] = []
  for (const token of dictionary.allTokens) {
    const ext = getExt(token)
    const dotted = (token.path as string[]).join('.')
    if (!ext.label || ext.label.trim() === '') missingLabels.push(`${dotted}（${token.filePath}）`)
    // final-fix A2（spec §1.2）：每个非 app 层级设计变量都要有中文说明（$description），供文档站/
    // 设计负责人核对每个取值从哪来、为什么是这个数。app 层级（docs.*/viewer.* 一类只给某个 app
    // 自己用、不进 Figma 回写、不计入暂定清单与覆盖率的变量，见 README「app 级别」一节）不受约束——
    // 它们是各 app 的实现细节，不是"设计变量全量"要普查、要跟 Figma 对齐的东西。
    const description = token.$description as string | undefined
    const tier = tierFromFilePath(token.filePath as string, srcDir)
    if (tier !== 'app' && (!description || description.trim() === '')) missingDescriptions.push(`${dotted}（${token.filePath}）`)
    if (token.$type === 'gradient') {
      if (typeof ext.angle !== 'number' || !Number.isFinite(ext.angle)) {
        badGradients.push(`${dotted}：缺少 $extensions["com.ddmc"].angle（渐变角度，单位 deg）`)
      }
      const stops = token.$value as unknown
      const stopsValid = Array.isArray(stops) && stops.length > 0
        && stops.every((s) => s && typeof s === 'object' && typeof (s as GradientStop).color === 'string' && typeof (s as GradientStop).position === 'number')
      if (!stopsValid) {
        badGradients.push(`${dotted}：$value 必须是 [{ color, position }, …] 形式的非空渐变色标数组`)
      }
    }
    // 阶段 3 任务 4 需求 2：预先登记的组件值（尚未落地组件实现）用 plannedComponent 记录
    // { name（英文 PascalCase 组件名）, phase（规划落地阶段号，整数）}，取代自由文本里的
    // 「规划阶段 N 落地」——字段存在时形状必须合法，不存在（绝大多数变量）不受约束。
    if (ext.plannedComponent !== undefined && !isValidPlannedComponent(ext.plannedComponent)) {
      badPlannedComponents.push(
        `${dotted}：$extensions["com.ddmc"].plannedComponent 必须是 { name: 非空字符串, phase: 整数 } 形式，实际是 ${JSON.stringify(ext.plannedComponent)}`,
      )
    }
  }
  if (missingLabels.length > 0) {
    throw new Error(`以下设计变量缺少中文名（$extensions["com.ddmc"].label）：\n${missingLabels.map((m) => `  - ${m}`).join('\n')}`)
  }
  if (missingDescriptions.length > 0) {
    throw new Error(`以下设计变量缺少说明（$description）：\n${missingDescriptions.map((m) => `  - ${m}`).join('\n')}`)
  }
  if (badGradients.length > 0) {
    throw new Error(`以下渐变设计变量定义不完整：\n${badGradients.map((m) => `  - ${m}`).join('\n')}`)
  }
  if (badPlannedComponents.length > 0) {
    throw new Error(`以下设计变量的 plannedComponent 定义不合法：\n${badPlannedComponents.map((m) => `  - ${m}`).join('\n')}`)
  }

  // ── 组装 TokenEntry；顺带检查 CSS 变量名撞名（架构风险 #2）────────
  // path 里的点号与段内连字符转换成 CSS 变量名时都变成 "-"，两个不同路径理论上可能撞出同一个
  // cssVar（如 "a.b-c" 与 "a.b.c" 都会得到 --a-b-c）；一旦发生，后写入的会静默覆盖前一个的 CSS
  // 变量声明，且两者共用同一个 theme.css 主题键，必须在构建期直接报错，而不是让某个变量的取值
  // 神秘"消失"。
  const cssVarOwner = new Map<string, string>()
  const gradientAngleByPath = new Map<string, number>()
  const entries: TokenEntry[] = dictionary.allTokens.map((token) => {
    const path = token.path as string[]
    const dotted = path.join('.')
    const type = (token.$type as string) ?? 'string'
    const ext = getExt(token)
    const tier = tierFromFilePath(token.filePath as string, srcDir)
    const cssVar = cssVarFromPathSegments(path)
    const owner = cssVarOwner.get(cssVar)
    if (owner && owner !== dotted) {
      throw new Error(`设计变量 ${owner} 与 ${dotted} 会生成同一个 CSS 变量 ${cssVar}（点号与连字符转换后撞名），请给其中一个改名`)
    }
    cssVarOwner.set(cssVar, dotted)
    if (type === 'gradient') gradientAngleByPath.set(dotted, ext.angle!)
    const entry: TokenEntry = {
      path: dotted,
      cssVar,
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
    const themeKey = computeThemeKey(path, type)
    if (themeKey) entry.themeKey = themeKey
    if (ext.deprecated) entry.deprecated = ext.deprecated
    // 阶段 3 任务 4 需求 2：形状已在上面的校验循环里确认过（否则已经抛错跳不到这里），此处只是
    // 原样带到清单条目上——isValidPlannedComponent 同时充当类型收窄，不需要再另外断言/强转。
    if (ext.plannedComponent !== undefined && isValidPlannedComponent(ext.plannedComponent)) entry.plannedComponent = ext.plannedComponent
    // 模式（阶段 2 任务 4 需求 6）：源文件名带模式段（今天只有 "light"）就记一个 modes 条目，
    // 取值等于这次主流程解析出的值；下面处理其它模式文件时会往同一个 entry 追加别的模式键。
    const mode = fileMode.get(token.filePath as string)
    if (mode) entry.modes = { [mode]: entry.value }
    return entry
  })
  entries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))

  const byPath = new Map(entries.map((e) => [e.path, e]))

  // ── 弃用校验（阶段 2 任务 4 需求 2）：替代变量必须存在，且已弃用变量的取值必须与替代变量的
  // 解析结果一致——源文件的约定是已弃用变量的 $value 写成指向替代变量的别名，这里校验的正是
  // "有没有真的这样写"，而不是相信 deprecated.replacedBy 这个纯文本字段自己的说法。
  for (const e of entries) {
    if (!e.deprecated) continue
    const replacement = byPath.get(e.deprecated.replacedBy)
    if (!replacement) {
      throw new Error(`设计变量 ${e.path} 标记为已弃用（$extensions["com.ddmc"].deprecated），但替代变量 ${e.deprecated.replacedBy} 在清单里不存在`)
    }
    if (JSON.stringify(e.value) !== JSON.stringify(replacement.value)) {
      throw new Error(
        `已弃用变量 ${e.path} 的取值与替代变量 ${replacement.path} 不一致（${JSON.stringify(e.value)} / ${JSON.stringify(replacement.value)}）：` +
          `已弃用变量的 $value 应该写成指向替代变量的别名`,
      )
    }
  }

  // ── 其它模式文件（阶段 2 任务 4 需求 6；fix round：final-fix A3，模式必须穿透别名）──────
  // 每种模式单独跑一次 Style Dictionary 实例解析别名，source 必须是「全部 tier 的 light 源文件
  // + 该模式的文件」（不是只有 primitiveFiles）：Style Dictionary 按 source 数组顺序合并，后面的
  // 文件覆盖前面同路径的定义，把模式文件排在最后，就能让它覆盖 light 里的同路径定义，同时仍然
  // 加载了每一份 semantic/component/app 源文件，别名解析才能看到"引用了被覆盖路径"的其它变量。
  //
  // 旧实现只传 primitiveFiles + 该模式自己的文件，modeDict 里就没有半点语义/组件层的别名定义——
  // sem.icon（引用 {sem.color}）、widget.bg（引用 {sem.icon}）这类间接依赖被覆盖路径的别名永远
  // 不会出现在 modeDict 里，dark 覆盖块因此漏掉它们，深色模式下停留在浅色取值（reviewer 用一次
  // 真实的 scratch build 证实）。
  //
  // 判定"这个模式下取值有没有变"：不再局限于"只看模式文件自己定义的路径"（fileSet 过滤），而是
  // 对 modeDict 里的每一个路径都跟 byPath（light 主流程的解析结果）比较解析后的值，不同就记一条
  // modes[mode]——不管这个路径是不是被模式文件直接提及，只要它的解析结果因为这次覆盖而变了
  // （直接覆盖或者顺着别名链间接受影响）都算。找不到对应的 light 路径（byPath 没有）说明这个路径
  // 只存在于模式文件里，是模式文件凭空新增的路径，报错（模式只能覆盖已存在变量，不能新增）。
  for (const [mode, files] of altFilesByMode) {
    const modeSd = new StyleDictionary({
      source: [...primaryFiles, ...files],
      usesDtcg: true,
      log: { verbosity: 'silent' },
      platforms: { all: { transforms: [] } },
    })
    await modeSd.hasInitialized
    const modeDict = await modeSd.getPlatformTokens('all')
    for (const token of modeDict.allTokens) {
      const dotted = (token.path as string[]).join('.')
      const entry = byPath.get(dotted)
      if (!entry) {
        throw new Error(`模式文件 ${token.filePath} 定义了设计变量 ${dotted}，但浅色（light）模式没有同名变量——模式只能覆盖已存在变量的取值，不能凭空新增`)
      }
      if (JSON.stringify(token.$value) !== JSON.stringify(entry.value)) {
        // entry.modes 可能还没有 light 键（只有源文件名本身带模式段时，主流程才会写这一键，
        // 见上面 `if (mode) entry.modes = { [mode]: entry.value }`——sem.icon/widget.bg 这类靠别名
        // 链间接受影响、自己的源文件不带模式段的路径，第一次在这里被记录取值变化时 entry.modes
        // 还是 undefined）：兜底补上 light（取 entry.value，即主流程已经解析出的浅色取值），
        // 否则 tokens.json/figma 回写里这条 modes 会只有 dark 没有 light，读的人看不出浅色取值。
        entry.modes = { light: entry.value, ...entry.modes, [mode]: token.$value }
      }
    }
  }

  const entryCssValue = (e: TokenEntry): string => cssValue(e.value, e.type, e.type === 'gradient' ? gradientAngleByPath.get(e.path) : undefined)

  // 部分语义值互为别名（如 color.bg.brand-subtle 与 color.brand.subtle 同值），
  // 两者按各自类别规则都会想生成同名工具类（如 bg-brand-subtle）。按排序后的路径顺序，
  // 先出现的那个「拥有」这个工具类名，后出现的从自己的 utilities 里去掉，避免 theme.css 出现重复的
  // @utility 同名定义，也让 tokens.json 的 utilities 字段与 theme.css 实际生成的内容保持一致——
  // 但这只在两者取值确实相同时才安全；取值不同却抢占同一个工具类名，说明命名出了差错，必须报错
  // 而不是让其中一个的样式被另一个悄悄顶替（架构风险 #2）。
  const claimedUtilities = new Map<string, { path: string; cssVal: string }>()
  for (const e of entries) {
    if (!e.utilities) continue
    const thisVal = entryCssValue(e)
    const kept: string[] = []
    for (const u of e.utilities) {
      const existing = claimedUtilities.get(u)
      if (!existing) {
        claimedUtilities.set(u, { path: e.path, cssVal: thisVal })
        kept.push(u)
        continue
      }
      if (existing.cssVal !== thisVal) {
        throw new Error(`设计变量 ${existing.path} 与 ${e.path} 都想生成工具类 ${u}，但取值不同（${existing.cssVal} / ${thisVal}），请给其中一个改名`)
      }
      // 取值相同：静默去重，沿用先出现的那个（如 color.bg.brand-subtle 与 color.brand.subtle）
    }
    if (kept.length > 0) e.utilities = kept
    else delete e.utilities
  }

  const rawByPath = new Map(dictionary.allTokens.map((t) => [(t.path as string[]).join('.'), t]))

  // ── tokens.css：:root 下语义值 + 组件值（已解析，不出现原始值变量） ──
  // 字间距（阶段 2 任务 5）：typography 类型且 $value 带 letterSpacing 时，额外补一行
  // "<cssVar>-letter-spacing"，紧跟在主变量之后；其余类型、不带字间距的文字样式都只有一行，行为不变。
  const nonPrimitive = entries.filter((e) => e.tier !== 'primitive')
  const tokensCssLines = nonPrimitive.flatMap((e) => {
    const lines = [`  ${e.cssVar}: ${entryCssValue(e)};`]
    if (e.type === 'typography') {
      const letterSpacing = typographyLetterSpacing(e.value)
      if (letterSpacing !== undefined) lines.push(`  ${e.cssVar}-letter-spacing: ${letterSpacing};`)
    }
    return lines
  })
  let tokensCss = `:root {\n${tokensCssLines.join('\n')}\n}\n`

  // ── 模式覆盖块（阶段 2 任务 4 需求 6）：只输出真的带这个模式取值的条目，不是所有非原始值变量都覆盖；
  // :root 块只由主流程（light）决定，模式文件不会改动它。
  //
  // 组件暗黑模式 D1（docs/superpowers/plans/2026-10-09-dark-mode.md，补充裁定 1）：按层级分两类输出——
  // - app 层级（文档站外壳的 docs.dark.json 等）：只进 [data-theme="<模式>"]。app 自己有主题切换（文档站的浅色/深色/跟随系统三态
  //   写 <html data-theme>），不能被系统深色绕过；这一块排在最前面，与 D1 之前的位置、内容都一样。
  // - 组件与语义层（semantic/color.dark.json，以及顺着别名受影响的组件值）：进 [data-theme="<模式>"]；dark 模式再原样进一份
  //   「跟随系统」块 @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { … } }——页面不写 data-theme 时跟随系统，
  //   显式写 data-theme="light" 时不跟随。两块取值相同，谁先谁后不影响结果。
  // 渐变的模式取值沿用浅色那一条的角度（模式文件不改角度；D1 之前这里漏传角度，会算出 linear-gradient(undefineddeg, …)）。
  const altModes = new Set<string>()
  for (const e of nonPrimitive) for (const m of Object.keys(e.modes ?? {})) if (m !== 'light') altModes.add(m)
  for (const mode of [...altModes].sort()) {
    const modeLabel = MODE_LABEL[mode] ?? mode
    const inMode = nonPrimitive.filter((e) => e.modes && mode in e.modes)
    const declaration = (e: TokenEntry) =>
      `${e.cssVar}: ${cssValue(e.modes![mode], e.type, e.type === 'gradient' ? gradientAngleByPath.get(e.path) : undefined)};`
    const appLines = inMode.filter((e) => e.tier === 'app').map(declaration)
    const dsLines = inMode.filter((e) => e.tier !== 'app').map(declaration)
    if (appLines.length > 0) {
      tokensCss += `\n/* app 自己的${modeLabel}（文档站外壳等）：只认 data-theme，由 app 自己切换，不跟随系统 */\n`
      tokensCss += `[data-theme="${mode}"] {\n${appLines.map((l) => `  ${l}`).join('\n')}\n}\n`
    }
    if (dsLines.length > 0) {
      tokensCss += `\n/* 组件与语义的${modeLabel}：页面根节点写 data-theme="${mode}" */\n`
      tokensCss += `[data-theme="${mode}"] {\n${dsLines.map((l) => `  ${l}`).join('\n')}\n}\n`
      if (mode === 'dark') {
        tokensCss += `\n/* 跟随系统：系统是${modeLabel}、页面又没有写 data-theme="light" 时，用同一套${modeLabel}取值 */\n`
        tokensCss += `@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) {\n${dsLines.map((l) => `    ${l}`).join('\n')}\n  }\n}\n`
        // D1 评审 I1：:root 只作用在根节点，嵌套元素上的 data-theme="light" 本来压不住外层的深色与系统深色（它们会继承下来）。
        // 同一组变量再写一份浅色取值（就是 :root 里的那一行，只写有深色取值的这些），写在哪个元素上就管哪棵子树：
        // 系统深色 + 嵌套 light → 浅色；外层 light + 嵌套 dark → 深色；外层 dark + 嵌套 light → 浅色（packages/ui 的浏览器测试钉住）。
        // 与 [data-theme="dark"] 同为一个属性选择器的优先级，两者不会同时命中同一个元素，先后无关。
        const lightLines = inMode.filter((e) => e.tier !== 'app').map((e) => `${e.cssVar}: ${entryCssValue(e)};`)
        tokensCss += `\n/* 显式浅色：嵌套元素上写 data-theme="light" 时用回浅色取值，压住外层的${modeLabel}与系统${modeLabel} */\n`
        tokensCss += `[data-theme="light"] {\n${lightLines.map((l) => `  ${l}`).join('\n')}\n}\n`
      }
    }
  }

  // ── primitives.css：只含原始值，供文档站设计变量页使用 ──────────
  // 用 entryCssValue（而不是直接调 2 参数的 cssValue）：渐变的 CSS 值需要第 3 个参数（角度），
  // 原始值层理论上也可以登记渐变（如果直接调 cssValue(e.value, e.type) 会漏传角度，算出
  // "linear-gradient(undefineddeg, …)" 这种坏值），两处统一走同一个换算函数，行为才不会分叉。
  const primitiveEntries = entries.filter((e) => e.tier === 'primitive')
  const primitivesCssLines = primitiveEntries.map((e) => `  ${e.cssVar}: ${entryCssValue(e)};`)
  const primitivesCss = `:root {\n${primitivesCssLines.join('\n')}\n}\n`

  // ── theme.css：Tailwind v4 主题 + @utility（阶段方案 §3.3） ─────
  // font.family.* 没有语义层（naming.md §2.2：font 类别的语义值示例为空），
  // 但 §3.3 的 theme.css 骨架明确要求 --font-<名>，因此这里是唯一直接暴露原始值给 theme.css 的例外。
  const fontFamilyEntries = primitiveEntries.filter((e) => e.path.startsWith('font.family.'))
  const themeCss = buildThemeCss(nonPrimitive, fontFamilyEntries)

  // ── 按 $type 分组的设计变量路径列表：tokens-lite.json（node 端 isTokenOfKind 用）与 index.d.ts
  // 的设计变量路径字面量联合类型（P3-R17，见下方 buildIndex）共用同一份分组结果，不重复计算、
  // 不会出现"两处分组结果不一致"的风险。
  const pathsByType: Record<string, string[]> = {}
  for (const e of entries) (pathsByType[e.type] ??= []).push(e.path)

  // ── index.js / index.d.ts：vars（语义+组件，CSS 变量引用）、values（全部层级）、按 $type 分组的
  // 设计变量路径字面量联合类型（P3-R17：TagTone.bg/border/text、TagProps.gradient 等 TSX 调用方靠它
  // 在编译期校验取值，见 packages/ui/src/tag/Tag.tsx） ──
  const { js: indexJs, dts: indexDts } = buildIndex(entries, pathsByType)

  // ── numeric.js / numeric.d.ts：数值小模块（Track F，见 buildNumericModule 顶部注释）──
  const { js: numericJs, dts: numericDts } = buildNumericModule(entries)

  // ── tokens.json：共享接口 A ──────────────────────────────────
  const manifest: TokenManifest = { version: 1, generatedAt: new Date().toISOString(), tokens: entries }

  // ── tokens-lite.json：精简清单（阶段 3 任务 8，见 src/manifest.ts 的 LiteTokenManifest 说明）——
  // 与 tokens.json 用同一份 entries、同一个 generatedAt，只按 $type 分组存路径字符串（不存
  // cssVar——消费方用 cssVarFromPathSegments 从路径自己算），且不带缩进（体积优先，不是给人读的）。
  const liteManifest: LiteTokenManifest = { version: 1, generatedAt: manifest.generatedAt, byType: pathsByType }

  // ── figma/{primitive,semantic,component,composite}.json：嵌套 DTCG 回写文件 ──
  const figmaFiles = buildFigmaWriteback(entries, rawByPath, gradientAngleByPath)

  // ── figma/composite-checklist.md：复合类型的中文清单（阶段 2 任务 6） ──────
  // typography/shadow/gradient 在 Figma 里不是"变量"，导入插件不会自动创建对应的文本/效果样式
  // （见 docs/guides/figma-writeback.md §3），composite.json 只是把结构化取值原样存档供参考，
  // 不是给人直接读的。这份清单按类型分组，每条给中文名 + 取值摘要（复用 entryCssValue，与
  // tokens.css 里实际的 CSS 值同一套换算，不是另外发明一种展示格式）+ Figma 路径 + 是否暂定，
  // 供设计负责人对照着在 Figma 里手工创建/核对。app 级别不进任何 Figma 回写，这里也排除。
  const compositeChecklist = buildCompositeChecklist(
    entries.filter((e) => e.tier !== 'app'),
    entryCssValue,
  )

  // ── docs-cjk-fonts.css：文档站「只缩小汉字」的字体别名（跟进计划 F3，见 scripts/docs-cjk-fonts.ts）。@font-face 的描述符不支持 var()，
  // size-adjust、unicode-range、src 只能由设计变量在这里算成字面量；校验不过（别名与中文字号对不上等）直接让构建失败。
  // 一个中文字号都没登记时（夹具、其它源目录）也写出这份文件，只有开头的说明。
  const docsCjkFontsCss = buildDocsCjkFontsCss(entries)

  writeFile(join(outDir, 'tokens.css'), tokensCss)
  writeFile(join(outDir, DOCS_CJK_FONTS_FILE), docsCjkFontsCss)
  writeFile(join(outDir, 'primitives.css'), primitivesCss)
  writeFile(join(outDir, 'theme.css'), themeCss)
  writeFile(join(outDir, 'index.js'), indexJs)
  writeFile(join(outDir, 'index.d.ts'), indexDts)
  writeFile(join(outDir, 'numeric.js'), numericJs)
  writeFile(join(outDir, 'numeric.d.ts'), numericDts)
  writeFile(join(outDir, 'tokens.json'), JSON.stringify(manifest, null, 2) + '\n')
  writeFile(join(outDir, 'tokens-lite.json'), JSON.stringify(liteManifest))
  writeFile(join(outDir, 'figma/primitive.json'), JSON.stringify(figmaFiles.primitive, null, 2) + '\n')
  writeFile(join(outDir, 'figma/semantic.json'), JSON.stringify(figmaFiles.semantic, null, 2) + '\n')
  writeFile(join(outDir, 'figma/component.json'), JSON.stringify(figmaFiles.component, null, 2) + '\n')
  writeFile(join(outDir, 'figma/composite.json'), JSON.stringify(figmaFiles.composite, null, 2) + '\n')
  writeFile(join(outDir, 'figma/composite-checklist.md'), compositeChecklist)
}

// ============================================================
// figma/composite-checklist.md
// ============================================================
const COMPOSITE_CHECKLIST_GROUPS: Array<{ type: string; label: string }> = [
  { type: 'typography', label: '文字样式' },
  { type: 'shadow', label: '投影' },
  { type: 'gradient', label: '渐变' },
]

// fix round 1：清单原来按纯字典序排路径（a.path < b.path ? -1 : …），"text.standard.9" 会被排到
// "text.standard.24" 后面（按字符比较 '9' > '2'），而不是排在真正数值更小的 "text.standard.10"
// 前面。Intl.Collator 的 numeric 选项会把路径里连续的数字段当数值比较、其余部分仍按字符串比较，
// 正是"自然排序"要的效果，不需要自己写数字/非数字分段解析。
const NATURAL_PATH_ORDER = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

/** 复合类型的取值摘要：直接复用 entryCssValue（tokens.css 实际写出的那个 CSS 值），
 * 文字样式额外把字间距（可选字段，见 typographyLetterSpacing 的说明）拼在后面——
 * CSS 的 font 简写装不下它，清单里不能漏掉这个信息。 */
function compositeValueSummary(e: TokenEntry, entryCssValue: (e: TokenEntry) => string): string {
  const base = entryCssValue(e)
  if (e.type !== 'typography') return base
  const letterSpacing = typographyLetterSpacing(e.value)
  return letterSpacing === undefined ? base : `${base}，字间距 ${letterSpacing}`
}

export function buildCompositeChecklist(entries: TokenEntry[], entryCssValue: (e: TokenEntry) => string): string {
  const lines: string[] = []
  lines.push('# Figma 复合类型清单')
  lines.push('')
  lines.push('由 `pnpm tokens:build` 自动生成，请勿手改。')
  lines.push('')
  lines.push(
    '文字样式、投影、渐变是「组合类型」设计变量：取值是多个字段打包在一起的结构化数据，Figma 变量' +
      '（Color/Number/String/Boolean）装不下，对应到 Figma 里其实是「文本样式」「效果样式」，回写插件' +
      '不会自动创建——请按下表在 Figma 里手工创建或核对。「暂定」为「是」表示这个取值还没有经过正式' +
      '普查确认，后续可能调整。',
  )

  for (const { type, label } of COMPOSITE_CHECKLIST_GROUPS) {
    const group = entries.filter((e) => e.type === type).sort((a, b) => NATURAL_PATH_ORDER.compare(a.path, b.path))
    if (group.length === 0) continue
    lines.push('')
    lines.push(`## ${label}（${group.length} 个）`)
    lines.push('')
    lines.push('| 中文名 | 取值 | Figma 路径 | 暂定 |')
    lines.push('|---|---|---|---|')
    for (const e of group) {
      lines.push(`| ${e.label} | ${compositeValueSummary(e, entryCssValue)} | ${e.figmaPath} | ${e.provisional ? '是' : '否'} |`)
    }
  }
  lines.push('')
  return lines.join('\n')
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

  // spacing：space.* 与 size.* 的并集（阶梯 + 带用途），按 themeKey 对齐、去重按 key。
  // space.<n> 与 size.<n> 折进同一个 --spacing-<n>，两者原本就该别名同一个 dimension.<n>、取值
  // 相同；万一将来谁改错、取值对不上，last-wins 会让其中一个的样式悄悄失效，必须报错（架构风险 #2）。
  const spacing = new Map<string, { path: string; value: string }>()
  for (const e of nonPrimitive) {
    if (e.themeKey?.namespace !== 'spacing') continue
    const key = e.themeKey.key
    const value = cssValue(e.value, e.type)
    const existing = spacing.get(key)
    if (existing && existing.value !== value) {
      throw new Error(`设计变量 ${existing.path} 与 ${e.path} 都想生成 Tailwind 间距 --spacing-${key}，但取值不同（${existing.value} / ${value}），请给其中一个改名`)
    }
    spacing.set(key, { path: e.path, value })
  }
  for (const [key, { value }] of spacing) lines.push(`  --spacing-${key}: ${value};`)
  lines.push('')

  // radius
  for (const e of nonPrimitive) {
    if (e.themeKey?.namespace !== 'radius') continue
    lines.push(`  --radius-${e.themeKey.key}: ${cssValue(e.value, e.type)};`)
  }
  lines.push('')

  // shadow
  for (const e of nonPrimitive) {
    if (e.themeKey?.namespace !== 'shadow') continue
    lines.push(`  --shadow-${e.themeKey.key}: ${cssValue(e.value, e.type)};`)
  }
  lines.push('')

  // blur
  for (const e of nonPrimitive) {
    if (e.themeKey?.namespace !== 'blur') continue
    lines.push(`  --blur-${e.themeKey.key}: ${cssValue(e.value, e.type)};`)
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
  // tokens.css 变量」的约束。字间距（阶段 2 任务 5）：CSS 的 font 简写装不下 letter-spacing，
  // 带这个字段的样式改为多输出一行 `letter-spacing: var(--text-<样式>-letter-spacing);`——
  // 对应的变量已经由 tokens.css 那边按 typographyLetterSpacing() 输出，这里只是引用，不重复计算。
  // 不带这个字段的样式（阶段 1 遗留的 34 种组合）只有 font 一行，逐字节不变。
  // 组件值也可以是 typography 类型（如 button.label-md），但它们的第一段是组件名而不是 "text"，
  // computeUtilities 不会为它们生成 type-* 工具类（按设计只在 vars.<组件>.<字段> 里以 CSS 变量引用使用，
  // 字间距同理，组件自己的样式直接引用 `<cssVar>-letter-spacing`）；这里按 utilities 是否存在跳过，
  // 不假设每个 typography 条目都有工具类。
  for (const e of nonPrimitive) {
    if (e.type !== 'typography' || !e.utilities) continue
    const u = e.utilities[0]!
    lines.push(`@utility ${u} {`)
    lines.push(`  font: var(${e.cssVar});`)
    const letterSpacing = typographyLetterSpacing(e.value)
    if (letterSpacing !== undefined) lines.push(`  letter-spacing: var(${e.cssVar}-letter-spacing);`)
    lines.push('}')
  }
  lines.push('')

  // ── z-index @utility ─────────────────────────────────────────
  for (const e of nonPrimitive) {
    if (e.path.split('.')[0] !== 'z') continue
    const u = requireFirstUtility(e, 'z-index')
    lines.push(`@utility ${u} {`)
    lines.push(`  z-index: var(${e.cssVar});`)
    lines.push('}')
  }
  lines.push('')

  // ── opacity @utility ─────────────────────────────────────────
  for (const e of nonPrimitive) {
    if (e.path.split('.')[0] !== 'opacity') continue
    const u = requireFirstUtility(e, 'opacity')
    lines.push(`@utility ${u} {`)
    lines.push(`  opacity: var(${e.cssVar});`)
    lines.push('}')
  }

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
}

/**
 * 取变量的第一个 Tailwind 工具类名，缺失时报中文错误而不是让 `utilities![0]!` 这种非空断言在
 * 运行时抛出一条难懂的原生 TypeError（架构风险 #2 的收尾项）。z/opacity 这两类变量按
 * computeUtilities 的规则总会有 utilities，这里只是给"万一没有"兜底。
 */
export function requireFirstUtility(e: TokenEntry, purpose: string): string {
  const u = e.utilities?.[0]
  if (!u) throw new Error(`设计变量 ${e.path} 缺少对应的 Tailwind 工具类名（utilities），无法生成${purpose}工具类`)
  return u
}

// ============================================================
// index.js / index.d.ts / numeric.js / numeric.d.ts
// ============================================================
// 四个函数从 buildIndex 内部提出到模块作用域（Track F）：buildNumericModule（数值小模块，见下）
// 与 buildIndex 都要用同一套"按路径设值"“推导 TS 字面量类型”的逻辑，两处各自维护一份完全相同的
// 实现会在将来某一处改了算法却忘了同步改另一处时悄悄分叉——两者从来不依赖 buildIndex 的任何闭包
// 变量，提出来是纯粹的搬家，不改变任何行为。

/** 按路径段把一个值设进嵌套对象树，中间层按 segmentToCamel 驼峰化（promo-bar → promoBar） */
function setDeep(root: Record<string, unknown>, segs: string[], value: unknown): void {
  let cur = root
  for (let i = 0; i < segs.length - 1; i++) {
    const key = segmentToCamel(segs[i]!)
    cur[key] ??= {}
    cur = cur[key] as Record<string, unknown>
  }
  cur[segmentToCamel(segs.at(-1)!)] = value
}

function typeOf(v: unknown): string {
  if (typeof v === 'string') return JSON.stringify(v)
  if (typeof v === 'number') return 'number'
  if (typeof v === 'boolean') return 'boolean'
  // 递归推导每个元素的类型，而不是不管三七二十一都当 string——渐变的 $value 是
  // [{ color, position }, …]（阶段 1 任务 1），元素是对象，不是字符串。
  if (Array.isArray(v)) return `[${v.map((el) => typeOf(el)).join(', ')}]`
  if (v && typeof v === 'object') return objType(v as Record<string, unknown>)
  return 'unknown'
}
function objType(o: Record<string, unknown>): string {
  const fields = Object.entries(o)
    .map(([k, v]) => `${JSON.stringify(k)}: ${typeOf(v)}`)
    .join('; ')
  return `{ ${fields} }`
}
function quoteKey(k: string): string {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k)
}

// ── numeric.js / numeric.d.ts：数值小模块（Track F，final-review.md I3）──────────────
// packages/ui/src/token-values.ts 只需要这几个数值分组（space 阶梯、radius 阶梯、menu.arrow-right
// 这一个具体数值），却要 `import { values } from '@ddmc-ds/tokens'` 整份 values（~70KB，含全部
// 600+ 组件值分组，如 location-bar.welfareStampText）——运行时 bundle 因此白白背上一份从未读取过
// 的数据。新增一个 token-values.ts 需要的数值分组/字段时，在下面两个白名单常量里加一行，
// build.test.ts 的等值断言会保证这份小模块跟 values 对应子树永远同步、不会分叉。
const NUMERIC_MODULE_GROUPS: readonly string[] = ['space', 'radius']
const NUMERIC_MODULE_LEAF_PATHS: readonly string[] = ['menu.arrow-right', 'notice-bar.marquee-speed', 'notice-bar.marquee-hold', 'notice-bar.marquee-rounds']

function buildNumericModule(entries: TokenEntry[]): { js: string; dts: string } {
  const groupPrefixes = NUMERIC_MODULE_GROUPS.map((g) => `${g}.`)
  const picked = entries.filter((e) => groupPrefixes.some((p) => e.path.startsWith(p)) || NUMERIC_MODULE_LEAF_PATHS.includes(e.path))
  const tree: Record<string, unknown> = {}
  for (const e of picked) setDeep(tree, e.path.split('.'), e.value)
  const js =
    `// 由 packages/tokens/scripts/build.ts 生成，请勿手改。\n` +
    `// Track F（final-review.md I3）：只含 token-values.ts 需要的数值分组（${NUMERIC_MODULE_GROUPS.join('/')} 等），不是整份 values。\n` +
    `export const numeric = ${JSON.stringify(tree, null, 2)}\n`
  const dts = `// 由 packages/tokens/scripts/build.ts 生成，请勿手改。\nexport declare const numeric: ${objType(tree)}\n`
  return { js, dts }
}

function buildIndex(entries: TokenEntry[], pathsByType: Record<string, string[]>): { js: string; dts: string } {
  const varsTree: Record<string, unknown> = {}
  const valuesTree: Record<string, unknown> = {}
  const valuesByTier: Record<Tier, Record<string, unknown>> = { primitive: {}, semantic: {}, component: {}, app: {} }

  for (const e of entries) {
    const segs = e.path.split('.')
    if (e.tier !== 'primitive') {
      setDeep(varsTree, segs, `var(${e.cssVar})`)
      // final-fix A5：组件文字样式的字间距原来只能靠手写 "<cssVar>-letter-spacing" 这个 CSS 变量名
      // 字符串消费（不经过 vars，容易在改名/迁移时悄悄失配）——语义文字样式（路径首段是 "text"）
      // 虽然多一条 type-* 工具类能拿到字间距，但两者在 vars 树里都还没有一个可以直接访问的属性。
      // 在同一层级追加一个 "<字段>-letter-spacing" 虚拟段（决定驼峰化的方式与真实路径段完全一致，
      // 复用 setDeep/segmentToCamel），落到 vars 树里就是 "<字段>LetterSpacing" 兄弟键，值同样是
      // 一句 var() 引用——不区分 tier，语义/组件文字样式都一并获得这个能力，消费方式与既有的
      // `font: vars.button.labelMd` 这类写法完全对称：`letterSpacing: vars.button.labelMdLetterSpacing`。
      if (e.type === 'typography' && typographyLetterSpacing(e.value) !== undefined) {
        setDeep(varsTree, [...segs.slice(0, -1), `${segs.at(-1)}-letter-spacing`], `var(${e.cssVar}-letter-spacing)`)
      }
    }
    setDeep(valuesTree, segs, e.value)
    setDeep(valuesByTier[e.tier], segs, e.value)
  }
  ;(valuesTree as Record<string, unknown>).primitive = valuesByTier.primitive
  ;(valuesTree as Record<string, unknown>).semantic = valuesByTier.semantic
  ;(valuesTree as Record<string, unknown>).component = valuesByTier.component
  ;(valuesTree as Record<string, unknown>).app = valuesByTier.app

  const js = `// 由 packages/tokens/scripts/build.ts 生成，请勿手改。\nexport const vars = ${JSON.stringify(varsTree, null, 2)}\n\nexport const values = ${JSON.stringify(valuesTree, null, 2)}\n`

  // typeOf/objType/quoteKey 已提到模块作用域（Track F，见上，与 buildNumericModule 共用）。
  function varsDtsType(o: Record<string, unknown>): string {
    const fields = Object.entries(o)
      .map(([k, v]) => `${quoteKey(k)}: ${typeof v === 'object' && v !== null && !isLeafRecord(v) ? varsDtsType(v as Record<string, unknown>) : 'string'}`)
      .join('; ')
    return `{ ${fields} }`
  }
  function isLeafRecord(v: unknown): boolean {
    return typeof v === 'string'
  }

  // ── 设计变量路径字面量联合类型（P3-R17）：按 $type 分组生成字符串字面量联合，供 TSX 调用方
  // （如 Tag 的 tone.bg/border/text、gradient）在编译期校验取值是「已登记、且 $type 匹配」的设计
  // 变量路径——错误类型或不存在的路径直接编译不过，不必等到运行时或 node 端 isTokenOfKind 才发现。
  // `.d.ts` 里的类型声明编译期擦除，不出现在任何 JS 产物或导出体积里。已弃用（deprecated）变量的
  // 路径原样留在联合里——迁移期内仍是合法取值，TL_DEPRECATED 只报警告，不是编译错误（见
  // src/manifest.ts「弃用机制」一节）。
  //
  // 这里只是"给 TSX 源码字面量做编译期校验"这一层；page.json/契约 variants 这类不经过 TypeScript
  // 类型检查的数据（zod 解析出的是运行时值，不是字面量类型）仍然靠 node 端 isTokenOfKind 兜底
  // （fix round 1 #2，ruling P3-R16）——两层校验覆盖的是不同的输入来源，不是重复实现同一件事，
  // 见 packages/ui/src/tag/rules.md。
  //
  // color/gradient 两个键必须始终存在（哪怕真实清单里一时没有登记任何该类型的变量）：`ColorTokenPath`/
  // `GradientTokenPath` 是"at least"必须提供的两个具名类型，缺字段会让整份 .d.ts 因为
  // `TokenPathOf<'color'>` 引用不存在的属性而编译失败——那样出问题的就不只是这两个类型，而是
  // `@ddmc-ds/tokens` 对全部消费方的类型面。没有该类型变量时退化成 `never`（合法但用不了的类型，
  // 赋值给它的任何字符串都会报错），不是让 .d.ts 本身失效。
  const REQUIRED_TOKEN_PATH_TYPE_KEYS = ['color', 'gradient']
  const typeKeys = [...new Set([...REQUIRED_TOKEN_PATH_TYPE_KEYS, ...Object.keys(pathsByType)])].sort()
  const tokenPathsByTypeFields = typeKeys
    .map((t) => `${quoteKey(t)}: ${pathsByType[t]?.length ? pathsByType[t]!.map((p) => JSON.stringify(p)).join(' | ') : 'never'}`)
    .join('; ')
  const tokenPathTypes =
    `export interface TokenPathsByType { ${tokenPathsByTypeFields} }\n` +
    `export type TokenPathOf<T extends keyof TokenPathsByType> = TokenPathsByType[T]\n` +
    `export type ColorTokenPath = TokenPathOf<'color'>\n` +
    `export type GradientTokenPath = TokenPathOf<'gradient'>\n`

  const dts = `// 由 packages/tokens/scripts/build.ts 生成，请勿手改。\nexport declare const vars: ${varsDtsType(varsTree)}\nexport declare const values: ${objType(valuesTree)}\n${tokenPathTypes}`

  return { js, dts }
}

// ============================================================
// figma/{primitive,semantic,component,composite}.json
// ============================================================
// 阶段 1 任务 3：旧版 figma/variables.json 把所有变量按 tier 摊平成 "collections.<Tier>['color/blue/200']"
// 这种斜杠字符串键，DTCG 解析器没法靠"走嵌套分组"解出 {color.neutral.900} 这样的别名（它只会
// 原样找一个叫 "color.neutral.900" 的字符串键，而不是顺着 color → neutral → 900 三层对象往下走）；
// 而且 label 是挂在 token 对象上的非 $ 前缀字段，不符合 DTCG"token 对象只能有 $ 开头字段"的约定。
// 新格式：按集合拆成独立文件、路径按段嵌套成对象、非 $ 元数据一律收进 $extensions["com.ddmc"]。
const COMPOSITE_TYPES = new Set(['typography', 'shadow', 'gradient'])

interface FigmaWritebackFiles {
  primitive: Record<string, unknown>
  semantic: Record<string, unknown>
  component: Record<string, unknown>
  /** typography/shadow/gradient：结构化取值，Figma 变量（Color/Number/String/Boolean）装不下，
   * 对应的是文本/效果样式，不纳入按路径嵌套的三个"变量"集合，单独归档供参考 */
  composite: Record<string, unknown>
}

/** 判断一个嵌套树节点是不是"已经是完整的 token 对象"（DTCG 约定：带 $type 字段的就是叶子，
 * 不能再往下挂子分组）——与 figma-writeback.test.ts 里 isTokenObject 的判定标准一致。 */
function isTokenLeaf(node: unknown): node is Record<string, unknown> {
  return !!node && typeof node === 'object' && '$type' in (node as Record<string, unknown>)
}

/**
 * 按路径段把一个 token 对象插入嵌套树；中间层是普通分组对象，叶子是 token 对象本身。
 *
 * 路径前缀冲突（阶段 2 任务 4 需求 7）：两个设计变量的路径一个是另一个的前缀时（如 `widget` 与
 * `widget.foo`），嵌套树没法同时满足"widget 是一个完整变量"与"widget 下面还有 foo 这个子变量"——
 * 之前的实现会静默地把其中一个悄悄踩掉（要么把 token 对象当分组接着塞子键，要么用新 token 对象
 * 整个覆盖掉已经建好的分组，连同分组下所有已插入的变量一起丢失），且没有任何提示。改成两个方向
 * 都主动检测并抛中文错误，点名冲突的路径，而不是留一个静默数据损坏的坑。
 */
function insertFigmaToken(root: Record<string, unknown>, path: string[], token: Record<string, unknown>): void {
  let cur = root
  for (let i = 0; i < path.length - 1; i++) {
    const seg = path[i]!
    const next = cur[seg]
    if (isTokenLeaf(next)) {
      const prefixPath = path.slice(0, i + 1).join('.')
      throw new Error(
        `Figma 回写路径冲突：${path.join('.')} 与 ${prefixPath} 一个是另一个的路径前缀——` +
          `${prefixPath} 已经是一个完整的设计变量，不能再往它下面挂子变量，请给其中一个改名`,
      )
    }
    cur[seg] = next && typeof next === 'object' ? next : {}
    cur = cur[seg] as Record<string, unknown>
  }
  const leafKey = path.at(-1)!
  const existing = cur[leafKey]
  if (existing !== undefined && !isTokenLeaf(existing)) {
    throw new Error(
      `Figma 回写路径冲突：${path.join('.')} 已被其他设计变量当作路径前缀（分组）使用，` +
        `不能再把它自己也定义成一个完整的设计变量，请给其中一个改名`,
    )
  }
  cur[leafKey] = token
}

/**
 * duration 类型的取值（字符串 "200ms" 或 DTCG 对象 { value, unit }）换算成纯毫秒数——
 * Figma 变量没有 duration 类型（P3-R11），回写文件只能把它降级成 Figma 认识的 Number，
 * 且必须是构建 fix round 1 之前的同一个数字（dist/figma 对这三个变量的数值不能变）。
 * 只支持 "ms" 单位：仓库里登记的时长目前全部以毫秒为单位（如 motion.duration.normal 的 $value
 * 是 "200ms"），出现别的单位或无法识别的形式时直接报错，而不是静默吞掉换算错误。
 */
function msFromDuration(value: unknown, path: string): number {
  if (typeof value === 'string') {
    const m = /^(-?\d+(?:\.\d+)?)ms$/.exec(value.trim())
    if (m) return Number(m[1])
  } else if (value && typeof value === 'object') {
    const d = value as { value?: unknown; unit?: unknown }
    if (typeof d.value === 'number' && d.unit === 'ms') return d.value
  }
  throw new Error(`设计变量 ${path} 是 duration 类型，但取值 ${JSON.stringify(value)} 无法换算成毫秒数（Figma 回写只支持 "<数字>ms" 字符串或 { value, unit: "ms" } 对象形式）`)
}

export function buildFigmaWriteback(
  entries: TokenEntry[],
  rawByPath: Map<string, { original?: { $value?: unknown } }>,
  gradientAngleByPath: Map<string, number>,
): FigmaWritebackFiles {
  const files: FigmaWritebackFiles = { primitive: {}, semantic: {}, component: {}, composite: {} }

  for (const e of entries) {
    // app 级别（阶段 2 任务 4 需求 1）：文档站/导出查看器自用的变量，不对应任何 Figma 节点，
    // 不进 Figma 回写——FigmaWritebackFiles 也没有 app 这个集合。
    if (e.tier === 'app') continue

    const raw = rawByPath.get(e.path)
    // 原始未解析的取值：别名字符串（"{color.brand.default}"）原样保留，供 DTCG 解析器自己解别名；
    // 字面量则原始值与解析后的值相同（原始值层没有别名，两者本来就一致）。
    const rawValue = raw?.original?.$value ?? e.value

    // final-fix A4：DTCG 渐变色标的 position 要求落在 0..1，但仓库里有两个真实渐变（coupon-card.
    // cta-bg 1.1095、quality-traceability.card-bg-gradient-2 1.0168）的第二个色标超过 1——这在 CSS
    // 里是合法写法（渐变在到达纯色前就被截断），tokens.css 的渲染必须保留真实值不变（entryCssValue
    // 读的是 e.value，跟这里读的 rawValue 是两条独立的路径，互不影响）；但原样写进 Figma/DTCG 回写
    // 文件会产出不合规的导出。只在这一步把超过 1 的 position 截断成 1，其它字段（颜色、没超过 1
    // 的色标）原样保留——源文件的 $description 里已经为这两个变量补了一条说明这个截断的注记。
    //
    // fix round 1（P3-R11）：duration 同样需要在这一步特殊处理——Figma 变量没有 duration 类型，
    // $value 降级成纯毫秒数（msFromDuration），$type 也跟着降级成 Figma 认识的 "number"（见下面
    // figmaType），两者都只影响这一份回写文件，不影响 tokens.css/tokens.json 里 duration 类型
    // 本身（那两处仍然是真正的 "duration" + 带单位字符串，供 CSS 消费）。
    const figmaValue =
      e.type === 'gradient' && Array.isArray(rawValue)
        ? (rawValue as GradientStop[]).map((s) => (s.position > 1 ? { ...s, position: 1 } : s))
        : e.type === 'duration'
          ? msFromDuration(rawValue, e.path)
          : rawValue
    const figmaType = e.type === 'duration' ? 'number' : e.type

    const token: Record<string, unknown> = { $type: figmaType, $value: figmaValue }
    if (e.description) token.$description = e.description
    const ext: Record<string, unknown> = { label: e.label, provisional: e.provisional, figmaPath: e.figmaPath }
    if (e.type === 'gradient') {
      const angle = gradientAngleByPath.get(e.path)
      if (angle !== undefined) ext.angle = angle
    }
    // 模式（阶段 2 任务 4 需求 6）：语义集合按 DTCG 惯例把非 $ 元数据收进 $extensions["com.ddmc"]，
    // modes 跟 label/provisional/figmaPath 一样原样带过去，供设计负责人在 Figma 侧核对每个模式的取值。
    if (e.modes) ext.modes = e.modes
    token.$extensions = { 'com.ddmc': ext }

    const target = COMPOSITE_TYPES.has(e.type) ? files.composite : files[e.tier]
    insertFigmaToken(target, e.path.split('.'), token)
  }

  return files
}

// ── CLI 入口 ─────────────────────────────────────────────────
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
if (isMain) {
  const pkgRoot = fileURLToPath(new URL('..', import.meta.url))
  build({ srcDir: join(pkgRoot, 'src'), outDir: join(pkgRoot, 'dist') })
    .then(() => console.log('设计变量构建完成：packages/tokens/dist/'))
    .catch((err) => {
      console.error(err instanceof Error ? err.message : err)
      process.exitCode = 1
    })
}
