import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadDecisions, loadPending, mergeItems, savePending, type Decision } from '@ddmc-ds/governance'
import { analyze } from './analyze.js'
import { FigmaClient } from './client.js'
import type { CensusConfig } from './config.js'
import { fetchSource, type SourceInfo } from './fetch-sources.js'
import { downloadStructureImages, existingImages } from './images.js'
import { censusItems } from './pending-items.js'
import { DDDS_SOURCE_LABEL } from './proxy/ddds-source.js'
import { DESIGN_CONTEXT_LABEL, DESIGN_CONTEXT_VERSION, loadDddsSource, loadProxySources } from './proxy/load.js'
import { renderHtml } from './report-html.js'
import { renderMarkdown } from './report-md.js'
import type { SnapRules } from './rules.js'
import type { AnalysisCore, AnalysisResult, Occurrence, SkippedStat, SourceSummary, SourceTree } from './types.js'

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
 * - governance/census/<date><suffix>/ 不存在，或没有被任何阶段的 governance/decisions/phase-*.json 里的决定引用，直接用它（可以覆盖）；
 * - 否则说明有人已经基于这个目录的报告做了决定，改用比磁盘上已存在的同源编号目录（<date><suffix>-N）都更大的下一个编号，
 *   并把编号最大的那个已存在同源目录的 img/ 复制过去，让截图继续可用。
 * suffix 用来区分代理普查（'-proxy'）与 REST 普查（''），互不冲突。
 *
 * final-fix-D（D5 验证过程中发现的真实 bug）：此前是「从 -2 起找第一个不存在的编号」，如果编号序列
 * 中间有缺口（比如 -2 从未存在过，但 -3 已经存在——can happen when an earlier -2 run's directory was
 * removed, or numbering skipped it for any other reason），会选中比已有目录更「旧」（数字更小）的
 * -2，与 findLatestCensusDir/compareCensusSuffixDesc「数字越大越新」的排序约定冲突：新写的 -2 会被
 * 排到已有的 -3 后面，coverage/文档站继续读旧的 -3，新普查结果被静默忽略。现在改成先扫一遍磁盘上
 * 这个 date+suffix 编号序列已经存在的全部目录，取其中的最大编号（隐含的无编号目录算 1），新编号
 * 必须严格比它更大，不管中间有没有缺口。
 */
function pickCensusDir(root: string, date: string, suffix = ''): { dir: string; rel: string } {
  const rel0 = `governance/census/${date}${suffix}`
  const dir0 = join(root, rel0)
  const decisions = loadAllDecisions(root)
  const referenced = (rel: string): boolean => decisions.some((d) => d.ref.startsWith(`${rel}/`))
  if (!existsSync(dir0) || !referenced(rel0)) return { dir: dir0, rel: rel0 }

  const censusRoot = join(root, 'governance', 'census')
  const numberedPrefix = `${date}${suffix}-`
  let maxN = 1 // 隐含的无编号目录（dir0）本身算第 1 份
  let latestExistingDir = dir0
  if (existsSync(censusRoot)) {
    for (const entry of readdirSync(censusRoot, { withFileTypes: true })) {
      if (!entry.isDirectory() || !entry.name.startsWith(numberedPrefix)) continue
      const n = Number(entry.name.slice(numberedPrefix.length))
      if (Number.isInteger(n) && n > maxN) {
        maxN = n
        latestExistingDir = join(censusRoot, entry.name)
      }
    }
  }
  const rel = `governance/census/${date}${suffix}-${maxN + 1}`
  const dir = join(root, rel)
  copyImagesForward(latestExistingDir, dir)
  return { dir, rel }
}

interface FinishCensusOptions {
  root: string
  date: string
  /** 输出目录后缀：REST 普查为空，代理普查为 '-proxy'（接口 B） */
  dirSuffix?: string
  phase: number
  rules: SnapRules
  structure: { minOccurrences: number; minNodes: number }
  trees: SourceTree[]
  sources: SourceSummary[]
  /** 不来自 FigmaNode 树、已经是取值记录的数据（目前只有 ddds-source.ts 扫描旧仓库源码得到的结果） */
  extraOccurrences?: Occurrence[]
  /** final-fix-D（D5）：扫描阶段就无法解析、从未进入 extraOccurrences 的取值（目前只有渐变），
   * 原样写进 sources.json，供 coverage.ts 计入覆盖率分母、列进未覆盖清单 */
  skipped?: SkippedStat[]
  /** 只有 REST 普查会传：下载候选组件截图需要 Figma 接口，代理普查没有这个能力 */
  fetchImages?: (core: AnalysisCore, outDir: string) => Promise<Record<string, string>>
  log: (message: string) => void
}

/**
 * 与数据来源无关的部分：分析取值与结构、选目录、写 7 个报告/数据文件、生成待确认项并与既有的
 * 待确认项/决定合并。census run（REST）与 census proxy（离线代理）共用这一段。
 */
