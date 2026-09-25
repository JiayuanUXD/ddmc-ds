import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import type { FigmaNode, SourceTree } from '../types.js'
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
 * 代理普查的来源列表。目前只有设计上下文一个来源；旧仓库源码（ddds）由后续任务加入，
 * 届时在这里追加一个读取函数即可，run.ts、cli.ts 都不需要再改。
 */
const PROXY_LOADERS: ((root: string) => SourceTree | null)[] = [loadDesignContextTree]

export function loadProxySources(root: string): SourceTree[] {
  return PROXY_LOADERS.map((load) => load(root)).filter((tree): tree is SourceTree => tree !== null)
}
