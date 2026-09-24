import type { FigmaClient } from './client.js'
import type { CensusSource } from './config.js'
import type { ComponentMeta, ComponentSetMeta, FigmaNode, SourceRole, SourceTree } from './types.js'

export type FigmaReader = Pick<FigmaClient, 'getFileMeta' | 'getNodes'>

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

export async function describeSource(client: FigmaReader, source: CensusSource): Promise<SourceInfo> {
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

/** 逐页抓取：先取页面的顶层节点（depth=1），再按批次取每个顶层节点的完整子树 */
export async function fetchSource(
  client: FigmaReader,
  source: CensusSource,
  opts: { batchSize: number; log?: (message: string) => void },
): Promise<{ info: SourceInfo; trees: SourceTree[] }> {
  const info = await describeSource(client, source)
  const trees: SourceTree[] = []
  for (const page of info.pages.filter((p) => p.selected)) {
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
      const res = await client.getNodes(source.fileKey, info.version, batch)
      for (const id of batch) {
        const entry = res.nodes[id]
        if (!entry) {
          opts.log?.(`跳过无法读取的节点 ${id}`)
          continue
        }
        roots.push(entry.document)
        Object.assign(components, entry.components ?? {})
        Object.assign(componentSets, entry.componentSets ?? {})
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
  }
  return { info, trees }
}
