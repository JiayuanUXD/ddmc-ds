import { findArbitrary, findColor, findLength, findVarRefs, MESSAGES, type RuleId, type Violation } from './checks.js'
import type { LintConfig } from './config.js'

function position(text: string, index: number): { line: number; column: number } {
  const before = text.slice(0, index)
  return { line: before.split('\n').length, column: index - before.lastIndexOf('\n') }
}

/** 把一段文字换成等长空白，保留换行（行号不变） */
const blank = (s: string): string => s.replace(/[^\n]/g, ' ')

export function scanCss(file: string, text: string, cfg: LintConfig, primitives: Set<string> | null): Violation[] {
  const out: Violation[] = []
  const allowed = new Set(cfg.allowedValues)
  const report = (index: number, rule: RuleId, snippet: string): void => {
    const { line, column } = position(text, index)
    out.push({ file, line, column, rule, message: MESSAGES[rule], text: snippet })
  }

  const noComments = text.replace(/\/\*[\s\S]*?\*\//g, blank)
  for (const m of noComments.matchAll(/@apply\s+([^;}]+)/g)) {
    const arbitrary = findArbitrary(m[1])
    if (arbitrary) report(m.index ?? 0, 'TL_ARBITRARY', arbitrary)
  }

  // 去掉 @media、@apply 等规则的前导部分，只看声明
  const declarations = noComments.replace(/@[^{;]+/g, blank)
  // 选择器/前导部分（伪类冒号 :hover、属性选择器里带引号的值 [data-size="16px"] 等）
  // 会被下面的声明正则误当成 key: value，这里把每段选择器整体抹掉，只留规则体；
  // 保留 { 本身与换行，行号不受影响
  const bodiesOnly = declarations.replace(/[^;{}]*\{/g, (m) => blank(m.slice(0, -1)) + '{')
  for (const m of bodiesOnly.matchAll(/([-\w]+)\s*:\s*([^;{}]+)/g)) {
    const value = m[2].trim()
    if (value === '' || allowed.has(value)) continue
    const index = (m.index ?? 0) + m[0].indexOf(m[2])
    const color = findColor(value)
    if (color) report(index, 'TL_COLOR', color)
    const length = findLength(value, cfg.allowPercentages)
    if (length) report(index, 'TL_LENGTH', length)
    if (primitives) {
      for (const ref of findVarRefs(value)) if (primitives.has(ref)) report(index, 'TL_PRIMITIVE', ref)
    }
  }
  return out
}
