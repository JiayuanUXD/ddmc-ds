// 设计变量清单（共享接口 A/D）：直接导入构建产物 tokens.json（浏览器端用 Vite 的 JSON 导入，
// 不能用 @ddmc-ds/tokens/manifest 的 loadTokenManifest()——那是读本地文件系统的 node 入口），
// 按类别切片给「设计变量」栏目的各子页使用。类别按变量路径的第一段划分——color.*/gradient.*
// （颜色，含语义分组+原始色板+渐变）、text.*（语义组合文字样式）、space.*（间距阶梯）、size.*
// （尺寸阶梯）、radius.*（圆角阶梯，含平滑度）、shadow.*、opacity.*、z.*（层级）、blur.*、
// motion.*（时长/缓动）、layout.*（版式：安全区/屏幅）。
//
// 阶段 2 任务 7 修复轮 1（重要项 1，ruling P2-R7）：上面十一个类别只按"已知的顶层分段"筛选，
// 漏了两类变量，导致它们在任何类别页、搜索里都找不到——
//   1. `dimension.*`（27 条，像素原始阶梯）与 `font.*`（41 条，字族/行高/字号/字重原始值）：
//      这两个 tier: primitive 的顶层分段不在上面的列表里，各自作为「原始值」小节分别挂在
//      间距页（SpacingScale.tsx）与文字页（TypeScale.tsx）——间距/尺寸/圆角三个阶梯都是
//      dimension.* 的别名，字号/行高/字重的语义组合文字样式则是引用 font.* 拼出来的；见两处
//      文件顶部注释。
//   2. `tier: 'component'` 的全部组件值：当时单独开了一个「组件值」类别页（/tokens/component）展示。
//      2026-10-09 设计负责人同意舍弃这个页面（与各组件页的「设计变量」一节重复）：组件值不再属于设计变量栏目的
//      任何类别，只在各组件页上——「设计变量」一节列组件实现真正用到的（pnpm manifest 的使用清单），没用到、
//      又要保留的写在所属组件 rules.md 的「已登记、尚未使用的设计变量」一节（apps/docs/test/component-token-visibility.test.ts
//      守着「每一条组件值都在其中一处」）。
// `categoryRouteFor`/`allCategorizedTokens`（供全局搜索用）覆盖"全部非 app 层、非组件值的变量"，不再局限于最初的
// 十一个类别；`apps/docs/test/token-orphans.test.ts` 用一个遍历 tokens.json 的测试固化这条"不漏"的承诺。app 层
// （docs.*/viewer.*）是文档站/查看器自用值，不对外展示，不需要能被找到。
//
// TokenEntry/TokenManifest 类型改用 @ddmc-ds/tokens/manifest 的唯一定义（阶段 2 任务 4 需求 4），
// 不再自己维护一份副本；只 `import type`，会被完全擦除（tsconfig 开了 verbatimModuleSyntax），
// 不会把该模块的 node:fs 读取逻辑打进文档站的浏览器构建产物。
import tokensManifest from '@ddmc-ds/tokens/tokens.json'
import type { TokenEntry as SharedTokenEntry } from '@ddmc-ds/tokens/manifest'

export type TokenTier = SharedTokenEntry['tier']
export type TokenEntry = SharedTokenEntry

export interface TypographyValue {
  fontFamily: string
  fontSize: string
  lineHeight: string
  fontWeight: number
  /** 字间距（阶段 2 任务 5 补上的可选字段）；目前只有部分组件层文字样式带这个字段，语义层
   * `text.*` 阶梯暂无——渲染/格式化都按「存在就展示，不存在就跳过」处理，不假设它一定有值 */
  letterSpacing?: string
}

export interface ShadowValue {
  offsetX: string
  offsetY: string
  blur: string
  spread: string
  color: string
}

export interface GradientStop {
  color: string
  position: number
}

export const allTokens = tokensManifest.tokens as TokenEntry[]

function topSegment(path: string): string {
  return path.split('.')[0]!
}

/** 从 dimension 类型变量的取值文本（如 "12px"）解析出像素数值，用于按大小排序展示——间距/尺寸
 * 阶梯页都要按实际像素值从小到大排列，而不是 tokens.json 里原本的（按名字字符串排的）顺序。 */
