import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { FigmaNode, Occurrence, ScaleGroup, SkippedStat, SourceRef, SourceSummary, SourceTree } from '../types.js'
import { DDDS_SOURCE_FILE_KEY, DDDS_SOURCE_LABEL, scanDddsSource } from './ddds-source.js'
import { parseDesignContext } from './design-context.js'

export const DESIGN_CONTEXT_LABEL = '设计上下文'
/** 代理数据没有真实的 Figma 文件 key；用一个明显不是真实 key 的前缀标出，避免被误当成可用的 Figma 链接 */
export const DESIGN_CONTEXT_FILE_KEY = 'proxy:dc'
/** 代理数据没有真实的 Figma 文件版本号；用取材日期代替，报告里能看出数据的时效 */
export const DESIGN_CONTEXT_VERSION = '2026-09-23'

/**
 * 在 nodes（含子孙）里原地去掉 seen 已经记录过的 data-node-id；每保留一个节点就把它的 id 记入 seen。
 * 按调用方给定的顺序处理，先处理到的算「第一次出现」。
 */
function dedupe(nodes: FigmaNode[], seen: Set<string>): FigmaNode[] {
  const kept: FigmaNode[] = []
  for (const node of nodes) {
    if (seen.has(node.id)) continue
    seen.add(node.id)
    if (node.children) node.children = dedupe(node.children, seen)
    kept.push(node)
  }
  return kept
}

/** 设计上下文来源：census/proxy/dc/*.txt，按文件名排序后逐个解析、合并去重 */
function loadDesignContextTree(root: string): SourceTree | null {
  const dcDir = join(root, 'census', 'proxy', 'dc')
  if (!existsSync(dcDir)) return null
  const files = readdirSync(dcDir)
    .filter((f) => f.endsWith('.txt'))
    .sort()
  if (files.length === 0) return null

  const seen = new Set<string>()
  const roots: FigmaNode[] = []
  for (const file of files) {
    const text = readFileSync(join(dcDir, file), 'utf8')
    roots.push(...dedupe(parseDesignContext(text, file), seen))
  }

  return {
    fileKey: DESIGN_CONTEXT_FILE_KEY,
    fileName: DESIGN_CONTEXT_LABEL,
    role: 'proxy',
    pageId: 'proxy-dc',
    pageName: DESIGN_CONTEXT_LABEL,
    roots,
    components: {},
    componentSets: {},
  }
}

/**
 * 代理普查里，产出 FigmaNode 树（SourceTree）的来源列表——目前只有设计上下文一个。旧仓库源码
 * （ddds）不在这里：它不还原节点树，直接产出取值记录（见下面的 loadDddsSource），走 analyze() 的
 * extraOccurrences 通道，run.ts 里两个来源分别调用、各自的 SourceSummary 合并进同一份 sources.json。
 */
const PROXY_LOADERS: ((root: string) => SourceTree | null)[] = [loadDesignContextTree]

export function loadProxySources(root: string): SourceTree[] {
  return PROXY_LOADERS.map((load) => load(root)).filter((tree): tree is SourceTree => tree !== null)
}

// ─── 旧仓库源码（ddds）：不产出 FigmaNode 树，直接产出取值记录，走 analyze() 的 extraOccurrences 通道 ───

interface DddsConfig {
  dddsRoot: string
  include: string[]
  /** final-fix-B3（I5）：不是产品 UI 的目录（_draft 楼层、iOS 系统组件 mockup），整体从普查排除 */
  exclude: string[]
}

/** census/proxy/config.json：{ dddsRoot, include, exclude? }；格式不对或文件不存在时返回 null（由调用方决定如何提示） */
function readDddsConfig(root: string): DddsConfig | null {
  const configPath = join(root, 'census', 'proxy', 'config.json')
  if (!existsSync(configPath)) return null
  try {
    const raw = JSON.parse(readFileSync(configPath, 'utf8')) as Partial<Record<string, unknown>>
    const include = Array.isArray(raw.include) ? raw.include.filter((x): x is string => typeof x === 'string' && x.length > 0) : []
    const exclude = Array.isArray(raw.exclude) ? raw.exclude.filter((x): x is string => typeof x === 'string' && x.length > 0) : []
    if (typeof raw.dddsRoot !== 'string' || raw.dddsRoot.length === 0 || include.length === 0) return null
    return { dddsRoot: raw.dddsRoot, include, exclude }
  } catch {
    return null
  }
}

