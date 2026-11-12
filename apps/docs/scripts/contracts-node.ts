// Node 端读取三个包的契约（node 安全入口），供导航索引、楼层用法、搜索索引几个插件与缩略图生成脚本（scripts/thumbnails.ts）共用。
// tsImport 的原因见 nav-index-plugin.ts 顶部注释（按 tsx 规则解析 .js→.ts）。
import type { Contract } from '@ddmc-ds/ui/contracts'
import { tsImport } from 'tsx/esm/api'
import type { ZodRawShape } from 'zod'

export interface NodeContract {
  name: string
  label: string
  layer: 'ui' | 'biz' | 'block'
  status: string
  summary: string
  source: string
  figma?: { file: string; node: string }
}

export interface NodeContracts {
  all: NodeContract[]
  /** 骨架契约名 → 骨架注册表键（primary/secondary/sheet）。截图基准图与 page.json 都用这个键 */
  templateKeyByName: Map<string, string>
}

export async function loadNodeContracts(): Promise<NodeContracts> {
  const parentURL = import.meta.url
  const [{ contracts: ui }, { contracts: biz }, { contracts: blocks, templateContracts }] = await Promise.all([
    tsImport('@ddmc-ds/ui/contracts', parentURL),
    tsImport('@ddmc-ds/biz/contracts', parentURL),
    tsImport('@ddmc-ds/blocks/contracts', parentURL),
  ])
  const all = ([...ui, ...biz, ...blocks] as NodeContract[]).map((c) => ({
    name: c.name,
    label: c.label,
    layer: c.layer,
    status: c.status,
    summary: c.summary,
    source: c.source,
    ...(c.figma ? { figma: { file: c.figma.file, node: c.figma.node } } : {}),
  }))
  const templateKeyByName = new Map(Object.entries(templateContracts as Record<string, { name: string }>).map(([key, c]) => [c.name, key]))
  return { all, templateKeyByName }
}

export interface FullNodeContract {
  /** 导航用的轻量字段，与 loadNodeContracts 的一致 */
  meta: NodeContract
  /** 完整契约（参数、回调、事件）。楼层、骨架的契约可能还没有 jsonSchema，要用 src/data/with-json-schema.ts 补 */
  contract: Contract<ZodRawShape>
}

/** 与 loadNodeContracts 同一批契约，但保留完整契约对象：生成 llms.txt（scripts/llms-source.ts）要拼每个组件的参数表，需要契约本身 */
export async function loadFullContracts(): Promise<{ all: FullNodeContract[]; templateKeyByName: Map<string, string> }> {
  const parentURL = import.meta.url
  const [{ contracts: ui }, { contracts: biz }, { contracts: blocks, templateContracts }] = await Promise.all([
    tsImport('@ddmc-ds/ui/contracts', parentURL),
    tsImport('@ddmc-ds/biz/contracts', parentURL),
    tsImport('@ddmc-ds/blocks/contracts', parentURL),
  ])
  const all = ([...ui, ...biz, ...blocks] as (NodeContract & Contract<ZodRawShape>)[]).map((c) => ({
    meta: { name: c.name, label: c.label, layer: c.layer, status: c.status, summary: c.summary, source: c.source },
    contract: c as unknown as Contract<ZodRawShape>,
  }))
  const templateKeyByName = new Map(Object.entries(templateContracts as Record<string, { name: string }>).map(([key, c]) => [c.name, key]))
  return { all, templateKeyByName }
}