export function pxValue(value: unknown): number {
  const n = Number.parseFloat(String(value))
  return Number.isNaN(n) ? 0 : n
}

/** 颜色：色板页展示语义分组 + 原始色板（`color.*`，含原始色板与语义色两级） */
export const colorTokens: TokenEntry[] = allTokens.filter((t) => topSegment(t.path) === 'color')

/** 渐变：颜色类别页里跟色板并列的一节（`gradient.*`，语义层，全部带角度与色标——角度已经在
 * 构建期烘进 CSS 变量本身，`var(--gradient-xxx)` 直接就是完整的 `linear-gradient(...)`，
 * 展示时不需要另外读 dist/figma/composite.json 里的角度扩展字段） */
export const gradientTokens: TokenEntry[] = allTokens.filter((t) => topSegment(t.path) === 'gradient')

/** 文字样式阶梯：`text.*`（语义组合文字样式：header/paragraph/price/standard/strike） */
export const typographyTokens: TokenEntry[] = allTokens.filter((t) => topSegment(t.path) === 'text')

/** 带字间距的文字样式示例（阶段 2 任务 5 起，`letterSpacing` 目前只出现在部分组件层文字样式上）：
 * 文字类别页用它单独开一节样张，展示字间距字段确实生效，不与上面的全局阶梯混在一起——
 * 语义层 `text.*` 阶梯本身还没有任何一条带字间距。按路径排序，结果稳定。 */
export const letterSpacingTypographyTokens: TokenEntry[] = allTokens
  .filter((t) => t.type === 'typography' && (t.value as TypographyValue).letterSpacing !== undefined)
  .sort((a, b) => a.path.localeCompare(b.path))

/** 间距阶梯：`space.*`（数字阶梯 0-72，加 card.padding/page.gutter 两个具名值） */
export const spacingTokens: TokenEntry[] = allTokens.filter((t) => topSegment(t.path) === 'space')

/** 尺寸阶梯：`size.*`（数字阶梯 0-72，加图标 icon.12/16/24/32、最小触控 touch.min 等具名值） */
export const sizeTokens: TokenEntry[] = allTokens.filter((t) => topSegment(t.path) === 'size')

/** 圆角阶梯：`radius.*`（数字阶梯 + card/full 具名值 + smoothing 平滑度系数） */
export const radiusTokens: TokenEntry[] = allTokens.filter((t) => topSegment(t.path) === 'radius')

/** 阴影阶梯：`shadow.*` */
export const shadowTokens: TokenEntry[] = allTokens.filter((t) => topSegment(t.path) === 'shadow')

/** 透明度：`opacity.*`（禁用/遮罩/按压） */
export const opacityTokens: TokenEntry[] = allTokens.filter((t) => topSegment(t.path) === 'opacity')

/** 层级：`z.*`（基础/吸顶/下拉菜单/浮层/半屏面板/轻提示） */
export const zTokens: TokenEntry[] = allTokens.filter((t) => topSegment(t.path) === 'z')

/** 模糊：`blur.*` */
export const blurTokens: TokenEntry[] = allTokens.filter((t) => topSegment(t.path) === 'blur')

/** 动效：`motion.*`（时长 duration.*、缓动 easing.*） */
export const motionTokens: TokenEntry[] = allTokens.filter((t) => topSegment(t.path) === 'motion')

/** 版式：`layout.*`（安全区、屏幅） */
export const layoutTokens: TokenEntry[] = allTokens.filter((t) => topSegment(t.path) === 'layout')

/** 原始值·像素阶梯：`dimension.*`（27 条，0~72 等）。间距/尺寸/圆角三个语义阶梯都是这些原始值的
 * 别名——在间距页（SpacingScale.tsx）渲染成「原始值」一节，尺寸/圆角页各自留一句话链接过去，
 * 不重复渐染三遍（阶段 2 任务 7 修复轮 1，重要项 1）。 */
export const dimensionTokens: TokenEntry[] = allTokens.filter((t) => topSegment(t.path) === 'dimension')

/** 原始值·字族/行高/字号/字重：`font.*`（41 条）。语义层的组合文字样式 `text.*` 阶梯就是拼装这些
 * 原始值得到的——在文字页（TypeScale.tsx）渲染成「原始值」一节（阶段 2 任务 7 修复轮 1，重要项 1）。 */
