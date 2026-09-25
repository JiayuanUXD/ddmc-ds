// 设计变量清单（共享接口 A）：直接导入构建产物 tokens.json，按类别切片给四个设计变量子页使用。
// 类别按变量路径的第一段划分——color.*、text.*（语义组合文字样式）、space.*（语义间距阶梯）、
// radius.*、shadow.*；component 层的同类值（如 button.label-md 也是 typography）不计入全局阶梯页，
// 它们随各自组件出现在组件页的「用到的设计变量」里。
import tokensManifest from '@ddmc-ds/tokens/tokens.json'

export type TokenTier = 'primitive' | 'semantic' | 'component'

export interface TokenEntry {
  path: string
  cssVar: string
  tier: TokenTier
  type: string
  value: unknown
  label: string
  description?: string
  provisional: boolean
  figmaPath: string
  utilities?: string[]
}

export interface TypographyValue {
  fontFamily: string
  fontSize: string
  lineHeight: string
  fontWeight: number
}

export interface ShadowValue {
  offsetX: string
  offsetY: string
  blur: string
  spread: string
  color: string
}

export const allTokens = tokensManifest.tokens as TokenEntry[]

function topSegment(path: string): string {
  return path.split('.')[0]!
}

/** 颜色：色板页展示原始值 + 语义值（`color.*`，含原始色板与语义色两级） */
export const colorTokens: TokenEntry[] = allTokens.filter((t) => topSegment(t.path) === 'color')

/** 文字样式阶梯：`text.*`（语义组合文字样式：header/paragraph/price/standard/strike） */
export const typographyTokens: TokenEntry[] = allTokens.filter((t) => topSegment(t.path) === 'text')

/** 间距阶梯：`space.*`（数字阶梯 + card.padding/page.gutter 两个具名值） */
export const spacingTokens: TokenEntry[] = allTokens.filter((t) => topSegment(t.path) === 'space')

/** 圆角阶梯：`radius.*` */
export const radiusTokens: TokenEntry[] = allTokens.filter((t) => topSegment(t.path) === 'radius')

/** 阴影阶梯：`shadow.*` */
export const shadowTokens: TokenEntry[] = allTokens.filter((t) => topSegment(t.path) === 'shadow')
