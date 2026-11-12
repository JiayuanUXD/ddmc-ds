// llms.txt（设计说明 2026-11-10 §5）：把文档站的内容生成成给 AI 读的纯 Markdown，开发服务器与生产构建都提供，仓库里不提交生成物。
//
// 产出（键是相对站点根的路径，没有开头的 /）：
// - llms.txt：一段简介加目录，每项一行「名称、一句话、指向单项 Markdown 的相对链接」；
// - llms-full.txt：目录里全部内容按目录顺序拼成一份全文；
// - llms/<类别>/<名称>.md：单项 Markdown，类别是 start、guides、components、tokens、pages。
//
// 数据一律来自文档站自己用的那一份，不另写一套：
// - 组件、楼层、骨架：与组件页「复制为 Markdown」同一个函数（src/pages/components/component-markdown.ts 的 buildComponentMarkdown），
//   契约、使用规则、楼层用法的来源也与组件页一致，所以两边逐字相同（test/browser/llms.test.tsx 逐字比对）；
// - 设计变量：与设计变量页、搜索索引同一份格式化（src/data/tokens.ts）；
// - 快速入门、指南：原文（docs/quick-start、docs/guides），只把里面的站内链接换成相对的 .md 路径，换不了的去掉链接只留文字，不留死链；
// - 页面：content/pages/<id>/page.json 原文，加上骨架、状态、用到的楼层。
// 覆盖率看板、治理决定、环境变量一概不收（只收文档站上本来就展示的内容）。
import { existsSync, readFileSync } from 'node:fs'
import { join, posix } from 'node:path'
import { pathToFileURL } from 'node:url'
import { tsImport } from 'tsx/esm/api'
import { TOKEN_CATEGORIES } from '../src/data/token-categories.js'
import { withJsonSchema } from '../src/data/with-json-schema.js'
import { buildComponentMarkdown, markdownInputFrom } from '../src/pages/components/component-markdown.js'
import type { TokenEntry } from '../src/data/tokens.js'
import { collectBlockUsage } from './block-usage-plugin.js'
import { loadFullContracts } from './contracts-node.js'
import { collectGuides } from './guides-source.js'
import { collectPageNav } from './nav-index-plugin.js'
import { collectStart } from './start-source.js'

/** 一项内容：写在目录里的一行，也是 llms/ 下的一个文件、全文里的一节 */
interface LlmsItem {
  /** 文件路径（键），如 llms/components/Button.md */
  path: string
  /** 目录里显示的名称 */
  title: string
  /** 目录里的一句话 */
  summary: string
  /** 内容。里面写成站内路由形式的链接（/start/…、/guides/…、/components/…、/tokens/…、/pages/…）会按 rewriteLinks 换掉 */
  body: string
  /** 内容里的站内链接要不要处理：组件的内容要与「复制为 Markdown」逐字一致，不能动 */
  rewrite: boolean
}

interface LlmsSection {
  title: string
  items: LlmsItem[]
}

const SITE_TITLE = '叮咚设计系统'
const INTRO = `${SITE_TITLE}是叮咚买菜移动端的设计系统：设计变量 → 组件 → 楼层 → 页面，代码是唯一标准。下面是文档站内容的 Markdown 版本，给 AI 读；每一项是一个单独的文件，想一次读完用全文。`

