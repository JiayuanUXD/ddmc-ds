// 指南（方案 §7.2）与快速入门文章：读目录下的 .md/.mdx，标题取第一个一级标题，小节标题（二、三级）给搜索用。
// 文件集合必须与顺序表完全一致，多出或缺少都报错并点名；同一篇既有 .md 又有 .mdx 也报错。
// 围栏代码块（``` 与 ~~~）里 # 开头的行是代码，不当标题。
// 指南（docs/guides，顺序表 GUIDE_ORDER）与快速入门（docs/quick-start，顺序表 START_GROUPS，见 start-source.ts）是同一套做法，
// 只有目录、顺序表、叫法不同，所以共用 collectArticles。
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

/** 一类文章：放在哪个目录、顺序表叫什么（报错时点名）、这类文章叫什么 */
export interface ArticleKind {
  /** 相对仓库根，如 docs/guides */
  dir: string
  /** 顺序表的名字，如 GUIDE_ORDER */
  orderName: string
  /** 顺序表所在的文件，相对仓库根 */
  orderFile: string
  /** 一篇文章在报错里怎么称呼，如「指南」 */
  noun: string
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

/** `onRead`：每读一篇就回调一次它的绝对路径，供插件记下读过哪些文件（见 virtual-module-deps.ts） */
export function collectArticles(repoRoot: string, kind: ArticleKind, order: readonly string[], onRead?: (file: string) => void): GuideSource[] {
  const dir = join(repoRoot, kind.dir)
  const files = new Map<string, string>()
  const duplicated: string[] = []
  for (const name of readdirSync(dir)) {
    const slug = name.match(GUIDE_FILE)?.[1]
    if (slug === undefined) continue
    if (files.has(slug)) duplicated.push(slug)
    files.set(slug, name)
  }
  // 同一篇不能既有 .md 又有 .mdx：悄悄挑一个的话，另一个就成了没人看的死文件
  if (duplicated.length > 0) throw new Error(`${kind.dir} 里有同名的 .md 与 .mdx：${duplicated.join('、')}，一篇${kind.noun}只能有一个文件`)
  const extra = [...files.keys()].filter((slug) => !order.includes(slug))
  const missing = order.filter((slug) => !files.has(slug))
  if (extra.length > 0 || missing.length > 0) {
    throw new Error(`${kind.dir} 与 ${kind.orderName} 对不上：多出 ${extra.join('、') || '无'}，缺少 ${missing.join('、') || '无'}（${kind.orderFile}）`)
  }
  return order.map((slug) => {
    const name = files.get(slug)!
    const file = join(dir, name)
    onRead?.(file)
    const lines = linesOutsideFences(readFileSync(file, 'utf8'))
    const title = lines.find((line) => line.startsWith('# '))?.slice(2).trim()
    if (!title) throw new Error(`${kind.dir}/${name} 没有一级标题（# 标题），无法作为${kind.noun}标题`)
    const headings = lines.filter((line) => /^#{2,3} /.test(line)).map((line) => line.replace(/^#{2,3} /, '').trim())
    return { slug, title, headings, file: `${kind.dir}/${name}` }
  })
}

const GUIDE_KIND: ArticleKind = { dir: 'docs/guides', orderName: 'GUIDE_ORDER', orderFile: 'apps/docs/src/data/guides-order.ts', noun: '指南' }

/** `onRead`：每读一篇指南就回调一次它的绝对路径，供插件记下读过哪些文件（见 virtual-module-deps.ts） */
export function collectGuides(repoRoot: string, order: readonly string[] = GUIDE_ORDER, onRead?: (file: string) => void): GuideSource[] {
  return collectArticles(repoRoot, GUIDE_KIND, order, onRead)
}
