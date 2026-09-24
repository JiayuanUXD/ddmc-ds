import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadDecisions, loadPending, mergeItems, savePending, type Decision } from '@ddmc-ds/governance'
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
  /** 决定读写哪个阶段的 governance/pending、governance/decisions 文件，以及生成项的 phase 字段；默认 0 */
  phase?: number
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

/** <dir>/img/ 下已有的文件，原样复制到 <toDir>/img/ 下，供新目录复用截图 */
function copyImagesForward(fromDir: string, toDir: string): void {
  const fromImg = join(fromDir, 'img')
  if (!existsSync(fromImg)) return
  const toImg = join(toDir, 'img')
  mkdirSync(toImg, { recursive: true })
  for (const file of readdirSync(fromImg)) copyFileSync(join(fromImg, file), join(toImg, file))
}

/**
 * governance/decisions/ 下所有阶段（phase-<n>.json）的决策记录合并成一份——
 * 判断普查目录是否已经「定型」不能只看当前 --phase：阶段 0 的决策一样可以引用阶段 1 写出的报告目录。
 */
function loadAllDecisions(root: string): Decision[] {
  const dir = join(root, 'governance', 'decisions')
  if (!existsSync(dir)) return []
  const phases = readdirSync(dir)
    .map((f) => /^phase-(\d+)\.json$/.exec(f)?.[1])
    .filter((x): x is string => x !== undefined)
    .map(Number)
  return phases.flatMap((p) => loadDecisions(root, p).decisions)
}

/**
 * 选择本次普查要写入的目录：
 * - governance/census/<date>/ 不存在，或没有被任何阶段的 governance/decisions/phase-*.json 里的决定引用，直接用它（可以覆盖）；
 * - 否则说明有人已经基于这个目录的报告做了决定，改用第一个还不存在的 <date>-2、<date>-3……，
 *   并把最近一个已存在的同源目录的 img/ 复制过去，让截图继续可用。
 */
function pickCensusDir(root: string, date: string): { dir: string; rel: string } {
  const rel0 = `governance/census/${date}`
  const dir0 = join(root, rel0)
  const decisions = loadAllDecisions(root)
  const referenced = (rel: string): boolean => decisions.some((d) => d.ref.startsWith(`${rel}/`))
  if (!existsSync(dir0) || !referenced(rel0)) return { dir: dir0, rel: rel0 }

  let prevDir = dir0
  for (let n = 2; ; n++) {
    const rel = `governance/census/${date}-${n}`
    const dir = join(root, rel)
    if (!existsSync(dir)) {
      copyImagesForward(prevDir, dir)
      return { dir, rel }
    }
    prevDir = dir
  }
}

export async function runCensus(o: RunOptions): Promise<RunOutcome> {
  const phase = o.phase ?? 0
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

  const { dir: outDir, rel: outDirRel } = pickCensusDir(o.root, o.date)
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

  const incoming = censusItems(result, `${outDirRel}/report.html`, phase)
  const merged = mergeItems(loadPending(o.root, phase), loadDecisions(o.root, phase), incoming, { replaceKinds: ['scale', 'component'] })
  if (merged.reraised.length > 0) o.log(`以下待确认项内容发生变化，已重新提请确认：${merged.reraised.join('、')}`)
  savePending(o.root, phase, merged.file)

  return { outDir, result, requests: client.requestCount, pendingCount: merged.file.items.length }
}
