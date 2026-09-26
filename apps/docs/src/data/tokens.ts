// 设计变量清单（共享接口 A/D）：直接导入构建产物 tokens.json（浏览器端用 Vite 的 JSON 导入，
// 不能用 @ddmc-ds/tokens/manifest 的 loadTokenManifest()——那是读本地文件系统的 node 入口），
// 按类别切片给「设计变量」栏目的各子页使用。类别按变量路径的第一段划分——color.*/gradient.*
// （颜色，含语义分组+原始色板+渐变）、text.*（语义组合文字样式）、space.*（间距阶梯）、size.*
// （尺寸阶梯）、radius.*（圆角阶梯，含平滑度）、shadow.*、opacity.*、z.*（层级）、blur.*、
// motion.*（时长/缓动）、layout.*（版式：安全区/屏幅）；component 层与 app 层的同类值（如
// button.label-md 也是 typography）不计入这些全局类别页，前者随各自组件出现在组件页的
// 「用到的设计变量」里，后者是文档站/查看器自用值，不对外展示。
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

/** 「设计变量」栏目全部类别页覆盖的变量总集，供全局搜索（TokenSearch）使用——只在这个集合里搜，
 * 不下沉到 component/app 层（那些没有独立类别页，搜到了也无处可去）。 */
export const allCategorizedTokens: TokenEntry[] = [
  ...colorTokens,
  ...gradientTokens,
  ...typographyTokens,
  ...spacingTokens,
  ...sizeTokens,
  ...radiusTokens,
  ...shadowTokens,
  ...opacityTokens,
  ...zTokens,
  ...blurTokens,
  ...motionTokens,
  ...layoutTokens,
]

/** 变量路径顶层分段 → 类别路由段：搜索结果需要知道每条命中该链接到哪个 `/tokens/:category`。
 * `text`→typography、`gradient`归到 color 页（颜色页面本身把渐变作为色板的一节展示），其余顶层
 * 分段与路由段同名。 */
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
}

/** 某条变量在「设计变量」栏目里应该链接到哪个类别路由；不在 allCategorizedTokens 覆盖范围内的
 * 变量（component/app 层）返回 undefined。 */
export function categoryRouteFor(token: TokenEntry): string | undefined {
  return CATEGORY_ROUTE_BY_TOP_SEGMENT[topSegment(token.path)]
}

function formatGradientStopPercent(position: number): string {
  // 与 packages/tokens/scripts/build.ts 的 formatGradientStopPercent 保持一致的舍入方式，
  // 只是这里只用来生成给人看的说明文字，不进 CSS。
  const pct = Math.round(position * 100 * 1e6) / 1e6
  return `${pct}%`
}

/** 「取值」这一列的人类可读文本：按 token.type 分别格式化，同时供 TokenRow 展示与 TokenSearch
 * 按取值过滤使用（两处必须用同一份格式化逻辑，否则搜索框里能搜到的文本和页面上看到的文本不一致，
 * 用户会觉得「明明写着这个值，怎么搜不到」）。 */
export function formatTokenValue(token: TokenEntry): string {
  if (token.path.startsWith('motion.duration.')) return `${token.value}ms`
  switch (token.type) {
    case 'typography': {
      const v = token.value as TypographyValue
      const ls = v.letterSpacing ? ` · 字间距 ${v.letterSpacing}` : ''
      return `${v.fontSize}/${v.lineHeight} · 字重 ${v.fontWeight}${ls}`
    }
    case 'shadow': {
      const v = token.value as ShadowValue
      return `${v.offsetX} ${v.offsetY} ${v.blur} ${v.spread} ${v.color}`
    }
    case 'gradient': {
      const stops = token.value as GradientStop[]
      return stops.map((s) => `${s.color} ${formatGradientStopPercent(s.position)}`).join(' → ')
    }
    case 'color':
    case 'dimension':
    case 'number':
    case 'string':
    case 'fontFamily':
    case 'fontWeight':
      return String(token.value)
    default:
      return JSON.stringify(token.value)
  }
}

/** 全局搜索（需求 3）：按路径、中文名、取值文本过滤 allCategorizedTokens；空查询返回全部。
 * 中文按子串直接匹配（`includes`），不做分词——搜索范围只是几百条变量的路径/中文名/取值文本，
 * 子串匹配已经够用，不需要架构方案 §7.1 给全站搜索设计的双字切分索引。 */
export function searchTokens(query: string): TokenEntry[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return []
  return allCategorizedTokens.filter(
    (t) => t.path.toLowerCase().includes(needle) || t.label.toLowerCase().includes(needle) || formatTokenValue(t).toLowerCase().includes(needle),
  )
}
