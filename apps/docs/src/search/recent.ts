// 最近搜索（方案 §6）：最多 5 条，按选择时间倒序。本地存储不可用时返回空、写入失败返回空——
// 界面上就不出现「最近搜索」这一栏，搜索本身照常。
import type { SearchDoc } from './search-core.js'

export const RECENT_STORAGE_KEY = 'ddmc-docs:recent-searches'
export const RECENT_LIMIT = 5

function isSearchDoc(value: unknown): value is SearchDoc {
  if (!value || typeof value !== 'object') return false
  const doc = value as Partial<SearchDoc>
  return typeof doc.href === 'string' && typeof doc.title === 'string' && typeof doc.subtitle === 'string' && typeof doc.group === 'string' && Array.isArray(doc.keywords)
}

export function readRecent(): SearchDoc[] {
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(isSearchDoc).slice(0, RECENT_LIMIT) : []
  } catch {
    return []
  }
}

export function pushRecent(doc: SearchDoc): SearchDoc[] {
  const next = [doc, ...readRecent().filter((d) => d.href !== doc.href)].slice(0, RECENT_LIMIT)
  try {
    window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next))
    return next
  } catch {
    return []
  }
}