export const fontTokens: TokenEntry[] = allTokens.filter((t) => topSegment(t.path) === 'font')

/** 按标签的「组·」前缀分组（如「背景·品牌」→ 组名「背景」），组名天然是中文，不需要另建英文→中文
 * 映射表。ColorPalette（语义色/原始色板分组）与 TypeScale 的「原始值」一节（字族/行高/字号/字重
 * 分组）共用同一份实现（阶段 2 任务 7 修复轮 1：此前 ColorPalette.tsx 本地维护一份，这里挪成数据层
 * 唯一定义，两处都改成从这里 import，不重复维护第二份同样的分组逻辑）。 */
export function groupByLabelPrefix(tokens: TokenEntry[]): [string, TokenEntry[]][] {
  const groups = new Map<string, TokenEntry[]>()
  for (const t of tokens) {
    const key = t.label.split('·')[0]!
    const list = groups.get(key) ?? []
    list.push(t)
    groups.set(key, list)
  }
  return [...groups.entries()]
}

/** 全局搜索（需求 3）覆盖的变量总集：阶段 2 任务 7 修复轮 1（重要项 1，ruling P2-R7）之前这里只收
 * 十一个类别页各自筛出的顶层分段，漏了 dimension.* 与 font.* 原始值。改成直接按 tier 筛：「除 app 层与组件值外的
 * 全部变量」与「有 categoryRouteFor 的全部变量」是同一件事的两种表述——`apps/docs/test/token-orphans.test.ts`
 * 用一个遍历 tokens.json 的测试固化这条"不漏"的承诺，而不是指望这里的筛选条件和那十几个类别页
 * 的筛选条件手工保持同步。组件值（tier: component）2026-10-09 起不在设计变量栏目里（「组件值」页已舍弃），
 * 只在各组件页上。 */
export const allCategorizedTokens: TokenEntry[] = allTokens.filter((t) => t.tier !== 'app' && t.tier !== 'component')

/** 变量路径顶层分段 → 类别路由段：搜索结果需要知道每条命中该链接到哪个 `/tokens/:category`。
 * `text`→typography、`gradient`归到 color 页（颜色页面本身把渐变作为色板的一节展示）、
 * `dimension`→spacing、`font`→typography（原始值分别挂在这两页，见上面两个导出的注释），其余
 * 顶层分段与路由段同名。组件值（tier: component）不属于任何类别——见 categoryRouteFor。 */
const CATEGORY_ROUTE_BY_TOP_SEGMENT: Record<string, string> = {
  color: 'color',
  gradient: 'color',
  text: 'typography',
  space: 'spacing',
  size: 'size',
  radius: 'radius',
  shadow: 'shadow',
  opacity: 'opacity',
  z: 'z',
  blur: 'blur',
  motion: 'motion',
  layout: 'layout',
  dimension: 'spacing',
  font: 'typography',
}

/** 某条变量在「设计变量」栏目里应该链接到哪个类别路由：按顶层分段查表。组件值（tier: component）不属于任何类别
 * （2026-10-09 舍弃「组件值」页，组件值只在各组件页上），app 层不参与搜索/分类展示，这两种都返回 undefined——组件值
 * 的顶层分段是组件名，也要先按 tier 排除，免得哪天某个组件名恰好与类别分段同名（如 layout）被误分进类别页。 */
export function categoryRouteFor(token: TokenEntry): string | undefined {
  if (token.tier === 'component') return undefined
  return CATEGORY_ROUTE_BY_TOP_SEGMENT[topSegment(token.path)]
}

// 类别中文名（TOKEN_CATEGORIES/TOKEN_CATEGORY_LABELS）单独放在 data/token-categories.ts，不在
// 这个文件里——那是给 Sidebar 这类常驻外壳用的轻量模块，不能反过来依赖这里（见该文件顶部注释：
// 这里会 import 整份 tokens.json，Sidebar 常驻引用会把它提升进首屏入口）。

function formatGradientStopPercent(position: number): string {
  // 与 packages/tokens/scripts/build.ts 的 formatGradientStopPercent 保持一致的舍入方式，
  // 只是这里只用来生成给人看的说明文字，不进 CSS。
  const pct = Math.round(position * 100 * 1e6) / 1e6
  return `${pct}%`
}

