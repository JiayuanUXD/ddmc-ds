export type RuleId = 'TL_ARBITRARY' | 'TL_BARE' | 'TL_COLOR' | 'TL_LENGTH' | 'TL_PRIMITIVE' | 'TL_APP' | 'TL_DEPRECATED' | 'TL_VALUES' | 'TL_UNKNOWN'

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
  TL_APP: 'app 级别设计变量只能在各 app 自己的 apps/*/src 下使用，不能在组件库代码里引用（个别按文件登记的例外见 tools/token-lint/exemptions.json，如手机外壳的样式表）',
  TL_DEPRECATED: '引用了已弃用的设计变量或工具类，请改用替代项（不影响退出码，运行 pnpm tokens:migrate 可自动改写）',
  TL_VALUES: '禁止在此处从 @ddmc-ds/tokens 导入 values（原始取值），只允许在白名单路径使用，请改用 vars 或对应工具类',
  TL_UNKNOWN: '未知的工具类，Tailwind 不会为它生成样式，请检查类名是否写错',
}

/** 检查配置里 ruleExemptions[].rule 的合法取值：与 MESSAGES 的 key 保持一致，不单独维护一份列表 */
export const RULE_IDS = Object.keys(MESSAGES) as RuleId[]

/** 只报警告、不影响退出码的规则（阶段 2 任务 4 需求 2）：目前只有 TL_DEPRECATED——弃用是个
 * 渐进迁移过程（阶梯改名不能一次性波及所有引用它的组件），阶段 3 开工前再升级为错误
 * （见阶段方案 §4.2）。其余规则（含新增的 TL_VALUES）都是硬性错误。 */
export const WARNING_RULES: ReadonlySet<RuleId> = new Set(['TL_DEPRECATED'])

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

/** 按空白拆出非空 token——findArbitrary/findBare/extractUtilityTokens/TL_UNKNOWN（阶段 3 任务 3）
 * 共用这一处最基础的拆分，不各自重新写一遍 `text.split(/\s+/)`。 */
export function splitClassTokens(text: string): string[] {
  return text.split(/\s+/).filter((token) => token.length > 0)
}

/**
 * Tailwind 任意值（p-[13px]、bg-[#F7F7F7]）、任意属性（[mask-type:alpha]），
 * 或 v4 的任意值修饰符（bg-brand/[0.37]）；变体里的方括号不算。
 * !important 不论写在开头（!p-[13px]，v3）还是结尾（p-[13px]!，v4）都先去掉再判断。
 */
export function findArbitrary(text: string): string | null {
  for (const token of splitClassTokens(text)) {
    if (!token.includes('[')) continue
    const utility = (splitVariants(token).at(-1) ?? '').replace(/^!/, '').replace(/!$/, '').replace(/^-/, '')
    if (/^\[[a-z-]+:.+\]$/.test(utility) || /^[a-z][a-z0-9-]*-\[.+\]$/.test(utility) || /\/\[.+\]$/.test(utility)) return token
  }
  return null
}

/**
 * 从一段文本里按空白拆出每个 token，附带去掉变体前缀（`hover:`）、开头/结尾 `!important`、
 * 开头负号之后的"工具类名"——与 findBare/findArbitrary 用的是同一套归一化，但这里不做任何
 * 正则判断，只做归一化，交给调用方按自己的名单（如已弃用工具类集合）判断是否命中
 * （TL_DEPRECATED，阶段 2 任务 4 需求 2）。
 */
export function extractUtilityTokens(text: string): { token: string; utility: string }[] {
  return splitClassTokens(text).map((token) => ({
    token,
    utility: (splitVariants(token).at(-1) ?? '').replace(/^!/, '').replace(/!$/, '').replace(/^-/, ''),
  }))
}

/**
 * 模板字面量按 `${}` 切成若干段纯文本后，每一段是不是字符串真实边界（引号/反引号）还是插值边界
 * （`${`/`}`）——两侧分别传 `leftIsEdge`/`rightIsEdge`。返回这段文本里"完全被空白或字符串边界
 * 包住"的 token（阶段 3 任务 3 裁决 3）：紧贴插值一侧、又没有空白隔开的 token 是被截断的残片
 * （如 `` `text-${size}` `` 的 `text-`），会被丢弃；两侧都紧贴插值的单个 token（如
 * `` `${a}mid${b}` `` 里的 `mid`）整个丢弃。调用方（scan-ts.ts 的 TL_UNKNOWN）用它代替直接
 * `splitClassTokens`，避免把插值拼出来的动态类名误判成写死的字面量。
 */
export function boundedTokens(text: string, leftIsEdge: boolean, rightIsEdge: boolean): string[] {
  if (text === '') return []
  const tokens = splitClassTokens(text)
  if (tokens.length === 0) return []
  if (!leftIsEdge && !/^\s/.test(text)) tokens.shift()
  if (!rightIsEdge && !/\s$/.test(text)) tokens.pop()
  return tokens
}

/** 已弃用变量/工具类的提示文案："<发现的写法>（已弃用，请改用 <替代项>）"（阶段 2 任务 4 需求 2）；
 * scan-ts.ts/scan-css.ts 里 CSS 变量、工具类、vars.* 属性访问三种检测路径共用同一个格式。 */
export function deprecatedText(found: string, replacedBy: string): string {
  return `${found}（已弃用，请改用 ${replacedBy}）`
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
  for (const token of splitClassTokens(text)) {
    const utility = (splitVariants(token).at(-1) ?? '').replace(/^!/, '').replace(/!$/, '').replace(/^-/, '')
    if (BARE_UTILITY.test(utility) && !BARE_EXEMPT.has(utility)) return token
  }
  return null
}
