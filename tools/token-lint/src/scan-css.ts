import { deprecatedText, extractUtilityTokens, findArbitrary, findBare, findColor, findLength, findVarRefs, MESSAGES, type RuleId, type Violation } from './checks.js'
import type { AppTierInfo, DeprecatedInfo, LintConfig } from './config.js'

function position(text: string, index: number): { line: number; column: number } {
  const before = text.slice(0, index)
  return { line: before.split('\n').length, column: index - before.lastIndexOf('\n') }
}

/** 把一段文字换成等长空白，保留换行（行号不变） */
const blank = (s: string): string => s.replace(/[^\n]/g, ' ')

/** TS 端 COLOR_PROPS 的 kebab-case 版本：这些属性即使值不是字面量颜色（比如颜色关键字 red）也要拦截 */
const COLOR_PROPS_CSS = new Set([
  'color', 'background', 'background-color', 'border-color', 'border-top-color', 'border-right-color',
  'border-bottom-color', 'border-left-color', 'outline-color', 'fill', 'stroke', 'caret-color',
  'text-decoration-color', 'box-shadow', 'text-shadow',
])

const BARE_NUMBER = /^-?(?:\d+\.?\d*|\.\d+)$/

const camelToKebab = (s: string): string => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)

export function scanCss(
  file: string,
  text: string,
  cfg: LintConfig,
  primitives: Set<string> | null,
  appTier: AppTierInfo | null = null,
  deprecated: DeprecatedInfo | null = null,
): Violation[] {
  const out: Violation[] = []
  const allowed = new Set(cfg.allowedValues)
  const unitlessKebab = new Set(cfg.unitlessProperties.map(camelToKebab))
  const report = (index: number, rule: RuleId, snippet: string): void => {
    const { line, column } = position(text, index)
    out.push({ file, line, column, rule, message: MESSAGES[rule], text: snippet })
  }

  const noComments = text.replace(/\/\*[\s\S]*?\*\//g, blank)
  // @font-face 整块放行：它的描述符（font-weight、src 的 url()…）不支持 var()——CSS 自定义属性靠
  // 级联在元素上解析，@font-face 不是元素，没有级联可言，浏览器一律按字面量解析——写死是唯一合法
  // 写法，不是"图省事"。@font-face 内部不会再嵌套大括号，用非贪婪匹配到第一个 } 即可整体抹掉
  // （用空白替换，保留换行，不影响后面报错的行号）。
  const noFontFace = noComments.replace(/@font-face\s*\{[^}]*\}/g, blank)
  for (const m of noFontFace.matchAll(/@apply\s+([^;}]+)/g)) {
    const arbitrary = findArbitrary(m[1])
    if (arbitrary) report(m.index ?? 0, 'TL_ARBITRARY', arbitrary)
    const bare = findBare(m[1])
    if (bare) report(m.index ?? 0, 'TL_BARE', bare)
    if (deprecated) {
      for (const { token, utility } of extractUtilityTokens(m[1])) {
        const dep = deprecated.byUtility.get(utility)
        if (dep) report(m.index ?? 0, 'TL_DEPRECATED', deprecatedText(token, dep.replacedBy))
      }
    }
  }

  // 去掉 @media、@apply 等规则的前导部分，只看声明（@font-face 整块已经在上面抹掉，这里
  // 处理的是它之外剩下的 @ 规则前导部分）
  const declarations = noFontFace.replace(/@[^{;]+/g, blank)
  // 选择器/前导部分（伪类冒号 :hover、属性选择器里带引号的值 [data-size="16px"] 等）
  // 会被下面的声明正则误当成 key: value，这里把每段选择器整体抹掉，只留规则体；
  // 保留 { 本身与换行，行号不受影响
  const bodiesOnly = declarations.replace(/[^;{}]*\{/g, (m) => blank(m.slice(0, -1)) + '{')
  for (const m of bodiesOnly.matchAll(/([-\w]+)\s*:\s*([^;{}]+)/g)) {
    const prop = m[1]
    const value = m[2].trim()
    if (value === '' || allowed.has(value)) continue
    const index = (m.index ?? 0) + m[0].indexOf(m[2])
    const isCustomProp = prop.startsWith('--')
    // background / background-image 引用图片地址时，url() 里的内容不是颜色（哪怕文件名看着像颜色）
    const isUrlValue = (prop === 'background' || prop === 'background-image') && /^url\(/i.test(value)

    const color = isUrlValue ? null : findColor(value)
    if (color) report(index, 'TL_COLOR', color)
    else if (!isCustomProp && !isUrlValue && COLOR_PROPS_CSS.has(prop) && !value.includes('var(')) report(index, 'TL_COLOR', value)

    const length = findLength(value, cfg.allowPercentages)
    if (length) report(index, 'TL_LENGTH', length)
    // 不在无单位清单里的属性，裸数字（没有单位、不是百分比）本身也算写死数值，比如 z-index、opacity、font-weight、line-height
    else if (!isCustomProp && value !== '0' && BARE_NUMBER.test(value) && !unitlessKebab.has(prop) && !value.includes('var('))
      report(index, 'TL_LENGTH', value)

    if (primitives) {
      for (const ref of findVarRefs(value)) if (primitives.has(ref)) report(index, 'TL_PRIMITIVE', ref)
    }
    if (appTier) {
      for (const ref of findVarRefs(value)) if (appTier.cssVars.has(ref)) report(index, 'TL_APP', ref)
    }
    if (deprecated) {
      for (const ref of findVarRefs(value)) {
        const dep = deprecated.byCssVar.get(ref)
        if (dep) report(index, 'TL_DEPRECATED', deprecatedText(ref, dep.replacedBy))
      }
    }
  }
  return out
}
