import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { CachedNode, FigmaClient } from './client.js'
import type { CensusSource } from './config.js'
import { readJsonFile, writeJsonAtomic } from './json-file.js'
import type { ComponentMeta, ComponentSetMeta, FigmaNode, SourceRole, SourceTree } from './types.js'

export type FigmaReader = Pick<FigmaClient, 'getFileMeta' | 'getNodes' | 'getNodesBatch' | 'getNode'>

export interface PageChoice {
  id: string
  name: string
  selected: boolean
}

export interface SourceInfo {
  label: string
  fileKey: string
  fileName: string
  role: SourceRole
  version: string
  pages: PageChoice[]
}

/** 一个来源的快照：联网抓取成功后写入，离线重新分析时据此重建节点树，不依赖 meta.json */
export interface SourceSnapshot {
  label: string
  fileKey: string
  fileName: string
  version: string
  fetchedAt: string
  pages: { id: string; name: string; selected: boolean; childIds: string[] }[]
}

export function snapshotSlug(label: string): string {
  return createHash('sha1').update(label).digest('hex').slice(0, 10)
}

export function snapshotPath(cacheDir: string, fileKey: string, label: string): string {
  return join(cacheDir, fileKey, `snapshot-${snapshotSlug(label)}.json`)
}

export interface FetchSourceOpts {
  batchSize: number
  /** 离线模式：读取来源快照与按节点缓存，不访问网络、不依赖 meta.json */
  offline: boolean
  cacheDir: string
  log?: (message: string) => void
  /**
   * 跨来源共享（同一次 run 里所有 fetchSource 调用传同一个 Map）：
   * key 为 `<fileKey>|<pageId>`，value 为已经普查过它的来源 label。
   * 同一个页面被多个来源配置到时，后面的来源跳过，避免重复普查、重复计入取值。
   */
  seenPages?: Map<string, string>
}

export interface FetchSourceResult {
  info: SourceInfo
  trees: SourceTree[]
  /** 用到的节点里，不同 fetchedVersion 的去重列表（离线断点续跑时可能跨版本） */
  versions: string[]
}

export function selectPages(pages: { id: string; name: string }[], source: CensusSource): PageChoice[] {
  if (source.pages === 'all') {
    return pages.map((p) => ({ ...p, selected: !source.excludePages.some((x) => p.name.includes(x)) }))
  }
  const wanted = new Set(source.pages)
  for (const id of wanted) {
    if (!pages.some((p) => p.id === id)) throw new Error(`「${source.label}」配置的页面 ${id} 不存在于文件 ${source.fileKey}`)
  }
  return pages.map((p) => ({ ...p, selected: wanted.has(p.id) }))
}

export async function describeSource(client: Pick<FigmaReader, 'getFileMeta'>, source: CensusSource): Promise<SourceInfo> {
  const meta = await client.getFileMeta(source.fileKey)
  return {
    label: source.label,
    fileKey: source.fileKey,
    fileName: meta.name,
    role: source.role,
    version: meta.version,
    pages: selectPages(meta.pages, source),
  }
}