/** `~` 或 `~/…` 展开为用户主目录；配置里的 dddsRoot 用这种写法便于跨机器复用 */
function expandHome(p: string): string {
  return p === '~' || p.startsWith('~/') ? join(homedir(), p.slice(1)) : p
}

/** 旧仓库只读，用当前提交号标出这次扫描对应的版本，便于核对普查数据的时效；拿不到时退回固定说明 */
function dddsVersion(dddsRoot: string): string {
  try {
    // stdio 显式指定：忽略子进程 stderr，避免 ddds 不是 git 仓库时，git 自己的报错信息直接打印到控制台
    const hash = execFileSync('git', ['-C', dddsRoot, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
    return hash || '未知版本'
  } catch {
    return '未知版本（非 git 仓库或无法读取提交号）'
  }
}

export interface DddsSourceResult {
  occurrences: Occurrence[]
  /** final-fix-D（D5）：扫描阶段就无法解析、从未进入 occurrences 的取值（目前只有渐变），按
   * (分组, 原因) 聚合，供 run.ts 写进 sources.json、coverage.ts 计入覆盖率分母 */
  skipped: SkippedStat[]
  source: SourceSummary
}

/**
 * final-fix-D（D5）：scanDddsSource 的 onSkip 回调逐次触发（每次跳过一条取值），按「(分组, 原因)」
 * 聚合成 SkippedStat——与 cluster.ts 的 aggregate() 对 Occurrence 的聚合是同一个概念（合并计数、
 * samples 最多保留 5 条代表性出处），只是这里目前只有 gradient 一种分组、量也小，不值得为此再抽一个
 * 通用工具函数。
 */
function aggregateSkips(events: { reason: string; source: SourceRef }[], sampleLimit = 5): SkippedStat[] {
  const map = new Map<string, SkippedStat>()
  for (const e of events) {
    // scanDddsSource 目前只在渐变写法无法解析/省略角度时调用 onSkip，group 固定为 'gradient'；
    // 类型仍标注成 ScaleGroup（而不是字面量 'gradient'）是为了与 SkippedStat 的通用定义一致，
    // 未来如果其它取值类型也需要跳过计数，这里的聚合逻辑不用改。
    const group: ScaleGroup = 'gradient'
    const id = `${group}|${e.reason}`
    let s = map.get(id)
    if (!s) {
      s = { group, reason: e.reason, count: 0, samples: [] }
      map.set(id, s)
    }
    s.count++
    if (s.samples.length < sampleLimit) s.samples.push(e.source)
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason))
}

/**
 * 旧仓库源码来源：读 census/proxy/config.json 得到 ddds 根目录与 include 子目录，扫描其中的字面量取值。
 * 找不到配置或 ddds 目录时打印中文提示并返回 null（调用方据此让 census proxy 继续只用设计上下文），不抛错。
 */
export function loadDddsSource(root: string, log: (message: string) => void): DddsSourceResult | null {
  const config = readDddsConfig(root)
  if (!config) {
    log(`提示：未找到旧仓库源码配置 census/proxy/config.json，跳过「${DDDS_SOURCE_LABEL}」这个来源，本次普查只使用设计上下文。`)
    return null
  }
  const dddsRoot = expandHome(config.dddsRoot)
  if (!existsSync(dddsRoot)) {
    log(`提示：找不到旧仓库源码目录 ${dddsRoot}，跳过「${DDDS_SOURCE_LABEL}」这个来源，本次普查只使用设计上下文。`)
    return null
  }
  const skipEvents: { reason: string; source: SourceRef }[] = []
  const occurrences = scanDddsSource(dddsRoot, config.include, log, config.exclude, (reason, source) => skipEvents.push({ reason, source }))
  const version = dddsVersion(dddsRoot)
  return {
    occurrences,
    skipped: aggregateSkips(skipEvents),
    source: {
      label: DDDS_SOURCE_LABEL,
      fileKey: DDDS_SOURCE_FILE_KEY,
      fileName: DDDS_SOURCE_LABEL,
      role: 'proxy',
      version,
      pages: config.include,
      versions: [version],
    },
  }
}
