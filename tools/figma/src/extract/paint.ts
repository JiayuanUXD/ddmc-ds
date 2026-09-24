import { colorKey, colorValue, round2 } from '../color.js'
import { sourceRef } from '../walk.js'
import type { BoundKind, FigmaNode, FigmaPaint, GradientValue, Occurrence, WalkContext } from '../types.js'

const GRADIENTS = new Set(['GRADIENT_LINEAR', 'GRADIENT_RADIAL', 'GRADIENT_ANGULAR', 'GRADIENT_DIAMOND'])

export function gradientKey(v: GradientValue): string {
  const base = `${v.type}|${v.stops.map((s) => `${colorKey(s.color)}:${s.position}`).join(',')}`
  return v.type === 'GRADIENT_LINEAR' && v.angle !== undefined ? `${base}@${v.angle}` : base
}

/**
 * 线性渐变方向：由把手 0 → 把手 1 算出 CSS 角度（0deg = 向上，90deg = 向右），整数，0–359。
 * 把手信息缺失或两点重合时返回 undefined（兼容没有把手数据的旧缓存）。
 */
export function gradientAngle(handles: { x: number; y: number }[] | undefined): number | undefined {
  if (!handles || handles.length < 2) return undefined
  const dx = handles[1].x - handles[0].x
  const dy = handles[1].y - handles[0].y
  if (dx === 0 && dy === 0) return undefined
  const deg = (Math.atan2(dx, -dy) * 180) / Math.PI
  return Math.round((deg + 360) % 360) % 360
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
      const stops = paint.gradientStops.map((s) => ({ position: round2(s.position), color: colorValue(s.color, opacity) }))
      // 色标全透明，或填充本身透明度为 0：这个渐变在画面上不可见，不算取值
      if (opacity === 0 || stops.every((s) => s.color.alpha === 0)) continue
      const value: GradientValue = {
        type: paint.type,
        stops,
        ...(paint.type === 'GRADIENT_LINEAR' ? { angle: gradientAngle(paint.gradientHandlePositions) } : {}),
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