/** 这个主题下的取值：浅色是 value；深色有 modes.dark（tokens.json 只给夜间取值变了的变量写 modes）就取它，没有就与浅色相同 */
export function tokenValueIn(token: TokenEntry, theme: 'light' | 'dark' = 'light'): unknown {
  return theme === 'dark' && token.modes?.dark !== undefined ? token.modes.dark : token.value
}

/** 夜间取值与浅色不同（组件暗黑模式 D1 起语义颜色等有 modes.dark） */
export function hasDarkValue(token: TokenEntry): boolean {
  return token.modes?.dark !== undefined && JSON.stringify(token.modes.dark) !== JSON.stringify(token.value)
}

const THEME_LABEL = { light: '浅色', dark: '深色' } as const

/** 「取值」这一列的人类可读文本：按 token.type 分别格式化，同时供 TokenRow 展示与 TokenSearch
 * 按取值过滤使用（两处必须用同一份格式化逻辑，否则搜索框里能搜到的文本和页面上看到的文本不一致，
 * 用户会觉得「明明写着这个值，怎么搜不到」）。theme 取哪个主题的取值（组件暗黑模式 D5），默认浅色。 */
export function formatTokenValue(token: TokenEntry, theme: 'light' | 'dark' = 'light'): string {
  const value = tokenValueIn(token, theme)
  switch (token.type) {
    case 'typography': {
      const v = value as TypographyValue
      const ls = v.letterSpacing ? ` · 字间距 ${v.letterSpacing}` : ''
      return `${v.fontSize}/${v.lineHeight} · 字重 ${v.fontWeight}${ls}`
    }
    case 'shadow': {
      const v = value as ShadowValue
      return `${v.offsetX} ${v.offsetY} ${v.blur} ${v.spread} ${v.color}`
    }
    case 'gradient': {
      const stops = value as GradientStop[]
      return stops.map((s) => `${s.color} ${formatGradientStopPercent(s.position)}`).join(' → ')
    }
    case 'color':
    case 'dimension':
    case 'number':
    case 'string':
    case 'fontFamily':
    case 'fontWeight':
    // fix round 1（P3-R11）：duration 类型的 $value 现在直接是带单位的字符串（如 "200ms"，
    // 与 dimension 类型 "4px" 同一种约定），不再需要像以前 number 类型那样手动拼接 "ms" 后缀——
    // 那样拼会在这里变成 "200msms"（$value 本身已经带了单位）。
    case 'duration':
      return String(value)
    default:
      return JSON.stringify(value)
  }
}

/** 设计变量页取值一行的文字（组件暗黑模式 D5）：写外壳当前主题的取值（与旁边用 var() 画的色块一致）；夜间取值与浅色不同的，括号里写另一个主题的取值。
 * 原来一直写浅色取值，深色外壳里色块是夜间颜色、文字却是浅色取值（D1 评审 M3） */
export function tokenValueText(token: TokenEntry, theme: 'light' | 'dark'): string {
  const current = formatTokenValue(token, theme)
  if (!hasDarkValue(token)) return current
  const other = theme === 'dark' ? 'light' : 'dark'
  return `${current}（${THEME_LABEL[other]} ${formatTokenValue(token, other)}）`
}

/** 全局搜索（需求 3）：按路径、中文名、取值文本过滤 allCategorizedTokens；空查询返回全部。
 * 中文按子串直接匹配（`includes`），不做分词——搜索范围只是几百条变量的路径/中文名/取值文本，
 * 子串匹配已经够用，不需要架构方案 §7.1 给全站搜索设计的双字切分索引。 */
export function searchTokens(query: string): TokenEntry[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return []
  return allCategorizedTokens.filter(
    (t) =>
      t.path.toLowerCase().includes(needle) ||
      t.label.toLowerCase().includes(needle) ||
      // 浅色、深色两个取值都能搜到（页面上两个都写着，组件暗黑模式 D5）
      formatTokenValue(t, 'light').toLowerCase().includes(needle) ||
      formatTokenValue(t, 'dark').toLowerCase().includes(needle),
  )
}
