import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { FigmaClient, FigmaHttpError, RateLimitError, type LibraryComponentMeta, type NodesResponse } from './client.js'
import type { FigmaColor, FigmaEffect, FigmaNode, FigmaPaint, FigmaTypeStyle } from './types.js'

/**
 * T10（D-2 取数）：`pnpm census nodes` 的实现。
 * - 节点：`GET https://api.figma.com/v1/files/<key>/nodes?ids=…`（不限深度），每个 id 写一份原始 JSON 与一份可读树；
 * - 切图：`GET /v1/images/<key>?ids=…&scale=…&format=png` 拿到地址后下载，下载请求不带令牌（FigmaClient.download）。
 * 令牌只放在发往 api.figma.com 的请求头里，不写进任何文件；报错信息里出现令牌一律抹掉。
 */

export interface PullNodesOptions {
  fileKey: string
  ids: string[]
  outDir: string
  token: string
  /** 要导出 PNG 的节点 id */
  images?: string[]
  scale?: number
  fetchImpl?: typeof fetch
  sleep?: (ms: number) => Promise<void>
  minIntervalMs?: number
  /**
   * 远程库组件（`components[id].remote === true`，或子树为空的组件/组件集）去库文件取：
   * `GET /v1/components/:key`（组件集 `/v1/component_sets/:key`）拿库文件 key 与节点 id，再取库文件的节点，
   * 写到 `library/<库文件 key>/{nodes,trees}/`，对应关系写 `remote-map.json`。403/404 时把原始响应（抹掉令牌）
   * 存进 `remote-errors/` 并报错停下。
   */
  resolveRemote?: boolean
  /** 单个 JSON 超过这个字节数就写成 .json.gz，默认 5 MB（P10） */
  gzipOverBytes?: number
  log?: (message: string) => void
}

export interface PullNodesResult {
  /** 写出的文件（相对 outDir） */
  files: string[]
  /** 返回的 components 元数据里出现的所属组件集 id（去重排序），用于再取一次组件集 */
  componentSetIds: string[]
  /** 导出接口返回 null 的切图 id */
  missingImages: string[]
  requestCount: number
  /** --resolve-remote 时：本文件节点 → 库文件节点的对应关系（同 remote-map.json） */
  remote: RemoteMapping[]
  /** --resolve-remote 时：按 key 查不到的远程组件/组件集（404，原始响应在 remote-errors/） */
  unresolved: { localId: string; kind: 'component' | 'componentSet'; key: string; status: number }[]
}

export interface RemoteMapping {
  localId: string
  kind: 'component' | 'componentSet'
  key: string
  name: string
  libraryFileKey: string
  libraryNodeId: string
  libraryComponentSetId?: string
}

const DEFAULT_GZIP_OVER = 5 * 1024 * 1024

/** 节点 id 做文件名：「:」与「;」换成「-」 */
export function safeFileName(id: string): string {
  return id.replace(/[:;]/g, '-')
}

function redact(message: string, token: string): string {
  return token ? message.split(token).join('***') : message
}

export async function pullNodes(opts: PullNodesOptions): Promise<PullNodesResult> {
  try {
    return await pullNodesInner(opts)
  } catch (e) {
    const err = e as Error
    const message = redact(err.message, opts.token)
    // 不再加「限流：」前缀：CLI 打印时会加（评审 Minor 2）
    if (e instanceof RateLimitError) throw new RateLimitError(message, e)
    throw new Error(message)
  }
}

