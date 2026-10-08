import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * 可用图片清单（接手 T15 修复）。
 *
 * T15 首次执行（099965d）三条真实生成全部失败：模型不知道 `content/assets/` 里有哪些图，编造了 `placeholder.png`、
 * `radish-main.jpg`（真实文件在 product 目录下）这类资源名，回传的 E_ASSET_MISSING 又不附候选，3 轮都改不对。
 * 这里提供两件事：
 * 1. `loadAssetCatalog`：构建上下文时从 `<contentDir>/assets/PROVENANCE.json` 读出全部可用图片（路径与图片内容 subject），
 *    不手写清单——PROVENANCE 与真实文件的一一对应由 `test/content-assets.test.ts` 守着；
 * 2. `findAssetCandidates`：给编造的资源名找最多 `ASSET_CANDIDATE_LIMIT` 个可用路径，随 E_ASSET_MISSING 回传给模型。
 */
export interface AIAssetInfo {
  /** `content/assets/` 下的相对路径，即页面配置里 `{"$asset": "<路径>"}` 的值 */
  path: string
  /** 图片内容（PROVENANCE 的 subject）；装饰图为 null */
  subject: string | null
}

/** E_ASSET_MISSING 回传的候选个数上限 */
export const ASSET_CANDIDATE_LIMIT = 10

/** 读 `<contentDir>/assets/PROVENANCE.json`；文件不存在或格式不对时返回空数组（提示词据此写明「没有可用图片」）。按路径排序。 */
export function loadAssetCatalog(contentDir: string): AIAssetInfo[] {
  const file = join(contentDir, 'assets', 'PROVENANCE.json')
  if (!existsSync(file)) return []
  let raw: unknown
  try {
    raw = JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return []
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return []
  return Object.entries(raw as Record<string, { subject?: unknown } | null>)
    .map(([path, entry]) => ({ path, subject: typeof entry?.subject === 'string' && entry.subject ? entry.subject : null }))
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
}

/** 路径的目录部分（没有目录时为空字符串） */
export function assetDir(path: string): string {
  const at = path.lastIndexOf('/')
  return at < 0 ? '' : path.slice(0, at)
}

function baseName(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1)
}

/** 编造的资源名拆成关键词：去扩展名，按 `/ - _ . 空白` 切开，丢掉纯数字与单字符片段 */
function keywords(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, '')
    .split(/[/\-_.\s]+/)
    .filter((t) => t.length >= 2 && !/^\d+$/.test(t))
}

/**
 * 给找不到的资源名挑候选（最多 `limit` 个，默认 `ASSET_CANDIDATE_LIMIT`）：
 * - 资源名带的目录在清单里存在 → 只在同目录里挑；否则在全部图片里挑；
 * - 排序：文件名完全相同的最前；其次按关键词命中数（关键词出现在路径里，或与图片内容互相包含）；
 *   再次有图片内容（subject）的优先（商品图比装饰图更常用）；其余保持清单顺序。
 */
export function findAssetCandidates(missing: string, assets: readonly AIAssetInfo[], limit: number = ASSET_CANDIDATE_LIMIT): string[] {
  const dir = assetDir(missing)
  const sameDir = dir ? assets.filter((a) => assetDir(a.path) === dir) : []
  const pool = sameDir.length > 0 ? sameDir : assets
  const words = keywords(missing)
  const base = baseName(missing).toLowerCase()

  const scored = pool.map((asset, order) => {
    const path = asset.path.toLowerCase()
    const subject = asset.subject?.toLowerCase() ?? ''
    const hits = words.filter((w) => path.includes(w) || (subject.length > 0 && (subject.includes(w) || w.includes(subject)))).length
    const score = (baseName(path) === base ? 1000 : 0) + hits * 10 + (subject ? 1 : 0)
    return { path: asset.path, score, order }
  })
  scored.sort((a, b) => b.score - a.score || a.order - b.order)
  return scored.slice(0, limit).map((s) => s.path)
}
