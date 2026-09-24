import { round2 } from '../color.js'
import { sourceRef } from '../walk.js'
import type { BoundKind, Category, FigmaNode, Occurrence, WalkContext } from '../types.js'

const AUTO_LAYOUT = new Set(['HORIZONTAL', 'VERTICAL', 'GRID'])
const PADDINGS = ['paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom'] as const
const RADIUS_VARIABLES = ['cornerRadius', 'topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']

export function isAutoLayout(node: FigmaNode): boolean {
  return AUTO_LAYOUT.has(node.layoutMode ?? 'NONE')
}

function hasVariable(node: FigmaNode, ...keys: string[]): boolean {
  const vars = node.boundVariables
  return !!vars && keys.some((k) => k in vars)
}

function sizeVariable(node: FigmaNode, axis: 'width' | 'height'): boolean {
  const vars = node.boundVariables
  if (!vars) return false
  if (axis in vars) return true
  const size = vars.size
  return typeof size === 'object' && size !== null && (axis === 'width' ? 'x' : 'y') in size
}

/** 自动布局间距、圆角与平滑度、组件宽高、描边宽度 */
export function extractLayout(node: FigmaNode, ctx: WalkContext, out: Occurrence[]): void {
  const push = (category: Category, prop: string, raw: number, bound: BoundKind): void => {
    const value = round2(raw)
    out.push({ category, prop, key: String(value), value, bound, inInstance: ctx.inInstance, source: sourceRef(node, ctx) })
  }
  const bound = (yes: boolean): BoundKind => (yes ? 'variable' : null)

  // 间距：只统计自动布局（非自动布局的间距无法可靠推断）
  if (isAutoLayout(node)) {
    for (const p of PADDINGS) {
      const v = node[p]
      if (v) push('spacing', p, v, bound(hasVariable(node, p)))
    }
    if (node.itemSpacing && node.primaryAxisAlignItems !== 'SPACE_BETWEEN')
      push('spacing', 'itemSpacing', node.itemSpacing, bound(hasVariable(node, 'itemSpacing')))
    if (node.counterAxisSpacing && node.layoutWrap === 'WRAP')
      push('spacing', 'counterAxisSpacing', node.counterAxisSpacing, bound(hasVariable(node, 'counterAxisSpacing')))
  }

  // 圆角：四角相同记一次，不同则每个不同取值各记一次
  const radiusBound = bound(hasVariable(node, ...RADIUS_VARIABLES))
  let hasRadius = false
  const radii = node.rectangleCornerRadii
  if (radii && radii.some((r) => r > 0)) {
    hasRadius = true
    for (const r of new Set(radii.filter((x) => x > 0).map(round2))) push('radius', 'cornerRadius', r, radiusBound)
  } else if (node.cornerRadius && node.cornerRadius > 0) {
    hasRadius = true
    push('radius', 'cornerRadius', node.cornerRadius, radiusBound)
  }
  if (hasRadius && node.cornerSmoothing && node.cornerSmoothing > 0) push('smoothing', 'cornerSmoothing', node.cornerSmoothing, null)

  // 尺寸：组件实例与组件定义的宽高（控件高度、图标尺寸）
  if ((node.type === 'INSTANCE' || node.type === 'COMPONENT') && node.absoluteBoundingBox) {
    push('size', 'width', node.absoluteBoundingBox.width, bound(sizeVariable(node, 'width')))
    push('size', 'height', node.absoluteBoundingBox.height, bound(sizeVariable(node, 'height')))
  }

  // 描边宽度：只统计有可见描边的节点
  if (node.strokes?.some((p) => p.visible !== false) && node.strokeWeight && node.strokeWeight > 0)
    push('size', 'strokeWeight', node.strokeWeight, bound(hasVariable(node, 'strokeWeight')))
}
