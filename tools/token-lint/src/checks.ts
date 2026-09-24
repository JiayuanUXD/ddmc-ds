export type RuleId = 'TL_ARBITRARY' | 'TL_COLOR' | 'TL_LENGTH' | 'TL_PRIMITIVE'

export interface Violation {
  file: string
  line: number
  column: number
  rule: RuleId
  message: string
  text: string
}

export const MESSAGES: Record<RuleId, string> = {
  TL_ARBITRARY: '禁止使用 Tailwind 任意值写法，请改用设计变量对应的类名',
  TL_COLOR: '禁止写死颜色，请改用设计变量',
  TL_LENGTH: '禁止写死尺寸或数值，请改用设计变量',
  TL_PRIMITIVE: '不能直接引用原始值，请改用语义值或组件值',
}

const HEX = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9a-zA-Z])/
const COLOR_FUNC = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/i
const UNITS = 'px|rem|em|vh|vw|vmin|vmax|dvh|svh|lvh|pt'
const LENGTH = new RegExp(`(?<![\\w.#-])-?(?:\\d+\\.?\\d*|\\.\\d+)(?:${UNITS})(?![\\w-])`, 'g')
const PERCENT = /(?<![\w.#-])-?(?:\d+\.?\d*|\.\d+)%/g
const WHOLE_LENGTH = new RegExp(`^-?(?:\\d+\\.?\\d*|\\.\\d+)(?:${UNITS})$`)
const VAR_REF = /(?:var\(\s*|\()(--[\w-]+)/g

export function findColor(text: string): string | null {
  const m = HEX.exec(text) ?? COLOR_FUNC.exec(text)
  return m ? m[0] : null
}

/** 第一个非 0 的带单位长度；allowPercentages 为 false 时百分比也算 */
export function findLength(text: string, allowPercentages: boolean): string | null {
  for (const m of text.matchAll(LENGTH)) {
    if (!/^-?0+(?:\.0+)?[a-z]+$/.test(m[0])) return m[0]
  }
  if (!allowPercentages) {
    for (const m of text.matchAll(PERCENT)) {
      if (!/^-?0+(?:\.0+)?%$/.test(m[0])) return m[0]
    }
  }
  return null
}

export function isWholeLength(text: string): boolean {
  return WHOLE_LENGTH.test(text)
}

export function findVarRefs(text: string): string[] {
  return [...text.matchAll(VAR_REF)].map((m) => m[1])
}

/** 按方括号、圆括号外的冒号拆出变体 */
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

/**
 * Tailwind 任意值（p-[13px]、bg-[#F7F7F7]）、任意属性（[mask-type:alpha]），
 * 或 v4 的任意值修饰符（bg-brand/[0.37]）；变体里的方括号不算。
 * !important 不论写在开头（!p-[13px]，v3）还是结尾（p-[13px]!，v4）都先去掉再判断。
 */
export function findArbitrary(text: string): string | null {
  for (const token of text.split(/\s+/)) {
    if (!token.includes('[')) continue
    const utility = (splitVariants(token).at(-1) ?? '').replace(/^!/, '').replace(/!$/, '').replace(/^-/, '')
    if (/^\[[a-z-]+:.+\]$/.test(utility) || /^[a-z][a-z0-9-]*-\[.+\]$/.test(utility) || /\/\[.+\]$/.test(utility)) return token
  }
  return null
}
