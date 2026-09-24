import { createHash } from 'node:crypto'
import { round2 } from './color.js'
import { childContext, walk } from './walk.js'
import type { FigmaNode, LibraryUsage, SourceRef, SourceTree, StructureGroup, StructureReport, WalkContext } from './types.js'

const SHAPES = new Set(['RECTANGLE', 'ELLIPSE', 'VECTOR', 'BOOLEAN_OPERATION', 'STAR', 'LINE', 'REGULAR_POLYGON'])
const CANDIDATE_TYPES = new Set(['FRAME', 'GROUP'])

export interface Signature {
  sig: string
  nodes: number
}

/** 实例指向的组件身份：优先用组件集的 key，同一组件集的不同变体视为同一个组件 */
export function instanceIdentity(node: FigmaNode, tree: SourceTree): string {
  const meta = node.componentId ? tree.components[node.componentId] : undefined
  const set = meta?.componentSetId ? tree.componentSets[meta.componentSetId] : undefined
  return set?.key ?? meta?.key ?? node.componentId ?? '?'
}

/** 结构签名：容器看布局方向与子节点序列，文字看字号字重，实例看组件身份，图形区分是否图片；文案、尺寸、颜色不参与 */
export function makeSigner(tree: SourceTree): (node: FigmaNode) => Signature | null {
  const memo = new Map<FigmaNode, Signature | null>()
  const sign = (node: FigmaNode): Signature | null => {
    const hit = memo.get(node)
    if (hit !== undefined) return hit
    let result: Signature | null
    if (node.visible === false) result = null
    else if (node.type === 'INSTANCE') result = { sig: `I(${instanceIdentity(node, tree)})`, nodes: 1 }
    else if (node.type === 'TEXT') result = { sig: `T(${Math.round(node.style?.fontSize ?? 0)}/${node.style?.fontWeight ?? 400})`, nodes: 1 }
    else if (SHAPES.has(node.type))
      result = { sig: node.fills?.some((p) => p.type === 'IMAGE' && p.visible !== false) ? 'IMG' : 'S', nodes: 1 }
    else {
      const parts: string[] = []
      let nodes = 1
      for (const child of node.children ?? []) {
        const r = sign(child)
        if (r) {
          parts.push(r.sig)
          nodes += r.nodes
        }
      }
      result = { sig: `F${(node.layoutMode ?? 'NONE').charAt(0)}[${parts.join(',')}]`, nodes }
    }
    memo.set(node, result)
    return result
  }
  return sign
}

export function hashSig(sig: string): string {
  return createHash('sha1').update(sig).digest('hex').slice(0, 12)
}

function componentName(node: FigmaNode, tree: SourceTree): string {
  const meta = tree.components[node.id]
  const set = meta?.componentSetId ? tree.componentSets[meta.componentSetId] : undefined
  return set ? `${set.name} / ${node.name}` : node.name
}

function topNames(names: string[], limit = 5): { name: string; count: number }[] {
  const m = new Map<string, number>()
  for (const name of names) m.set(name, (m.get(name) ?? 0) + 1)
  return [...m.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit)
}

/** 祖先中的一个候选结构：签名哈希 + 所在容器节点的标识 */
interface Ancestor {
  hash: string
  key: string
}

interface Hit {
  hash: string
  sig: Signature
  node: FigmaNode
  ref: SourceRef
  width: number
  height: number
  /** 祖先中候选结构的签名哈希及所在容器 */
  ancestors: Ancestor[]
}

