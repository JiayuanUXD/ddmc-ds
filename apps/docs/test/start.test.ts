// 快速入门栏目（设计说明 2026-11-10）：docs/quick-start 下的 .md 都进栏目，分组与顺序由 START_GROUPS 决定，标题取第一个一级标题。
// 做法与指南相同（test/guides.test.ts 里有同样的用例）：文件与登记对得上、构建期读了哪些文件要如实报告、虚拟模块只带 slug 与标题、
// 每篇都能被 MDX 插件编译。再加三条栏目自己的守卫：文章里写的每条 pnpm 命令都真实存在、站内链接都指向真实路由、文章都是纯 Markdown。
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { isAbsolute, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { afterEach, describe, expect, it } from 'vitest'
import { docsDataPlugins } from '../scripts/docs-plugins.js'
import { collectGuides } from '../scripts/guides-source.js'
import { collectStart } from '../scripts/start-source.js'
import { START_VIRTUAL_ID, startPlugin } from '../scripts/start-plugin.js'
import { GUIDE_ORDER } from '../src/data/guides-order.js'
import { FIGMA_UI_KITS_URL, START_GROUPS, START_ORDER } from '../src/data/start-order.js'
import { isAppRoute } from '../src/layout/routes.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const START_DIR = join(REPO_ROOT, 'docs/quick-start')
const temps: string[] = []
afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function fixtureRepo(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'ddmc-start-'))
  temps.push(root)
  mkdirSync(join(root, 'docs/quick-start'), { recursive: true })
  for (const [name, text] of Object.entries(files)) writeFileSync(join(root, 'docs/quick-start', name), text)
  return root
}

describe('目录登记 START_GROUPS', () => {
  it('两组：概览、面向智能体的 UI；组里的文章与外链按设计说明的顺序', () => {
    expect(START_GROUPS.map((g) => g.title)).toEqual(['概览', '面向智能体的 UI'])
    expect(START_GROUPS[0]!.items).toEqual([
      { slug: 'introduction' },
      { slug: 'quick-start' },
      { slug: 'design-principles' },
      { slug: 'cli' },
      { slug: 'npm' },
      { label: 'Figma', external: FIGMA_UI_KITS_URL },
    ])
    expect(START_GROUPS[1]!.items).toEqual([
      { slug: 'agent-skills' },
      { slug: 'agents-md' },
      { slug: 'claude-md' },
      { slug: 'design-md' },
      { slug: 'llms-txt' },
    ])
  })

  it('外链只有一条：设计稿 UI Kits 文件，地址是设计负责人给的原样地址', () => {
    const externals = START_GROUPS.flatMap((g) => g.items.filter((item) => 'external' in item))
    expect(externals).toHaveLength(1)
    expect(FIGMA_UI_KITS_URL).toBe('https://www.figma.com/design/AJikPirZmrpaP59L6Gqhnn/DDMC-APP-UI-Kits?node-id=25699-12512&t=9feXNTTNAsvNq2a1-1')
  })

  it('START_ORDER 是全部文章的 slug（外链不算），没有重复', () => {
    expect(START_ORDER).toEqual(['introduction', 'quick-start', 'design-principles', 'cli', 'npm', 'agent-skills', 'agents-md', 'claude-md', 'design-md', 'llms-txt'])
    expect(new Set(START_ORDER).size).toBe(START_ORDER.length)
  })
})

describe('collectStart', () => {
  it('仓库里的文章与 START_ORDER 一一对应，标题取自文件', () => {
    const articles = collectStart(REPO_ROOT)
    expect(articles.map((a) => a.slug)).toEqual(START_ORDER)
    expect(articles.map((a) => a.title)).toEqual(['简介', '快速开始', '设计原则', '命令行', 'npm 包', 'Agent Skills', 'AGENTS.md', 'CLAUDE.md', 'DESIGN.md', 'LLM 文档'])
    expect(articles.find((a) => a.slug === 'design-principles')!.headings.length, '设计原则每条是一个小节').toBeGreaterThanOrEqual(8)
  })

  it('文件与登记对不上时报错，点名目录和顺序表：多出来的、缺少的都点名', () => {
    const root = fixtureRepo({ 'a.md': '# 甲\n', 'extra.md': '# 多余\n' })
    expect(() => collectStart(root, ['a', 'missing'])).toThrow(/docs\/quick-start.*START_GROUPS/)
    expect(() => collectStart(root, ['a', 'missing'])).toThrow(/extra/)
    expect(() => collectStart(root, ['a', 'missing'])).toThrow(/missing/)
  })

  it('没有一级标题时报错，点名文件', () => {
    const root = fixtureRepo({ 'a.md': '正文\n' })
    expect(() => collectStart(root, ['a'])).toThrow(/docs\/quick-start\/a\.md.*一级标题/)
  })

  it('每篇文章恰好报告一次读过的文件，都是绝对路径', () => {
    const read: string[] = []
    const articles = collectStart(REPO_ROOT, START_ORDER, (file) => read.push(file))
    expect(read.slice().sort()).toEqual(articles.map((a) => join(REPO_ROOT, a.file)).sort())
    for (const file of read) expect(isAbsolute(file), file).toBe(true)
  })

  // 快速入门的文章原文要原样进 llms.txt（设计说明 §5），所以只收纯 Markdown，不用 JSX
  it('docs/quick-start 下只有 .md 文件', () => {
    const names = readdirSync(START_DIR)
    expect(names.length).toBeGreaterThan(0)
    expect(names.filter((name) => !name.endsWith('.md'))).toEqual([])
  })
})

