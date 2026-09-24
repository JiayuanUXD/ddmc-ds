import { colorKey, colorValue, round2 } from '../color.js'
import { sourceRef } from '../walk.js'
import type { BoundKind, FigmaNode, Occurrence, ShadowValue, WalkContext } from '../types.js'

export function shadowKey(v: ShadowValue): string {
  return `${v.type}|${v.x},${v.y},${v.blur},${v.spread}|${colorKey(v.color)}`
}

/** 阴影、模糊与图层透明度 */
export function extractEffects(node: FigmaNode, ctx: WalkContext, out: Occurrence[]): void {
  const effectStyle = node.styles?.effect ?? node.styles?.effects
  for (const effect of node.effects ?? []) {
    if (effect.visible === false) continue
    const bound: BoundKind =
      effect.boundVariables && Object.keys(effect.boundVariables).length > 0 ? 'variable' : effectStyle ? 'style' : null
    if ((effect.type === 'DROP_SHADOW' || effect.type === 'INNER_SHADOW') && effect.color) {
      const value: ShadowValue = {
        type: effect.type,
        x: round2(effect.offset?.x ?? 0),
        y: round2(effect.offset?.y ?? 0),
        blur: round2(effect.radius ?? 0),
        spread: round2(effect.spread ?? 0),
        color: colorValue(effect.color),
      }
      out.push({ category: 'shadow', prop: 'effect', key: shadowKey(value), value, bound, inInstance: ctx.inInstance, source: sourceRef(node, ctx) })
    } else if (effect.type === 'LAYER_BLUR' || effect.type === 'BACKGROUND_BLUR') {
      const value = round2(effect.radius ?? 0)
      const prop = effect.type === 'LAYER_BLUR' ? 'layerBlur' : 'backgroundBlur'
      out.push({ category: 'blur', prop, key: String(value), value, bound, inInstance: ctx.inInstance, source: sourceRef(node, ctx) })
    }
  }
  if (node.opacity !== undefined && node.opacity < 1) {
    const value = round2(node.opacity)
    const bound: BoundKind = node.boundVariables && 'opacity' in node.boundVariables ? 'variable' : null
    out.push({ category: 'opacity', prop: 'layer', key: String(value), value, bound, inInstance: ctx.inInstance, source: sourceRef(node, ctx) })
  }
}