async function finishCensus(o: FinishCensusOptions): Promise<Omit<RunOutcome, 'requests'>> {
  o.log('分析取值与结构…')
  const core = analyze(o.trees, o.rules, o.structure, o.extraOccurrences)

  const { dir: outDir, rel: outDirRel } = pickCensusDir(o.root, o.date, o.dirSuffix)
  mkdirSync(outDir, { recursive: true })
  let images = existingImages(outDir)
  if (o.fetchImages) images = { ...images, ...(await o.fetchImages(core, outDir)) }

  const result: AnalysisResult = { ...core, generatedAt: new Date().toISOString(), sources: o.sources, images }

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
      // final-fix-D（D5，接口 B 最小扩展）：只在真的有跳过项时才写这个字段——REST 普查、以及没有
      // 触发任何跳过的代理普查都不传，读取方（coverage.ts）本来就把它当可选字段处理，空数组和字段
      // 不存在语义相同，不写更省文件体积。
      ...(o.skipped && o.skipped.length > 0 ? { skipped: o.skipped } : {}),
    }),
  )

  const incoming = censusItems(result, `${outDirRel}/report.html`, o.phase)
  const merged = mergeItems(loadPending(o.root, o.phase), loadDecisions(o.root, o.phase), incoming, { replaceKinds: ['scale', 'component'] })
  if (merged.reraised.length > 0) o.log(`以下待确认项内容发生变化，已重新提请确认：${merged.reraised.join('、')}`)
  savePending(o.root, o.phase, merged.file)

  return { outDir, result, pendingCount: merged.file.items.length }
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

  const sources: SourceSummary[] = infos.map((i, idx) => ({
    label: i.label,
    fileKey: i.fileKey,
    fileName: i.fileName,
    role: i.role,
    version: i.version,
    pages: i.pages.filter((p) => p.selected).map((p) => p.name),
    versions: versionsBySource[idx],
  }))

  const outcome = await finishCensus({
    root: o.root,
    date: o.date,
    phase,
    rules: o.rules,
    structure: o.config.structure,
    trees,
    sources,
    fetchImages:
      o.images && !o.offline
        ? async (core, outDir) => {
            o.log('下载候选组件截图…')
            return downloadStructureImages(client, [...core.structures.candidates, ...core.structures.detached], {
              outDir,
              scale: o.config.imageScale,
              max: o.config.maxImages,
              log: o.log,
            })
          }
        : undefined,
    log: o.log,
  })

  return { ...outcome, requests: client.requestCount }
}

export interface ProxyRunOptions {
  /** 仓库根目录：读 <root>/census/proxy/，写 <root>/governance/ */
  root: string
  /** YYYY-MM-DD，决定输出目录 governance/census/<date>-proxy/ */
  date: string
  rules: SnapRules
  structure: { minOccurrences: number; minNodes: number }
  /** 决定读写哪个阶段的 governance/pending、governance/decisions 文件；代理普查默认阶段 2（本阶段的产物） */
  phase?: number
  log: (message: string) => void
}

/**
 * 代理普查：数据来自 census/proxy/ 下的离线来源（设计上下文 + 旧仓库源码），不访问网络、不需要令牌。
 * 旧仓库源码不产出 FigmaNode 树，直接产出取值记录，通过 extraOccurrences 通道并入。
 * 除了「取数据」这一步，其余（分析、写报告、合并待确认项）与 runCensus 完全共用 finishCensus。
 */
export async function runProxyCensus(o: ProxyRunOptions): Promise<RunOutcome> {
  const phase = o.phase ?? 2
  o.log(`读取「${DESIGN_CONTEXT_LABEL}」…`)
  const trees = loadProxySources(o.root)

  o.log(`读取「${DDDS_SOURCE_LABEL}」…`)
  const ddds = loadDddsSource(o.root, o.log)

  if (trees.length === 0 && !ddds) o.log('警告：census/proxy/ 下没有找到任何代理来源的数据，本次普查不会产生取值。')

  const sources: SourceSummary[] = trees.map((tree) => ({
    label: tree.fileName,
    fileKey: tree.fileKey,
    fileName: tree.fileName,
    role: tree.role,
    version: DESIGN_CONTEXT_VERSION,
    pages: [tree.pageName],
    versions: [DESIGN_CONTEXT_VERSION],
  }))
  if (ddds) sources.push(ddds.source)

  const outcome = await finishCensus({
    root: o.root,
    date: o.date,
    dirSuffix: '-proxy',
    phase,
    rules: o.rules,
    structure: o.structure,
    trees,
    sources,
    extraOccurrences: ddds?.occurrences,
    skipped: ddds?.skipped,
    log: o.log,
  })

  return { ...outcome, requests: 0 }
}
