import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadDecisions, loadPending, mergeItems, savePending } from '@ddmc-ds/governance'
import { analyze } from './analyze.js'
import { FigmaClient } from './client.js'
import type { CensusConfig } from './config.js'
import { fetchSource, type SourceInfo } from './fetch-sources.js'
import { downloadStructureImages, existingImages } from './images.js'
import { censusItems } from './pending-items.js'
import { renderHtml } from './report-html.js'
import { renderMarkdown } from './report-md.js'
import type { SnapRules } from './rules.js'
import type { AnalysisResult, SourceTree } from './types.js'

export interface RunOptions {
  /** 仓库根目录：输出写到 <root>/governance/ */
  root: string
  cacheDir: string
  config: CensusConfig
  rules: SnapRules
  offline: boolean
  /** 忽略节点缓存与页面缓存，重新抓取并覆盖缓存 */
  refresh?: boolean
  images: boolean
  /** YYYY-MM-DD，决定输出目录 */
  date: string
  token: string | null
  fetchImpl?: typeof fetch
  sleep?: (ms: number) => Promise<void>
  log: (message: string) => void
}

export interface RunOutcome {
  outDir: string
  result: AnalysisResult
  requests: number
  pendingCount: number
}

export async function runCensus(o: RunOptions): Promise<RunOutcome> {
  const client = new FigmaClient({
    token: o.token,
    cacheDir: o.cacheDir,
    offline: o.offline,
    refresh: o.refresh,
    minIntervalMs: o.config.minIntervalMs,
    fetchImpl: o.fetchImpl,
    sleep: o.sleep,
    log: o.log,
  })

  const infos: SourceInfo[] = []
  const trees: SourceTree[] = []
  const versionsBySource: string[][] = []
  const seenPages = new Map<string, string>()
  for (const source of o.config.sources) {
    o.log(`读取「${source.label}」…`)
    const fetched = await fetchSource(client, source, {
      batchSize: o.config.batchSize,
      offline: o.offline,
      cacheDir: o.cacheDir,
      log: o.log,
      seenPages,
    })
    infos.push(fetched.info)
    trees.push(...fetched.trees)
    versionsBySource.push(fetched.versions)
  }

  o.log('分析取值与结构…')
  const core = analyze(trees, o.rules, o.config.structure)

  const outDir = join(o.root, 'governance', 'census', o.date)
  mkdirSync(outDir, { recursive: true })
  let images = existingImages(outDir)
  if (o.images && !o.offline) {
    o.log('下载候选组件截图…')
    const fresh = await downloadStructureImages(client, [...core.structures.candidates, ...core.structures.detached], {
      outDir,
      scale: o.config.imageScale,
      max: o.config.maxImages,
      log: o.log,
    })
    images = { ...images, ...fresh }
  }

  const result: AnalysisResult = {
    ...core,
    generatedAt: new Date().toISOString(),
    sources: infos.map((i, idx) => ({
      label: i.label,
      fileKey: i.fileKey,
      fileName: i.fileName,
      role: i.role,
      version: i.version,
      pages: i.pages.filter((p) => p.selected).map((p) => p.name),
      versions: versionsBySource[idx],
    })),
    images,
  }

  const write = (name: string, content: string): void => writeFileSync(join(outDir, name), content)
  const json = (v: unknown): string => `${JSON.stringify(v, null, 2)}\n`
  write('report.html', renderHtml(result))
  write('report.md', renderMarkdown(result))
  write('candidates.json', json(result.candidates))
  write('simulation.json', json(result.snap))
  write('structures.json', json(result.structures))
  write('values.json', json(result.values))
  write(
    'sources.json',
    json({
      generatedAt: result.generatedAt,
      sources: result.sources,
      stats: result.stats,
      occurrenceCount: result.occurrenceCount,
      boundCount: result.boundCount,
      unboundFrames: result.unboundFrames,
    }),
  )

  const pending = mergeItems(loadPending(o.root, 0), loadDecisions(o.root, 0), censusItems(result, `governance/census/${o.date}/report.html`))
  savePending(o.root, 0, pending)

  return { outDir, result, requests: client.requestCount, pendingCount: pending.items.length }
}
