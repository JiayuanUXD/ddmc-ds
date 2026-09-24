import type { FigmaNode, SourceRef, SourceTree, WalkContext } from './types.js'

/** 由父节点上下文推出子节点上下文，walk 与自定义遍历共用，保证屏、实例、组件的判定一致 */
export function childContext(tree: SourceTree, node: FigmaNode, parent: WalkContext | null, depth: number): WalkContext {
  const isInstance = node.type === 'INSTANCE'
  return {
    tree,
    frame: parent?.frame ?? (node.type === 'SECTION' ? null : node),
    inInstance: (parent?.inInstance ?? false) || isInstance,
    instanceDepth: (parent?.instanceDepth ?? 0) + (isInstance ? 1 : 0),
    inComponent: (parent?.inComponent ?? false) || node.type === 'COMPONENT' || node.type === 'COMPONENT_SET',
    depth,
  }
}

/** 深度优先遍历一个页面的节点树；隐藏节点（visible === false）及其子树不访问 */
export function walk(tree: SourceTree, visit: (node: FigmaNode, ctx: WalkContext) => void): void {
  const step = (node: FigmaNode, parent: WalkContext | null, depth: number): void => {
    if (node.visible === false) return
    const ctx = childContext(tree, node, parent, depth)
    visit(node, ctx)
    for (const child of node.children ?? []) step(child, ctx, depth + 1)
  }
  for (const root of tree.roots) step(root, null, 0)
}

export function sourceRef(node: FigmaNode, ctx: WalkContext): SourceRef {
  return {
    fileKey: ctx.tree.fileKey,
    pageName: ctx.tree.pageName,
    frameId: ctx.frame?.id ?? null,
    frameName: ctx.frame?.name ?? null,
    nodeId: node.id,
    nodeName: node.name,
  }
}