export function analyzeStructures(trees: SourceTree[], opts: { minOccurrences: number; minNodes: number }): StructureReport {
  // 1. 库组件的签名 → 组件名
  const componentByHash = new Map<string, string>()
  for (const tree of trees) {
    if (tree.role !== 'library') continue
    const sign = makeSigner(tree)
    walk(tree, (node) => {
      if (node.type !== 'COMPONENT') return
      const s = sign(node)
      if (!s || s.nodes < opts.minNodes) return
      const hash = hashSig(s.sig)
      if (!componentByHash.has(hash)) componentByHash.set(hash, componentName(node, tree))
    })
  }

  // 2. 页面里不属于实例、不属于组件定义、也不是整屏的 FRAME / GROUP
  const hits: Hit[] = []
  for (const tree of trees) {
    if (tree.role !== 'pages') continue
    const sign = makeSigner(tree)
    const visit = (node: FigmaNode, parent: WalkContext | null, depth: number, ancestors: Ancestor[]): void => {
      if (node.visible === false) return
      const ctx = childContext(tree, node, parent, depth)
      let next = ancestors
      if (!ctx.inInstance && !ctx.inComponent && ctx.frame !== node && CANDIDATE_TYPES.has(node.type)) {
        const s = sign(node)
        if (s && s.nodes >= opts.minNodes) {
          const hash = hashSig(s.sig)
          const box = node.absoluteBoundingBox
          hits.push({
            hash,
            sig: s,
            node,
            ref: {
              fileKey: tree.fileKey,
              pageName: tree.pageName,
              frameId: ctx.frame?.id ?? null,
              frameName: ctx.frame?.name ?? null,
              nodeId: node.id,
              nodeName: node.name,
            },
            width: round2(box?.width ?? 0),
            height: round2(box?.height ?? 0),
            ancestors,
          })
          next = [...ancestors, { hash, key: `${tree.fileKey}|${node.id}` }]
        }
      }
      for (const child of node.children ?? []) visit(child, ctx, depth + 1, next)
    }
    for (const root of tree.roots) visit(root, null, 0, [])
  }

  // 3. 按签名分组
  const byHash = new Map<string, Hit[]>()
  for (const h of hits) {
    const list = byHash.get(h.hash)
    if (list) list.push(h)
    else byHash.set(h.hash, [h])
  }
  const toGroup = (hash: string, list: Hit[]): StructureGroup => ({
    id: `component.${hash}`,
    hash,
    signature: list[0].sig.sig,
    count: list.length,
    nodeCount: list[0].sig.nodes,
    frames: new Set(list.map((h) => h.ref.frameId)).size,
    pages: [...new Set(list.map((h) => h.ref.pageName))],
    screens: [...new Set(list.map((h) => h.ref.frameName).filter((x): x is string => !!x))].slice(0, 8),
    names: topNames(list.map((h) => h.node.name)),
    samples: list.slice(0, 5).map((h) => ({ ...h.ref, width: h.width, height: h.height })),
    detachedFrom: componentByHash.get(hash) ?? null,
  })

  // 4. 去掉「每次都一对一地出现在另一个候选内部」的结构（它只是那个候选的一部分）
  const counts = new Map([...byHash].map(([hash, list]) => [hash, list.length]))
  const isRedundant = (hash: string, list: Hit[]): boolean => {
    // 所有出现位置共同的祖先候选（list 至少有一项）
    let common = new Set(list[0].ancestors.map((a) => a.hash))
    for (const h of list.slice(1)) {
      const own = new Set(h.ancestors.map((a) => a.hash))
      common = new Set([...common].filter((x) => own.has(x)))
      if (common.size === 0) return false
    }
    return [...common].some(
      (other) =>
        other !== hash &&
        counts.get(other) === list.length &&
        // 每个 other 实例恰好包含一个本结构
        new Set(list.map((h) => h.ancestors.filter((a) => a.hash === other).at(-1)?.key)).size === list.length,
    )
  }
  const byCount = (a: StructureGroup, b: StructureGroup): number =>
    b.count * b.nodeCount - a.count * a.nodeCount || b.count - a.count || a.hash.localeCompare(b.hash)
  const candidates = [...byHash]
    .filter(([hash, list]) => list.length >= opts.minOccurrences && !isRedundant(hash, list))
    .map(([hash, list]) => toGroup(hash, list))
    .sort(byCount)
  const detached = [...byHash]
    .filter(([hash]) => componentByHash.has(hash))
    .map(([hash, list]) => toGroup(hash, list))
    .sort(byCount)

  // 5. 库组件使用率：按组件集聚合，只统计最外层实例
  const usage = new Map<string, LibraryUsage>()
  const ensure = (key: string, name: string, inLibrary: boolean): LibraryUsage => {
    let u = usage.get(key)
    if (!u) {
      u = { key, name, instances: 0, inLibrary }
      usage.set(key, u)
    } else if (inLibrary) u.inLibrary = true
    return u
  }
  for (const tree of trees) {
    if (tree.role !== 'library') continue
    walk(tree, (node) => {
      if (node.type === 'COMPONENT_SET') {
        const meta = tree.componentSets[node.id]
        if (meta) ensure(meta.key, meta.name, true)
      } else if (node.type === 'COMPONENT') {
        const meta = tree.components[node.id]
        if (meta && !meta.componentSetId) ensure(meta.key, meta.name, true)
      }
    })
  }
  for (const tree of trees) {
    if (tree.role !== 'pages') continue
    walk(tree, (node, ctx) => {
      if (node.type !== 'INSTANCE' || ctx.instanceDepth !== 1 || ctx.inComponent) return
      const meta = node.componentId ? tree.components[node.componentId] : undefined
      const set = meta?.componentSetId ? tree.componentSets[meta.componentSetId] : undefined
      const key = set?.key ?? meta?.key
      if (!key) return
      ensure(key, set?.name ?? meta?.name ?? '?', false).instances++
    })
  }
  const libraryUsage = [...usage.values()].sort((a, b) => b.instances - a.instances || a.name.localeCompare(b.name))

  return { candidates, detached, libraryUsage }
}