/** 逐页抓取：先取页面的顶层节点（depth=1），再按批次取每个顶层节点的完整子树；成功后写来源快照 */
async function fetchSourceOnline(client: FigmaReader, source: CensusSource, opts: FetchSourceOpts): Promise<FetchSourceResult> {
  const info = await describeSource(client, source)
  const trees: SourceTree[] = []
  const versions = new Set<string>()
  const snapshotPages: SourceSnapshot['pages'] = []
  for (const page of info.pages) {
    if (!page.selected) {
      snapshotPages.push({ id: page.id, name: page.name, selected: false, childIds: [] })
      continue
    }
    const pageKey = `${source.fileKey}|${page.id}`
    const seenBy = opts.seenPages?.get(pageKey)
    if (seenBy) {
      opts.log?.(`页面 ${page.name} 已由「${seenBy}」普查，跳过`)
      snapshotPages.push({ id: page.id, name: page.name, selected: true, childIds: [] })
      continue
    }
    opts.seenPages?.set(pageKey, source.label)
    const shallow = await client.getNodes(source.fileKey, info.version, [page.id], 1)
    const pageNode = shallow.nodes[page.id]?.document
    if (!pageNode) throw new Error(`读取页面失败：${info.fileName} / ${page.name}`)
    const childIds = (pageNode.children ?? []).filter((c) => c.visible !== false).map((c) => c.id)
    const roots: FigmaNode[] = []
    const components: Record<string, ComponentMeta> = {}
    const componentSets: Record<string, ComponentSetMeta> = {}
    for (let i = 0; i < childIds.length; i += opts.batchSize) {
      const batch = childIds.slice(i, i + opts.batchSize)
      opts.log?.(`${info.fileName} / ${page.name}：${i + batch.length}/${childIds.length}`)
      const map = await client.getNodesBatch(source.fileKey, batch, info.version)
      for (const id of batch) {
        const entry = map[id]
        if (!entry) {
          opts.log?.(`跳过无法读取的节点 ${id}`)
          continue
        }
        roots.push(entry.document)
        Object.assign(components, entry.components)
        Object.assign(componentSets, entry.componentSets)
        versions.add(entry.fetchedVersion)
      }
    }
    trees.push({
      fileKey: source.fileKey,
      fileName: info.fileName,
      role: source.role,
      pageId: page.id,
      pageName: page.name,
      roots,
      components,
      componentSets,
    })
    snapshotPages.push({ id: page.id, name: page.name, selected: true, childIds })
  }
  const snapshot: SourceSnapshot = {
    label: source.label,
    fileKey: source.fileKey,
    fileName: info.fileName,
    version: info.version,
    fetchedAt: new Date().toISOString(),
    pages: snapshotPages,
  }
  writeJsonAtomic(snapshotPath(opts.cacheDir, source.fileKey, source.label), snapshot)
  return { info, trees, versions: [...versions] }
}

/** 离线：读取该来源上一次联网抓取写下的快照，逐个节点从按节点缓存里取完整子树 */
async function fetchSourceOffline(client: FigmaReader, source: CensusSource, opts: FetchSourceOpts): Promise<FetchSourceResult> {
  const file = snapshotPath(opts.cacheDir, source.fileKey, source.label)
  if (!existsSync(file))
    throw new Error(`离线模式下缺少缓存：「${source.label}」的来源快照。请先联网运行一次 pnpm census run。`)
  const snap = readJsonFile<SourceSnapshot>(file, '来源快照')
  const trees: SourceTree[] = []
  const versions = new Set<string>()
  for (const page of snap.pages) {
    if (!page.selected) continue
    const roots: FigmaNode[] = []
    const components: Record<string, ComponentMeta> = {}
    const componentSets: Record<string, ComponentSetMeta> = {}
    const missing: string[] = []
    for (const id of page.childIds) {
      const cached: CachedNode | null = await client.getNode(snap.fileKey, id)
      if (!cached) {
        missing.push(id)
        continue
      }
      roots.push(cached.document)
      Object.assign(components, cached.components)
      Object.assign(componentSets, cached.componentSets)
      versions.add(cached.fetchedVersion)
    }
    if (missing.length > 0)
      throw new Error(`离线模式下缺少缓存：${snap.fileName} / ${page.name} 的节点 ${missing.join('、')}。请先联网运行一次 pnpm census run。`)
    trees.push({
      fileKey: snap.fileKey,
      fileName: snap.fileName,
      role: source.role,
      pageId: page.id,
      pageName: page.name,
      roots,
      components,
      componentSets,
    })
  }
  const info: SourceInfo = {
    label: source.label,
    fileKey: snap.fileKey,
    fileName: snap.fileName,
    role: source.role,
    version: snap.version,
    pages: snap.pages.map((p) => ({ id: p.id, name: p.name, selected: p.selected })),
  }
  return { info, trees, versions: [...versions] }
}

export async function fetchSource(client: FigmaReader, source: CensusSource, opts: FetchSourceOpts): Promise<FetchSourceResult> {
  return opts.offline ? fetchSourceOffline(client, source, opts) : fetchSourceOnline(client, source, opts)
}

/**
 * 依次 describeSource；某个来源配置的页面不存在等错误不中断整体流程，
 * 报给 onError 后继续处理下一个来源，最终返回成功的那些来源的信息。
 */
export async function describeSourcesTolerant(
  client: Pick<FigmaReader, 'getFileMeta'>,
  sources: CensusSource[],
  onError: (source: CensusSource, error: Error) => void,
): Promise<SourceInfo[]> {
  const infos: SourceInfo[] = []
  for (const source of sources) {
    try {
      infos.push(await describeSource(client, source))
    } catch (e) {
      onError(source, e as Error)
    }
  }
  return infos
}