const EXTERNAL_OR_ANCHOR = /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i
/** 行内的 Markdown 链接或图片：![替代文字](地址)、[文字](地址 "标题") */
const MARKDOWN_LINK = /(!?)\[([^\]\n]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g
/** 围栏的开头（与 scripts/guides-source.ts 的同一个判断） */
const FENCE = /^ {0,3}(?:(`{3,})[^`]*|(~{3,}).*)$/

/** 站内路由 → 它对应的文件键；不是已知的路由返回 undefined */
function routeToPath(route: string): string | undefined {
  const match = /^\/(start|guides|components|tokens|pages)\/([^/]+)\/?$/.exec(route)
  return match ? `llms/${match[1]}/${match[2]}.md` : undefined
}

/**
 * 把一段 Markdown 里的链接处理成不会死的样子：
 * - 外链（有协议）、#锚点原样保留；
 * - 站内路由链接：指向的内容在目录里有，`fromPath` 给了就换成相对它的 .md 路径，没给（全文里）就只留文字；
 * - 其它站内或仓库里的相对链接：去掉链接只留文字；图片只留替代文字。
 * 围栏代码块和行内代码里的方括号不动。
 */
export function rewriteLinks(markdown: string, known: ReadonlySet<string>, fromPath?: string): string {
  let fence: string | undefined
  return markdown
    .split('\n')
    .map((line) => {
      const match = FENCE.exec(line)
      const marker = match?.[1] ?? match?.[2]
      if (fence !== undefined) {
        if (marker && marker[0] === fence[0] && marker.length >= fence.length && line.trim() === marker) fence = undefined
        return line
      }
      if (marker) {
        fence = marker
        return line
      }
      // 行内代码（成对的反引号）切出去不处理
      return line
        .split(/(`[^`]*`)/)
        .map((part, index) => (index % 2 === 1 ? part : rewriteLinksInText(part, known, fromPath)))
        .join('')
    })
    .join('\n')
}

function rewriteLinksInText(text: string, known: ReadonlySet<string>, fromPath: string | undefined): string {
  return text.replace(MARKDOWN_LINK, (whole, bang: string, label: string, href: string) => {
    if (bang) return label
    if (EXTERNAL_OR_ANCHOR.test(href)) return whole
    const target = routeToPath(href.split(/[#?]/)[0]!)
    if (!target || !known.has(target) || fromPath === undefined) return label
    return `[${label}](${posix.relative(posix.dirname(fromPath), target)})`
  })
}

/** 一篇文章的开头第一段正文，作为目录里的一句话：跳过标题、引用、列表、表格、代码，去掉链接与强调的标记，截短 */
export function firstParagraph(markdown: string, limit = 60): string {
  for (const block of markdown.split(/\n\s*\n/)) {
    const text = block.trim()
    if (!text || /^(?:#|>|\||[-*+]\s|\d+\.\s|```|~~~|<)/.test(text)) continue
    const flat = text
      .replace(/\s*\n\s*/g, '')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/[*`]/g, '')
    // 取第一句（到第一个句号），太长再截短
    const sentence = /^[^。]*。/.exec(flat)?.[0] ?? flat
    return sentence.length > limit ? `${sentence.slice(0, limit)}…` : sentence
  }
  return ''
}

function cell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\n/g, ' ')
}

interface TokensModule {
  allCategorizedTokens: TokenEntry[]
  categoryRouteFor: (token: TokenEntry) => string | undefined
  formatTokenValue: (token: TokenEntry, theme?: 'light' | 'dark') => string
  hasDarkValue: (token: TokenEntry) => boolean
}

interface EntryLike {
  type?: string
}
interface SurfaceLike {
  template?: EntryLike
  slots?: Record<string, EntryLike[]>
}
interface PageLike extends SurfaceLike {
  title?: string
  states?: Record<string, { label?: string }>
  overlays?: Record<string, SurfaceLike>
}

function readText(repoRoot: string, relative: string, onRead?: (file: string) => void): string {
  const file = join(repoRoot, relative)
  onRead?.(file)
  return readFileSync(file, 'utf8')
}

function articleItems(kind: 'start' | 'guides', articles: { slug: string; title: string; file: string }[], repoRoot: string, onRead?: (file: string) => void): LlmsItem[] {
  return articles.map((a) => {
    const body = readText(repoRoot, a.file, onRead).trim()
    return { path: `llms/${kind}/${a.slug}.md`, title: a.title, summary: firstParagraph(body), body, rewrite: true }
  })
}

async function componentSections(repoRoot: string, onRead?: (file: string) => void): Promise<LlmsSection[]> {
  const { all, templateKeyByName } = await loadFullContracts()
  const usage = await collectBlockUsage(repoRoot, onRead)
  const groups: LlmsSection[] = [
    { title: '基础组件', items: [] },
    { title: '业务组件', items: [] },
    { title: '楼层', items: [] },
    { title: '骨架', items: [] },
  ]
  const sorted = [...all].sort((a, b) => a.meta.label.localeCompare(b.meta.label, 'zh-Hans-CN'))
  for (const { meta, contract } of sorted) {
    const isTemplate = templateKeyByName.has(meta.name)
    const rulesFile = join(repoRoot, meta.source, 'rules.md')
    onRead?.(rulesFile)
    const rulesMd = existsSync(rulesFile) ? readFileSync(rulesFile, 'utf8') : undefined
    const body = buildComponentMarkdown(
      markdownInputFrom(meta, { contract: withJsonSchema(contract), rulesMd, usage: meta.layer === 'block' ? usage[meta.name] : undefined }, { isTemplate }),
    ).trim()
    const group = groups[meta.layer === 'ui' ? 0 : meta.layer === 'biz' ? 1 : isTemplate ? 3 : 2]!
    group.items.push({ path: `llms/components/${meta.name}.md`, title: `${meta.label} ${meta.name}`, summary: meta.summary, body, rewrite: false })
  }
  return groups.filter((g) => g.items.length > 0)
}

async function tokenSection(repoRoot: string, onRead?: (file: string) => void): Promise<LlmsSection> {
  // 设计变量清单来自文档站自己的 data/tokens.ts（它又读 packages/tokens/dist/tokens.json），与搜索索引同一个做法
  const tokensModuleFile = join(repoRoot, 'apps/docs/src/data/tokens.ts')
  onRead?.(tokensModuleFile)
  onRead?.(join(repoRoot, 'packages/tokens/dist/tokens.json'))
  const tokens = (await tsImport(pathToFileURL(tokensModuleFile).href, import.meta.url)) as TokensModule
  const items: LlmsItem[] = []
  for (const { category, label } of TOKEN_CATEGORIES) {
    const entries = tokens.allCategorizedTokens.filter((t) => tokens.categoryRouteFor(t) === category)
    if (entries.length === 0) continue
    const lines = [
      `# ${label}（设计变量）`,
      '',
      `共 ${entries.length} 个。「暂定」表示取值还要等设计负责人最终确认；夜间取值为「—」表示和浅色相同。`,
      '',
      '| 变量路径 | 中文名 | 取值 | 夜间取值 | CSS 变量 | 状态 |',
      '|---|---|---|---|---|---|',
    ]
    for (const t of entries) {
      const dark = tokens.hasDarkValue(t) ? tokens.formatTokenValue(t, 'dark') : '—'
      lines.push(`| ${cell(t.path)} | ${cell(t.label)} | ${cell(tokens.formatTokenValue(t, 'light'))} | ${cell(dark)} | ${cell(`var(${t.cssVar})`)} | ${t.provisional ? '暂定' : ''} |`)
    }
    items.push({ path: `llms/tokens/${category}.md`, title: label, summary: `${label}类设计变量，共 ${entries.length} 个`, body: lines.join('\n'), rewrite: false })
  }
  return { title: '设计变量', items }
}

function pageSection(repoRoot: string, componentPaths: ReadonlySet<string>, onRead?: (file: string) => void): LlmsSection {
  const items = collectPageNav(repoRoot, onRead).map((nav) => {
    const raw = readText(repoRoot, `content/pages/${nav.id}/page.json`, onRead).trim()
    const config = JSON.parse(raw) as PageLike
    const surfaces: SurfaceLike[] = [config, ...Object.values(config.overlays ?? {})]
    const blocks = [...new Set(surfaces.flatMap((s) => Object.values(s.slots ?? {}).flat().map((e) => e.type)).filter((t): t is string => typeof t === 'string'))]
    const states = Object.entries(config.states ?? {}).map(([key, state]) => `${key}（${state.label ?? key}）`)
    const blockText = blocks.map((name) => (componentPaths.has(`llms/components/${name}.md`) ? `[${name}](/components/${name})` : name)).join('、') || '无'
    const body = [
      `# ${nav.title}（${nav.id}）`,
      '',
      `页面配置：\`content/pages/${nav.id}/page.json\`。在文档站「页面」栏目预览（地址 \`/pages/${nav.id}\`），可以切换状态和深浅色。`,
      '',
      `- 骨架：${nav.templateType}`,
      `- 状态：${states.join('、') || '无'}`,
      `- 用到的楼层：${blockText}`,
      '',
      '## 页面配置',
      '',
      '```json',
      raw,
      '```',
    ].join('\n')
    return { path: `llms/pages/${nav.id}.md`, title: `${nav.title} ${nav.id}`, summary: `${nav.stateCount} 个状态，骨架 ${nav.templateType}`, body, rewrite: true }
  })
  return { title: '页面', items }
}

/** 生成全部文件：键是相对站点根的路径，值是文件内容。`onRead` 报告读过的每个文件（开发服务器据此知道哪些改动要重新生成） */
export async function buildLlms(repoRoot: string, onRead?: (file: string) => void): Promise<Map<string, string>> {
  const sections: LlmsSection[] = [
    { title: '快速入门', items: articleItems('start', collectStart(repoRoot, undefined, onRead), repoRoot, onRead) },
    { title: '指南', items: articleItems('guides', collectGuides(repoRoot, undefined, onRead), repoRoot, onRead) },
    ...(await componentSections(repoRoot, onRead)),
    await tokenSection(repoRoot, onRead),
  ]
  const componentPaths = new Set(sections.flatMap((s) => s.items.map((i) => i.path)).filter((p) => p.startsWith('llms/components/')))
  sections.push(pageSection(repoRoot, componentPaths, onRead))

  const items = sections.flatMap((s) => s.items)
  const known = new Set([...items.map((i) => i.path), 'llms.txt', 'llms-full.txt'])
  const files = new Map<string, string>()
  for (const item of items) files.set(item.path, `${item.rewrite ? rewriteLinks(item.body, known, item.path) : item.body}\n`)

  const index = [`# ${SITE_TITLE}`, '', `> ${INTRO}`, '']
  for (const section of sections) {
    index.push(`## ${section.title}`, '')
    for (const item of section.items) index.push(`- [${item.title}](${item.path})${item.summary ? `：${item.summary}` : ''}`)
    index.push('')
  }
  index.push('## 全文', '', '- [全文](llms-full.txt)：以上全部内容拼成的一份，适合能一次读很长内容的 AI', '')
  files.set('llms.txt', index.join('\n'))

  const full = [`# ${SITE_TITLE}（全文）`, '', `> ${INTRO}`]
  for (const item of items) full.push('', '---', '', item.rewrite ? rewriteLinks(item.body, known) : item.body)
  files.set('llms-full.txt', `${full.join('\n')}\n`)
  return files
}
