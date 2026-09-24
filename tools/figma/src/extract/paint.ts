import { colorKey, colorValue, round2 } from '../color.js'
import { sourceRef } from '../walk.js'
import type { BoundKind, FigmaNode, FigmaPaint, GradientValue, Occurrence, WalkContext } from '../types.js'

const GRADIENTS = new Set(['GRADIENT_LINEAR', 'GRADIENT_RADIAL', 'GRADIENT_ANGULAR', 'GRADIENT_DIAMOND'])

export function gradientKey(v: GradientValue): string {
  return `${v.type}|${v.stops.map((s) => `${colorKey(s.color)}:${s.position}`).join(',')}`
}

function styleRef(node: FigmaNode, kind: 'fill' | 'stroke'): string | undefined {
  const s = node.styles
  if (!s) return undefined
  return kind === 'fill' ? (s.fill ?? s.fills) : (s.stroke ?? s.strokes)
}

function pushPaints(
  paints: FigmaPaint[] | undefined,
  node: FigmaNode,
  ctx: WalkContext,
  prop: string,
  bound: (p: FigmaPaint) => BoundKind,
  out: Occurrence[],
): void {
  for (const paint of paints ?? []) {
    if (paint.visible === false) continue
    const opacity = paint.opacity ?? 1
    if (paint.type === 'SOLID' && paint.color) {
      const value = colorValue(paint.color, opacity)
      if (value.alpha === 0) continue
      out.push({ category: 'color', prop, key: colorKey(value), value, bound: bound(paint), inInstance: ctx.inInstance, source: sourceRef(node, ctx) })
    } else if (GRADIENTS.has(paint.type) && paint.gradientStops) {
      const value: GradientValue = {
        type: paint.type,
        stops: paint.gradientStops.map((s) => ({ position: round2(s.position), color: colorValue(s.color, opacity) })),
      }
      out.push({ category: 'gradient', prop, key: gradientKey(value), value, bound: bound(paint), inInstance: ctx.inInstance, source: sourceRef(node, ctx) })
    }
  }
}

/** 填充、描边、文字颜色与渐变 */
export function extractPaints(node: FigmaNode, ctx: WalkContext, out: Occurrence[]): void {
  const byNode =
    (kind: 'fill' | 'stroke') =>
    (p: FigmaPaint): BoundKind =>
      p.boundVariables?.color ? 'variable' : styleRef(node, kind) ? 'style' : null
  if (node.type === 'TEXT') {
    pushPaints(node.fills, node, ctx, 'text', byNode('fill'), out)
    for (const override of Object.values(node.styleOverrideTable ?? {})) {
      pushPaints(override.fills, node, ctx, 'text', (p) => (p.boundVariables?.color ? 'variable' : null), out)
    }
    return
  }
  pushPaints(node.fills, node, ctx, 'fill', byNode('fill'), out)
  if ((node.strokeWeight ?? 1) > 0) pushPaints(node.strokes, node, ctx, 'stroke', byNode('stroke'), out)
}
