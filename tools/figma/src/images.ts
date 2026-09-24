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

/**
 * 为每组结构的第一个示例下载截图，最多 max 张。
 * 已经在 <outDir>/img/ 下有文件的节点直接跳过；某一批取地址或某次下载失败都只记录中文警告并继续，不中断整个普查流程。
 */
export async function downloadStructureImages(
  client: Pick<FigmaClient, 'getImageUrls' | 'download'>,
  groups: StructureGroup[],
  opts: { outDir: string; scale: number; max: number; batchSize?: number; log?: (message: string) => void },
): Promise<Record<string, string>> {
  const existing = existingImages(opts.outDir)
  const byFile = new Map<string, string[]>()
  const picked = new Set<string>()
  for (const g of groups) {
    const sample = g.samples[0]
    if (!sample || picked.has(sample.nodeId)) continue
    if (picked.size >= opts.max) break
    picked.add(sample.nodeId)
    if (existing[sample.nodeId]) continue
    byFile.set(sample.fileKey, [...(byFile.get(sample.fileKey) ?? []), sample.nodeId])
  }
  const result: Record<string, string> = {}
  const batchSize = opts.batchSize ?? 20
  for (const [fileKey, ids] of byFile) {
    for (let i = 0; i < ids.length; i += batchSize) {
      const batch = ids.slice(i, i + batchSize)
      let urls: Record<string, string | null>
      try {
        urls = await client.getImageUrls(fileKey, batch, opts.scale)
      } catch (e) {
        opts.log?.(`获取截图地址失败，跳过节点 ${batch.join('、')}：${(e as Error).message}`)
        continue
      }
      for (const id of batch) {
        const url = urls[id]
        if (!url) {
          opts.log?.(`节点 ${id} 没有生成截图，跳过`)
          continue
        }
        const rel = `img/${imageFileName(id)}`
        try {
          await client.download(url, join(opts.outDir, rel))
          result[id] = rel
        } catch (e) {
          opts.log?.(`下载截图失败，跳过节点 ${id}：${(e as Error).message}`)
        }
      }
    }
  }
  return result
}