async function pullNodesInner(opts: PullNodesOptions): Promise<PullNodesResult> {
  const rawLog = opts.log ?? (() => {})
  // 客户端的重试日志里可能带底层报错原文（例如网络错误），一律先抹掉令牌（评审 Minor 1）
  const log = (message: string) => rawLog(redact(message, opts.token))
  const client = new FigmaClient({
    token: opts.token,
    // 不写任何接口缓存：取数结果只按下面的格式写进 outDir（评审 Minor 4）
    cacheDir: '',
    minIntervalMs: opts.minIntervalMs ?? 6500,
    // 主会话裁定：429 按 Retry-After 退避，最多重试 3 次，仍失败就停下
    maxRetries: 3,
    fetchImpl: opts.fetchImpl,
    sleep: opts.sleep,
    log,
  })
  const files: string[] = []
  const setIds = new Set<string>()
  const gzipOver = opts.gzipOverBytes ?? DEFAULT_GZIP_OVER

  /** 把一次节点请求的结果按 id 逐个写成 <sub>nodes/<id>.json(.gz) 与 <sub>trees/<id>.txt */
  const writeNodes = (data: NodesResponse & { lastModified?: string; version?: string }, ids: string[], sub: string) => {
    const missing = ids.filter((id) => !data.nodes?.[id])
    if (missing.length > 0) throw new Error(`Figma 没有返回这些节点：${missing.join('、')}`)
    mkdirSync(join(opts.outDir, sub, 'nodes'), { recursive: true })
    mkdirSync(join(opts.outDir, sub, 'trees'), { recursive: true })
    for (const id of ids) {
      const entry = data.nodes[id]!
      const raw = { name: data.name, lastModified: data.lastModified, version: data.version, nodes: { [id]: entry } }
      const body = JSON.stringify(raw, null, 1)
      const base = safeFileName(id)
      const rel = Buffer.byteLength(body) > gzipOver ? `${sub}nodes/${base}.json.gz` : `${sub}nodes/${base}.json`
      writeFileSync(join(opts.outDir, rel), rel.endsWith('.gz') ? gzipSync(body) : body)
      files.push(rel)
      writeFileSync(join(opts.outDir, `${sub}trees/${base}.txt`), renderTree(entry.document))
      files.push(`${sub}trees/${base}.txt`)
      log(`节点 ${id}「${entry.document.name}」已写出${sub ? `（${sub.replace(/\/$/, '')}）` : ''}`)
    }
  }

  /** 403/404 等：把原始响应（抹掉令牌）存进 remote-errors/<name>.json，再把错误抛出去（停下，不重试） */
  const keepEvidence = async <T>(name: string, run: () => Promise<T>): Promise<T> => {
    try {
      return await run()
    } catch (e) {
      if (e instanceof FigmaHttpError) {
        mkdirSync(join(opts.outDir, 'remote-errors'), { recursive: true })
        const record = { request: `GET ${e.url}`, status: e.status, body: redact(e.body, opts.token) }
        writeFileSync(join(opts.outDir, 'remote-errors', `${safeFileName(name)}.json`), `${JSON.stringify(record, null, 2)}\n`)
        files.push(`remote-errors/${safeFileName(name)}.json`)
      }
      throw e
    }
  }

  const remote: RemoteMapping[] = []
  const unresolved: PullNodesResult['unresolved'] = []
  if (opts.ids.length > 0) {
    const data = await client.fetchNodesRaw(opts.fileKey, opts.ids)
    writeNodes(data, opts.ids, '')
    for (const id of opts.ids) {
      for (const c of Object.values(data.nodes[id]!.components ?? {})) if (c.componentSetId) setIds.add(c.componentSetId)
    }

    if (opts.resolveRemote) {
      for (const id of opts.ids) {
        const entry = data.nodes[id]!
        const doc = entry.document
        const empty = (doc.children ?? []).length === 0
        const comp = entry.components?.[id]
        const set = entry.componentSets?.[id]
        let kind: RemoteMapping['kind']
        let key: string
        if (doc.type === 'COMPONENT' && comp && (comp.remote === true || empty)) {
          kind = 'component'
          key = comp.key
        } else if (doc.type === 'COMPONENT_SET' && set && empty) {
          kind = 'componentSet'
          key = set.key
        } else continue
        let meta: LibraryComponentMeta
        try {
          meta =
            kind === 'component'
              ? (await keepEvidence(`components-${key}`, () => client.getComponentMeta(key))).meta
              : (await keepEvidence(`component_sets-${key}`, () => client.getComponentSetMeta(key))).meta
        } catch (e) {
          // 404 = 这个 key 在可访问的团队库里查不到（未发布或无权）：已存证，记下来接着查下一个（每个 key 只请求一次）；
          // 403 等其它错误（令牌问题）直接停下
          if (!(e instanceof FigmaHttpError) || e.status !== 404) throw e
          unresolved.push({ localId: id, kind, key, status: e.status })
          log(`远程${kind === 'component' ? '组件' : '组件集'} ${id}：按 key 查不到（404），已存证`)
          continue
        }
        const mapping: RemoteMapping = { localId: id, kind, key, name: doc.name, libraryFileKey: meta.file_key, libraryNodeId: meta.node_id }
        const setId = meta.containing_frame?.containingComponentSet?.nodeId
        if (kind === 'component' && setId) mapping.libraryComponentSetId = setId
        remote.push(mapping)
        log(`远程${kind === 'component' ? '组件' : '组件集'} ${id} → 库文件 ${meta.file_key} 节点 ${meta.node_id}`)
      }
      const byFile = new Map<string, string[]>()
      for (const m of remote) {
        const list = byFile.get(m.libraryFileKey) ?? []
        for (const nid of [m.libraryNodeId, m.libraryComponentSetId]) if (nid && !list.includes(nid)) list.push(nid)
        byFile.set(m.libraryFileKey, list)
      }
      for (const [libKey, libIds] of byFile) {
        const libData = await keepEvidence(`files-${libKey}-nodes`, () => client.fetchNodesRaw(libKey, libIds))
        writeNodes(libData, libIds, `library/${libKey}/`)
      }
      if (remote.length > 0 || unresolved.length > 0) {
        writeFileSync(join(opts.outDir, 'remote-map.json'), `${JSON.stringify(remote, null, 2)}\n`)
        files.push('remote-map.json')
      }
      if (unresolved.length > 0) {
        writeFileSync(join(opts.outDir, 'remote-unresolved.json'), `${JSON.stringify(unresolved, null, 2)}\n`)
        files.push('remote-unresolved.json')
      }
    }
  }

  const missingImages: string[] = []
  if (opts.images && opts.images.length > 0) {
    const urls = await client.getImageUrls(opts.fileKey, opts.images, opts.scale ?? 3)
    for (const id of opts.images) {
      const url = urls[id]
      if (!url) {
        missingImages.push(id)
        log(`切图 ${id}：Figma 没有给出导出地址`)
        continue
      }
      const rel = `images/${safeFileName(id)}.png`
      await client.download(url, join(opts.outDir, rel))
      files.push(rel)
    }
  }

  return { files, componentSetIds: [...setIds].sort(), missingImages, requestCount: client.requestCount, remote, unresolved }
}

