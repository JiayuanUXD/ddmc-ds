export type RuleId = 'TL_ARBITRARY' | 'TL_BARE' | 'TL_COLOR' | 'TL_LENGTH' | 'TL_PRIMITIVE' | 'TL_APP'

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
  TL_BARE: '禁止使用写死取值的 Tailwind 工具类，请改用设计变量对应的类名',
  TL_COLOR: '禁止写死颜色，请改用设计变量',
  TL_LENGTH: '禁止写死尺寸或数值，请改用设计变量',
  TL_PRIMITIVE: '不能直接引用原始值，请改用语义值或组件值',
  TL_APP: 'app 级别设计变量只能在各 app 自己的 apps/*/src 下使用，不能在组件库代码里引用',
}

/** 检查配置里 ruleExemptions[].rule 的合法取值：与 MESSAGES 的 key 保持一致，不单独维护一份列表 */
export const RULE_IDS = Object.keys(MESSAGES) as RuleId[]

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

const BARE_UTILITY =
  /^(opacity|z|ring|outline|stroke|duration|delay|rotate|scale|scale-[xy]|skew-[xy]|leading|tracking|border|border-[trblxy])-\d+(\.\d+)?$/
/** 无边框是合法取值，不算写死数值 */
const BARE_EXEMPT = new Set(['border-0', 'outline-0', 'ring-0'])

/**
 * Tailwind 裸值工具类：写死取值而非引用设计变量对应类名的数字类（opacity-37、z-12、hover:border-3、-rotate-45 等）。
 * 去掉变体前缀、首尾 !、开头 - 之后匹配；border-0/outline-0/ring-0 豁免。
 * 主题生成的命名工具类（z-overlay、opacity-disabled）值不是纯数字，天然不受影响。
 */
export function findBare(text: string): string | null {
  for (const token of text.split(/\s+/)) {
    const utility = (splitVariants(token).at(-1) ?? '').replace(/^!/, '').replace(/!$/, '').replace(/^-/, '')
    if (BARE_UTILITY.test(utility) && !BARE_EXEMPT.has(utility)) return token
  }
  return null
}
