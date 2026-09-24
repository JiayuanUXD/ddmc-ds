import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import type { FigmaClient } from './client.js'
import type { StructureGroup } from './types.js'

/** 节点 id 里的「:」「;」换成文件名可用的「-」「_」（节点 id 本身不含这两个字符） */
export function imageFileName(nodeId: string): string {
  return `${nodeId.replace(/:/g, '-').replace(/;/g, '_')}.png`
}

export function nodeIdFromImageFile(file: string): string {
  return file.replace(/\.png$/, '').replace(/-/g, ':').replace(/_/g, ';')
}

/** 已下载的截图（离线重新分析时沿用） */
export function existingImages(outDir: string): Record<string, string> {
  const dir = join(outDir, 'img')
  if (!existsSync(dir)) return {}
  const result: Record<string, string> = {}
  for (const file of readdirSync(dir)) {
    if (file.endsWith('.png')) result[nodeIdFromImageFile(file)] = `img/${file}`
  }
  return result
}

/** 为每组结构的第一个示例下载截图，最多 max 张 */
export async function downloadStructureImages(
  client: Pick<FigmaClient, 'getImageUrls' | 'download'>,
  groups: StructureGroup[],
  opts: { outDir: string; scale: number; max: number; batchSize?: number; log?: (message: string) => void },
): Promise<Record<string, string>> {
  const byFile = new Map<string, string[]>()
  const picked = new Set<string>()
  for (const g of groups) {
    const sample = g.samples[0]
    if (!sample || picked.has(sample.nodeId)) continue
    if (picked.size >= opts.max) break
    picked.add(sample.nodeId)
    byFile.set(sample.fileKey, [...(byFile.get(sample.fileKey) ?? []), sample.nodeId])
  }
  const result: Record<string, string> = {}
  const batchSize = opts.batchSize ?? 20
  for (const [fileKey, ids] of byFile) {
    for (let i = 0; i < ids.length; i += batchSize) {
      const batch = ids.slice(i, i + batchSize)
      const urls = await client.getImageUrls(fileKey, batch, opts.scale)
      for (const id of batch) {
        const url = urls[id]
        if (!url) {
          opts.log?.(`节点 ${id} 没有生成截图，跳过`)
          continue
        }
        const rel = `img/${imageFileName(id)}`
        await client.download(url, join(opts.outDir, rel))
        result[id] = rel
      }
    }
  }
  return result
}
