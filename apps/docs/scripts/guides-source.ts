// 指南（方案 §7.2）：读 docs/guides 下的 .md/.mdx，标题取第一个一级标题，小节标题（二、三级）给搜索用。
// 文件集合必须与 GUIDE_ORDER 完全一致，多出或缺少都报错并点名；同一篇指南既有 .md 又有 .mdx 也报错。
// 围栏代码块（``` 与 ~~~）里 # 开头的行是代码，不当标题。
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { GUIDE_ORDER } from '../src/data/guides-order.js'

export interface GuideSource {
  slug: string
  title: string
  headings: string[]
  /** 相对仓库根 */
  file: string
}

const GUIDE_FILE = /^(.+)\.mdx?$/
/** 围栏的开头：三个以上的 ` 或 ~，前面最多三个空格；反引号围栏的说明文字里不能有反引号（否则整行是行内代码，不是围栏） */
const FENCE = /^ {0,3}(?:(`{3,})[^`]*|(~{3,}).*)$/

/** 只留围栏代码块（``` 或 ~~~）之外的行：围栏里 # 开头的行是代码（如 shell 命令前的 # 注释），不是标题 */
function linesOutsideFences(text: string): string[] {
  const lines: string[] = []
  let fence: string | undefined
  for (const line of text.split('\n')) {
    const match = FENCE.exec(line)
    const marker = match?.[1] ?? match?.[2]
    if (fence) {
      // 结束的围栏：同一种字符、不比开头的短，后面没有别的字（结束的围栏不带说明文字）
      if (marker && marker[0] === fence[0] && marker.length >= fence.length && line.trim() === marker) fence = undefined
      continue
    }
    if (marker) {
      fence = marker
      continue
    }
    lines.push(line)
  }
  return lines
}

/** `onRead`：每读一篇指南就回调一次它的绝对路径，供插件记下读过哪些文件（见 virtual-module-deps.ts） */
export function collectGuides(repoRoot: string, order: readonly string[] = GUIDE_ORDER, onRead?: (file: string) => void): GuideSource[] {
  const dir = join(repoRoot, 'docs/guides')
  const files = new Map<string, string>()
  const duplicated: string[] = []
  for (const name of readdirSync(dir)) {
    const slug = name.match(GUIDE_FILE)?.[1]
    if (slug === undefined) continue
    if (files.has(slug)) duplicated.push(slug)
    files.set(slug, name)
  }
  // 同一篇指南不能既有 .md 又有 .mdx：悄悄挑一个的话，另一个就成了没人看的死文件
  if (duplicated.length > 0) throw new Error(`docs/guides 里有同名的 .md 与 .mdx：${duplicated.join('、')}，一篇指南只能有一个文件`)
  const extra = [...files.keys()].filter((slug) => !order.includes(slug))
  const missing = order.filter((slug) => !files.has(slug))
  if (extra.length > 0 || missing.length > 0) {
    throw new Error(`docs/guides 与 GUIDE_ORDER 对不上：多出 ${extra.join('、') || '无'}，缺少 ${missing.join('、') || '无'}（apps/docs/src/data/guides-order.ts）`)
  }
  return order.map((slug) => {
    const name = files.get(slug)!
    const file = join(dir, name)
    onRead?.(file)
    const lines = linesOutsideFences(readFileSync(file, 'utf8'))
    const title = lines.find((line) => line.startsWith('# '))?.slice(2).trim()
    if (!title) throw new Error(`docs/guides/${name} 没有一级标题（# 标题），无法作为指南标题`)
    const headings = lines.filter((line) => /^#{2,3} /.test(line)).map((line) => line.replace(/^#{2,3} /, '').trim())
    return { slug, title, headings, file: `docs/guides/${name}` }
  })
}
