import { round2 } from '../color.js'
import { sourceRef } from '../walk.js'
import type { BoundKind, FigmaNode, FigmaTypeStyle, Occurrence, TypographyValue, WalkContext } from '../types.js'

const TYPO_VARIABLES = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing']

export function typographyKey(v: TypographyValue): string {
  return `${v.fontFamily}|${v.fontWeight}|${v.fontSize}|${v.lineHeight}|${v.letterSpacing}`
}

/** Figma 文字样式 → 归一化文字样式；行高统一换算为像素，自动行高记为 auto */
export function toTypography(style: FigmaTypeStyle): TypographyValue | null {
  if (style.fontSize === undefined) return null
  const fontSize = round2(style.fontSize)
  let lineHeight: number | 'auto'
  if (style.lineHeightUnit === 'INTRINSIC_%') lineHeight = 'auto'
  else if (style.lineHeightUnit === 'FONT_SIZE_%' && style.lineHeightPercentFontSize !== undefined)
    lineHeight = round2((fontSize * style.lineHeightPercentFontSize) / 100)
  else if (style.lineHeightPx !== undefined) lineHeight = round2(style.lineHeightPx)
  else lineHeight = 'auto'
  return {
    fontFamily: style.fontFamily ?? 'unknown',
    fontWeight: style.fontWeight ?? 400,
    fontSize,
    lineHeight,
    letterSpacing: round2(style.letterSpacing ?? 0),
  }
}

export function extractText(node: FigmaNode, ctx: WalkContext, out: Occurrence[]): void {
  if (node.type !== 'TEXT' || !node.style) return
  const base = toTypography(node.style)
  if (!base) return
  const vars = node.boundVariables ?? {}
  const bound: BoundKind = (node.styles?.text ?? node.styles?.texts) ? 'style' : TYPO_VARIABLES.some((k) => k in vars) ? 'variable' : null
  const push = (value: TypographyValue, b: BoundKind): void => {
    out.push({ category: 'typography', prop: 'text', key: typographyKey(value), value, bound: b, inInstance: ctx.inInstance, source: sourceRef(node, ctx) })
  }
  push(base, bound)
  const baseKey = typographyKey(base)
  for (const override of Object.values(node.styleOverrideTable ?? {})) {
    const merged = toTypography({ ...node.style, ...override })
    if (merged && typographyKey(merged) !== baseKey) push(merged, null)
  }
}