type ResolveHook = (this: unknown, id: string) => string | undefined
type LoadHook = (this: unknown, id: string) => Promise<string | undefined>

describe('virtual:ddmc-start（外壳常驻，只带 slug 与标题）', () => {
  it('导出 start：与 START_ORDER 同序，每项恰好是 { slug, title }，不含小节标题、文件路径或正文', async () => {
    const plugin = startPlugin()
    const resolved = (plugin.resolveId as unknown as ResolveHook).call({}, START_VIRTUAL_ID)
    expect(resolved).toBeTruthy()
    const code = await (plugin.load as unknown as LoadHook).call({}, resolved!)
    expect(code).toEqual(expect.stringMatching(/^export const start = /))
    const start = JSON.parse(code!.replace(/^export const start = /, '').trim()) as unknown
    expect(start).toEqual(collectStart(REPO_ROOT).map(({ slug, title }) => ({ slug, title })))
    expect(code, '文件路径不进外壳常驻的模块').not.toContain('docs/quick-start')
    expect(code, '小节标题（只给搜索索引用）不能进外壳常驻的模块').not.toContain('让 AI 帮你装')
  })

  it('只解析自己的说明符', () => {
    expect((startPlugin().resolveId as unknown as ResolveHook).call({}, 'virtual:ddmc-guides')).toBeUndefined()
  })
})

type TransformHook = (this: unknown, code: string, id: string) => Promise<{ code: string } | undefined>

function flattenPlugins(option: unknown): unknown[] {
  return Array.isArray(option) ? option.flatMap(flattenPlugins) : [option]
}

describe('文章内容', () => {
  const articles = collectStart(REPO_ROOT)
  const texts = articles.map((a) => ({ ...a, text: readFileSync(join(REPO_ROOT, a.file), 'utf8') }))

  it('每篇都能被 MDX 插件编译成 JS 模块（.md 按普通 Markdown）', async () => {
    const plugin = flattenPlugins(docsDataPlugins()).find((p): p is Plugin => typeof p === 'object' && p !== null && 'name' in p && (p as Plugin).name === '@mdx-js/rollup')
    expect(plugin, '前提：docsDataPlugins() 里有 MDX 插件').toBeDefined()
    const transform = (plugin as unknown as { transform: TransformHook }).transform
    for (const article of texts) {
      const result = await transform.call({}, article.text, join(REPO_ROOT, article.file))
      expect(result?.code, `${article.file} 应该被编译成 JS 模块`).toEqual(expect.stringContaining('export default'))
      expect(result!.code, `${article.file} 的标题应该在编译结果里`).toContain(article.title)
    }
  })

  // 文章里提到的每条命令都要真实存在：命令改名、删掉后，文章不会悄悄变成错的。
  // 只查「pnpm 脚本名」：后面跟的是小写字母、冒号、连字符组成的词（check:pages、docs:dev）；install、exec 是 pnpm 自带的命令；--filter 这类带横线开头的选项跳过
  it('文章里写的每条 pnpm 命令，都能在根 package.json 的 scripts 里找到（或是 pnpm 自带命令）', () => {
    const rootPackage = JSON.parse(readFileSync(join(REPO_ROOT, 'package.json'), 'utf8')) as { scripts: Record<string, string> }
    const builtins = new Set(['install', 'add', 'exec'])
    const found = new Set<string>()
    for (const article of texts) {
      for (const match of article.text.matchAll(/\bpnpm\s+([a-z][a-z0-9:-]*)\b/g)) {
        const name = match[1]!
        found.add(name)
        expect(builtins.has(name) || name in rootPackage.scripts, `${article.file} 里的「pnpm ${name}」不是根 package.json 的脚本`).toBe(true)
      }
    }
    expect([...found], '前提：文章里确实写了这些命令').toEqual(expect.arrayContaining(['docs:dev', 'check:pages', 'export', 'manifest', 'gates', 'page:generate']))
  })

  it('站内链接都指向真实的路由；指向快速入门、指南的，文章也都存在', () => {
    for (const article of texts) {
      for (const match of article.text.matchAll(/\]\((\/[^)\s#]*)(?:#[^)]*)?\)/g)) {
        const target = match[1]!
        expect(isAppRoute(target), `${article.file} 里的链接 ${target} 不是文档站的路由`).toBe(true)
        const start = /^\/start\/([^/]+)$/.exec(target)?.[1]
        if (start) expect(START_ORDER, `${article.file} 里的链接 ${target}`).toContain(start)
        const guide = /^\/guides\/([^/]+)$/.exec(target)?.[1]
        if (guide) expect([...GUIDE_ORDER], `${article.file} 里的链接 ${target}`).toContain(guide)
      }
    }
  })

  it('指南的目录没有被快速入门改动：仍是 GUIDE_ORDER', () => {
    expect(collectGuides(REPO_ROOT).map((g) => g.slug)).toEqual([...GUIDE_ORDER])
  })
})
