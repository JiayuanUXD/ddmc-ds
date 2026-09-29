// 搜索核心（方案 §6）：纯函数，浏览器与 node 测试共用。中文按单字、相邻双字切分（总体方案 §7.1），
// 英文按词转小写做前缀匹配；完全匹配 > 前缀匹配 > 切分命中，同分时按分组顺序、标题长度排序。
export type SearchGroup = 'component' | 'block' | 'token' | 'page' | 'guide'

export interface SearchDoc {
  group: SearchGroup
  title: string
  subtitle: string
  href: string
  keywords: string[]
}

export interface SearchHit {
  doc: SearchDoc
  score: number
}

export interface HitGroup {
  group: SearchGroup
  hits: SearchHit[]
}

export const SEARCH_GROUP_ORDER: SearchGroup[] = ['component', 'block', 'token', 'page', 'guide']
export const SEARCH_GROUP_LABELS: Record<SearchGroup, string> = {
  component: '组件',
  block: '楼层与骨架',
  token: '设计变量',
  page: '页面',
  guide: '指南',
}
export const SEARCH_LIMIT = 40
export const SCORE_EXACT = 1000
export const SCORE_PREFIX = 500
export const SCORE_MATCH = 100

const CJK_RUN = /[㐀-鿿]+/g
const WORD_SPLIT = /[^a-z0-9#._-]+/
const PATH_SPLIT = /[._-]/

export function tokenize(query: string): { cjkChars: string[]; cjkBigrams: string[]; words: string[] } {
  const q = query.trim().toLowerCase()
  const runs = q.match(CJK_RUN) ?? []
  const cjkChars = runs.flatMap((run) => [...run])
  const cjkBigrams = runs.flatMap((run) => [...run].slice(1).map((ch, i) => run[i] + ch))
  const words = q.replace(CJK_RUN, ' ').split(WORD_SPLIT).filter(Boolean)
  return { cjkChars, cjkBigrams, words }
}

export function scoreDoc(doc: SearchDoc, query: string): number {
  const q = query.trim().toLowerCase()
  if (!q) return 0
  const fields = [doc.title, doc.subtitle, ...doc.keywords].map((f) => f.toLowerCase())
  if (fields.some((f) => f === q)) return SCORE_EXACT
  if (fields.some((f) => f.startsWith(q))) return SCORE_PREFIX
  const { cjkChars, cjkBigrams, words } = tokenize(q)
  if (cjkChars.length === 0 && words.length === 0) return 0
  const haystack = fields.join(' ')
  if (!cjkChars.every((ch) => haystack.includes(ch))) return 0
  const haystackWords = haystack
    .split(WORD_SPLIT)
    .filter(Boolean)
    .flatMap((w) => [w, ...w.split(PATH_SPLIT)])
  if (!words.every((w) => haystackWords.some((hw) => hw.startsWith(w)))) return 0
  return SCORE_MATCH + cjkBigrams.filter((bigram) => haystack.includes(bigram)).length
}

function groupRank(group: SearchGroup): number {
  return SEARCH_GROUP_ORDER.indexOf(group)
}

export function search(docs: readonly SearchDoc[], query: string, limit = SEARCH_LIMIT): SearchHit[] {
  return docs
    .map((doc) => ({ doc, score: scoreDoc(doc, query) }))
    .filter((hit) => hit.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        groupRank(a.doc.group) - groupRank(b.doc.group) ||
        a.doc.title.length - b.doc.title.length ||
        a.doc.title.localeCompare(b.doc.title, 'zh-Hans-CN'),
    )
    .slice(0, limit)
}

export function groupHits(hits: readonly SearchHit[]): HitGroup[] {
  const byGroup = new Map<SearchGroup, SearchHit[]>()
  for (const hit of hits) byGroup.set(hit.doc.group, [...(byGroup.get(hit.doc.group) ?? []), hit])
  return [...byGroup.entries()]
    .map(([group, groupedHits]) => ({ group, hits: groupedHits }))
    .sort((a, b) => b.hits[0]!.score - a.hits[0]!.score || groupRank(a.group) - groupRank(b.group))
}

export interface HighlightPart {
  text: string
  hit: boolean
}

export function highlightParts(text: string, query: string): HighlightPart[] {
  const q = query.trim().toLowerCase()
  if (!q) return [{ text, hit: false }]
  const start = text.toLowerCase().indexOf(q)
  if (start !== -1) {
    return [
      { text: text.slice(0, start), hit: false },
      { text: text.slice(start, start + q.length), hit: true },
      { text: text.slice(start + q.length), hit: false },
    ].filter((part) => part.text !== '')
  }
  const wanted = new Set(tokenize(q).cjkChars)
  const parts: HighlightPart[] = []
  for (const ch of text) {
    const hit = wanted.has(ch)
    const last = parts.at(-1)
    if (last && last.hit === hit) last.text += ch
    else parts.push({ text: ch, hit })
  }
  return parts
}
