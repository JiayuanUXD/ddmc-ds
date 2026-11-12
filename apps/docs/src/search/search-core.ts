// 搜索核心（方案 §6）：纯函数，浏览器与 node 测试共用。中文按单字、相邻双字切分（总体方案 §7.1），
// 英文按词转小写做前缀匹配；完全匹配 > 前缀匹配 > 切分命中，同分时按分组顺序、标题长度排序。
// 切分命中这一档里，每个词除了按 . _ - 拆开的各段，还补两种写法（评审修复，主会话裁定 2026-10-14：设计变量页的页内搜索去掉以后，
// 原来靠「包含就算命中」找得到的写法全站搜索也要认）：带点的词补上各级后缀（color.border.divider 补 border.divider、divider），
// #xxxxxx 补上去掉 # 的写法（#515151 补 515151）。这些写法只在这一档里用，不加进索引的关键词：加进去会落到完全匹配、前缀匹配两档，分组排序可能与「组件」组对调。
export type SearchGroup = 'component' | 'block' | 'token' | 'page' | 'guide' | 'start'

export interface SearchDoc {
  group: SearchGroup
  title: string
  subtitle: string
  href: string
  keywords: string[]
  /** 设计变量的取值：第一个是浅色取值，夜间取值与浅色不同的第二个是夜间取值（与设计变量页上写的取值同一份格式化）。与 keywords 一样参与匹配；
   * 单独放一处是为了搜索弹窗能写出命中的是哪个取值（valueHits）。别的分组没有 */
  values?: string[]
}

/** 按取值命中时命中的那个取值：theme 是它是浅色取值还是夜间取值 */
export interface ValueHit {
  text: string
  theme: 'light' | 'dark'
}

export interface SearchHit {
  doc: SearchDoc
  score: number
}

export interface HitGroup {
  group: SearchGroup
  hits: SearchHit[]
}

export const SEARCH_GROUP_ORDER: SearchGroup[] = ['component', 'block', 'token', 'page', 'guide', 'start']
export const SEARCH_GROUP_LABELS: Record<SearchGroup, string> = {
  component: '组件',
  block: '楼层与骨架',
  token: '设计变量',
  page: '页面',
  guide: '指南',
  start: '快速入门',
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

/** 一个词在切分命中时可以被前缀匹配的各种写法：词本身、按 . _ - 拆开的各段、带点的各级后缀、去掉开头 # 的写法（见文件头） */
function wordForms(word: string): string[] {
  const dotted = word.split('.')
  const suffixes = dotted.slice(1).map((_, i) => dotted.slice(i + 1).join('.'))
  return [word, ...word.split(PATH_SPLIT), ...suffixes, ...(word.startsWith('#') ? [word.slice(1)] : [])]
}

/** 一组文字（已转小写）里切分命中时可以被前缀匹配的全部词 */
function haystackWordsOf(haystack: string): string[] {
  return haystack.split(WORD_SPLIT).filter(Boolean).flatMap(wordForms)
}

/** 一组字段对查询的得分：完全匹配 > 前缀匹配 > 切分命中（中文逐字都在、每个英文词是某个词某种写法的前缀，再按命中的相邻双字加分） */
function scoreFields(rawFields: readonly string[], query: string): number {
  const q = query.trim().toLowerCase()
  if (!q) return 0
  const fields = rawFields.map((f) => f.toLowerCase())
  if (fields.some((f) => f === q)) return SCORE_EXACT
  if (fields.some((f) => f.startsWith(q))) return SCORE_PREFIX
  const { cjkChars, cjkBigrams, words } = tokenize(q)
  if (cjkChars.length === 0 && words.length === 0) return 0
  const haystack = fields.join(' ')
  if (!cjkChars.every((ch) => haystack.includes(ch))) return 0
  const haystackWords = haystackWordsOf(haystack)
  if (!words.every((w) => haystackWords.some((hw) => hw.startsWith(w)))) return 0
  return SCORE_MATCH + cjkBigrams.filter((bigram) => haystack.includes(bigram)).length
}

const docFields = (doc: SearchDoc, withValues = true): string[] => [doc.title, doc.subtitle, ...doc.keywords, ...(withValues ? (doc.values ?? []) : [])]

export function scoreDoc(doc: SearchDoc, query: string): number {
  return scoreFields(docFields(doc), query)
}

/** 设计变量按取值命中时，命中的是哪个取值（评审修复，2026-10-14：搜索弹窗在副标题后写出来，让人知道为什么命中）。
 * 只在取值确实让这条结果命中、或者让它得分更高时才算——去掉取值后得分一样的（路径、中文名已经说明了为什么命中），返回空。
 * 算进来的取值：整个查询能匹配它的，或者查询里某个英文词是它某个词的前缀的（「分割线 #515151」这种中文名与取值一起才命中的）。 */
export function valueHits(doc: SearchDoc, query: string): ValueHit[] {
  const values = doc.values ?? []
  if (values.length === 0) return []
  const score = scoreDoc(doc, query)
  if (score === 0 || scoreFields(docFields(doc, false), query) >= score) return []
  const { words } = tokenize(query)
  return values
    .map((text, index): ValueHit => ({ text, theme: index === 0 ? 'light' : 'dark' }))
    .filter(({ text }) => {
      if (scoreFields([text], query) > 0) return true
      const valueWords = haystackWordsOf(text.toLowerCase())
      return words.some((w) => valueWords.some((vw) => vw.startsWith(w)))
    })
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