// ─── 可读树 ───

interface TreeNode extends FigmaNode {
  characters?: string
  characterStyleOverrides?: number[]
  componentProperties?: Record<string, { type: string; value: unknown }>
  componentPropertyDefinitions?: Record<string, { type: string; defaultValue?: unknown; variantOptions?: string[] }>
  blendMode?: string
  strokeAlign?: string
  individualStrokeWeights?: { top: number; right: number; bottom: number; left: number }
  counterAxisAlignItems?: string
  clipsContent?: boolean
  style?: FigmaTypeStyle & { textAlignHorizontal?: string; textDecoration?: string; textTruncation?: string; maxLines?: number }
}

function num(n: number): string {
  return String(Math.round(n * 100) / 100)
}

function hex(c: FigmaColor, opacity = 1): string {
  const h = (v: number) =>
    Math.round(v * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase()
  const a = (c.a ?? 1) * opacity
  return `#${h(c.r)}${h(c.g)}${h(c.b)}${a < 1 ? `@${num(a)}` : ''}`
}

function paint(p: FigmaPaint): string {
  const op = p.opacity ?? 1
  if (p.type === 'SOLID' && p.color) return hex(p.color, op)
  if (p.type.startsWith('GRADIENT_')) {
    const stops = (p.gradientStops ?? [])
      .map((s) => `${hex(s.color, op)}${s.position > 0 && s.position < 1 ? ` ${num(s.position)}` : ''}`)
      .join('→')
    const hp = p.gradientHandlePositions
    const dir = hp && hp.length >= 2 ? ` [${num(hp[0].x)},${num(hp[0].y)}→${num(hp[1].x)},${num(hp[1].y)}]` : ''
    return `${p.type}(${stops})${dir}`
  }
  return op < 1 ? `${p.type}@${num(op)}` : p.type
}

function paints(list: FigmaPaint[] | undefined): string | null {
  if (!list) return null
  const shown = list.filter((p) => p.visible !== false)
  return shown.length > 0 ? shown.map(paint).join(',') : null
}

function effect(e: FigmaEffect): string {
  const parts = [num(e.offset?.x ?? 0), num(e.offset?.y ?? 0), num(e.radius ?? 0), num(e.spread ?? 0)]
  return `${e.type}(${parts.join(',')}${e.color ? `,${hex(e.color)}` : ''})`
}

function font(s: FigmaTypeStyle | undefined): string | null {
  if (!s || s.fontSize === undefined) return null
  const lh = s.lineHeightPx !== undefined ? num(s.lineHeightPx) : '?'
  return `${num(s.fontSize)}/${lh}/${s.fontWeight ?? '?'}/${num(s.letterSpacing ?? 0)}`
}

function quote(text: string): string {
  return `"${text.replace(/\n/g, '\\n')}"`
}

function fmtValue(v: unknown): string {
  return typeof v === 'string' ? v : JSON.stringify(v)
}

/** 混排文字：按 characterStyleOverrides 分段，写出每段与覆盖样式 */
function runs(node: TreeNode): string | null {
  const ov = node.characterStyleOverrides
  const table = node.styleOverrideTable
  const chars = node.characters
  if (!ov || ov.length === 0 || !table || !chars) return null
  const list = [...chars]
  const out: string[] = []
  let start = 0
  const at = (i: number) => (i < ov.length ? ov[i] : 0)
  for (let i = 1; i <= list.length; i++) {
    if (i < list.length && at(i) === at(start)) continue
    const id = at(start)
    const seg = list.slice(start, i).join('')
    const st = id !== 0 ? table[String(id)] : undefined
    const desc = st ? [font({ ...node.style, ...st }), paints(st.fills)].filter(Boolean).join(' ') : '基础样式'
    out.push(`${quote(seg)}:${desc}`)
    start = i
  }
  return out.length > 1 ? `[${out.join('; ')}]` : null
}

function describe(node: TreeNode, parentBox: FigmaNode['absoluteBoundingBox'] | undefined): string {
  const parts: string[] = [`${node.type} ${quote(node.name)} (${node.id})`]
  const box = node.absoluteBoundingBox
  if (box) parts.push(`${num(box.width)}x${num(box.height)}`)
  if (box && parentBox) parts.push(`at=${num(box.x - parentBox.x)},${num(box.y - parentBox.y)}`)
  if (node.visible === false) parts.push('visible=false')
  if (node.opacity !== undefined && node.opacity < 1) parts.push(`op=${num(node.opacity)}`)
  if (node.cornerRadius) parts.push(`r=${num(node.cornerRadius)}`)
  if (node.rectangleCornerRadii && node.rectangleCornerRadii.some((r) => r !== 0)) parts.push(`radii=${node.rectangleCornerRadii.map(num).join('/')}`)
  const fill = paints(node.fills)
  if (fill) parts.push(`fill=${fill}`)
  const stroke = paints(node.strokes)
  if (stroke) {
    parts.push(`stroke=${stroke}`)
    const sides = node.individualStrokeWeights
    if (sides) parts.push(`sw=${[sides.top, sides.right, sides.bottom, sides.left].map(num).join('/')}`)
    else if (node.strokeWeight !== undefined) parts.push(`sw=${num(node.strokeWeight)}`)
    if (node.strokeAlign) parts.push(`sa=${node.strokeAlign}`)
  }
  const fx = (node.effects ?? []).filter((e) => e.visible !== false)
  if (fx.length > 0) parts.push(`fx=${fx.map(effect).join(',')}`)
  if (node.blendMode && node.blendMode !== 'PASS_THROUGH' && node.blendMode !== 'NORMAL') parts.push(`blend=${node.blendMode}`)
  if (node.layoutMode && node.layoutMode !== 'NONE') {
    parts.push(`layout=${node.layoutMode === 'HORIZONTAL' ? 'H' : node.layoutMode === 'VERTICAL' ? 'V' : node.layoutMode}`)
    parts.push(
      `pad=${[node.paddingTop, node.paddingRight, node.paddingBottom, node.paddingLeft].map((v) => num(v ?? 0)).join('/')}`,
    )
    parts.push(`gap=${num(node.itemSpacing ?? 0)}`)
    const align = [node.primaryAxisAlignItems, node.counterAxisAlignItems].filter(Boolean).join('/')
    if (align) parts.push(`align=${align}`)
  }
  if (node.clipsContent) parts.push('clip')
  if (node.type === 'TEXT') {
    const f = font(node.style)
    if (f) parts.push(`font=${f}`)
    if (node.style?.fontFamily) parts.push(`ff=${node.style.fontFamily}`)
    if (node.style?.textAlignHorizontal && node.style.textAlignHorizontal !== 'LEFT') parts.push(`ta=${node.style.textAlignHorizontal}`)
    if (node.style?.textDecoration && node.style.textDecoration !== 'NONE') parts.push(`deco=${node.style.textDecoration}`)
    if (node.style?.textTruncation === 'ENDING' && node.style.maxLines) parts.push(`lines=${node.style.maxLines}`)
    if (node.characters !== undefined) parts.push(quote(node.characters))
    const r = runs(node)
    if (r) parts.push(`runs=${r}`)
  }
  if (node.componentId) parts.push(`comp=${node.componentId}`)
  if (node.componentProperties && Object.keys(node.componentProperties).length > 0) {
    const props = Object.entries(node.componentProperties).map(([k, v]) => `${k}=${fmtValue(v.value)}`)
    parts.push(`props={${props.join('; ')}}`)
  }
  if (node.componentPropertyDefinitions && Object.keys(node.componentPropertyDefinitions).length > 0) {
    const defs = Object.entries(node.componentPropertyDefinitions).map(
      ([k, d]) =>
        `${k}:${d.type}=${fmtValue(d.defaultValue)}${d.variantOptions ? `[${d.variantOptions.join('|')}]` : ''}`,
    )
    parts.push(`defs={${defs.join('; ')}}`)
  }
  return parts.join(' ')
}

function walkTree(node: TreeNode, depth: number, parentBox: FigmaNode['absoluteBoundingBox'] | undefined, out: string[]): void {
  out.push(`${'  '.repeat(depth)}${describe(node, parentBox)}`)
  for (const child of node.children ?? []) walkTree(child as TreeNode, depth + 1, node.absoluteBoundingBox, out)
}

/**
 * 可读树：每行 `类型 "名字" (id) 宽x高 at=相对父层x,y visible=false? op= r=/radii= fill= stroke= sw=（各边不同时为上/右/下/左） sa= fx= blend=
 * layout= pad=上/右/下/左 gap= align= font=字号/行高/字重/字距 ff= ta= deco= lines=（超出省略的最多行数） "文字" runs= comp= props= defs=`，子层缩进两格。
 */
export function renderTree(node: FigmaNode, depth = 0): string {
  const out: string[] = []
  walkTree(node as TreeNode, depth, undefined, out)
  return `${out.join('\n')}\n`
}
