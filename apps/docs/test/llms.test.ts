// llms.txt（设计说明 2026-11-10 §5）：文档站给 AI 读的 Markdown 副本。
// 生成逻辑（scripts/llms-source.ts）、提供方式（scripts/llms-plugin.ts：开发服务器的中间件与生产构建的静态资源）、
// 链接不能死、只收文档站上本来就展示的内容，都在这里守着。组件内容与「复制为 Markdown」逐字一致由 test/browser/llms.test.tsx 比对（要在浏览器里跑组件页的加载函数）。
import { posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { llmsPathOf, llmsPlugin } from '../scripts/llms-plugin.js'
import { buildLlms, firstParagraph, rewriteLinks } from '../scripts/llms-source.js'
import { loadNodeContracts } from '../scripts/contracts-node.js'
import { collectGuides } from '../scripts/guides-source.js'
import { collectPageNav } from '../scripts/nav-index-plugin.js'
import { collectStart } from '../scripts/start-source.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

describe('rewriteLinks：链接不能死', () => {
  const known = new Set(['llms/start/cli.md', 'llms/guides/tokens.md', 'llms/components/Button.md', 'llms.txt'])

  it('站内路由链接：目录里有的换成相对当前文件的 .md 路径（同目录、跨目录）', () => {
    expect(rewriteLinks('见[命令行](/start/cli)。', known, 'llms/start/introduction.md')).toBe('见[命令行](cli.md)。')
    expect(rewriteLinks('见[设计变量](/guides/tokens)。', known, 'llms/start/introduction.md')).toBe('见[设计变量](../guides/tokens.md)。')
    expect(rewriteLinks('[按钮](/components/Button#用法)', known, 'llms/pages/home.md')).toBe('[按钮](../components/Button.md)')
  })

  it('目录里没有的站内链接、仓库里的相对链接：去掉链接只留文字；图片只留替代文字', () => {
    expect(rewriteLinks('[覆盖率](/coverage) 与 [没有](/start/none)', known, 'llms/start/a.md')).toBe('覆盖率 与 没有')
    expect(rewriteLinks('[约定](../../CONVENTIONS.md)、[总览](./cli.md)', known, 'llms/start/a.md')).toBe('约定、总览')
    expect(rewriteLinks('![示意图](a.png) 和 ![](b.png)', known, 'llms/start/a.md')).toBe('示意图 和 ')
  })

  it('全文里（不给当前文件）：站内链接一律只留文字', () => {
    expect(rewriteLinks('见[命令行](/start/cli)。', known)).toBe('见命令行。')
  })

  it('外链和 # 锚点原样保留', () => {
    const text = '[Figma](https://www.figma.com/design/x) [邮件](mailto:a@b.c) [本页](#用法)'
    expect(rewriteLinks(text, known, 'llms/start/a.md')).toBe(text)
  })

  it('围栏代码块和行内代码里的方括号不动', () => {
    const text = ['```md', '[链接](/start/cli)', '```', '', '行内 `[链接](/start/cli)` 不动，外面的[链接](/start/cli)要换'].join('\n')
    expect(rewriteLinks(text, known, 'llms/start/a.md')).toBe(['```md', '[链接](/start/cli)', '```', '', '行内 `[链接](/start/cli)` 不动，外面的[链接](cli.md)要换'].join('\n'))
  })
})

describe('firstParagraph：目录里的一句话', () => {
  it('跳过标题、引用、列表、表格、代码，取第一段的第一句，去掉链接与强调标记', () => {
    const md = ['# 标题', '', '> 引用', '', '- 列表', '', '| 表 |', '', '正文**第一句**见[这里](/x)。第二句不要。', ''].join('\n')
    expect(firstParagraph(md)).toBe('正文第一句见这里。')
  })

  it('第一句太长时截短并加省略号；没有正文就是空', () => {
    expect(firstParagraph(`# 标题\n\n${'字'.repeat(100)}`, 10)).toBe(`${'字'.repeat(10)}…`)
    expect(firstParagraph('# 只有标题\n')).toBe('')
  })
})

describe('llmsPathOf：只认 llms 的地址', () => {
  it.each([
    ['/llms.txt', 'llms.txt'],
    ['/llms-full.txt', 'llms-full.txt'],
    ['/llms/components/Button.md', 'llms/components/Button.md'],
    ['/llms/start/quick-start.md?x=1', 'llms/start/quick-start.md'],
    ['/llms/guides/%E5%BF%AB.md', 'llms/guides/快.md'],
    ['/start/introduction', undefined],
    ['/llms/components/Button', undefined],
    ['/llms/a/b/c.md', undefined],
    ['/llms/../package.json', undefined],
    ['/llms/%E0%A4%A.md', undefined],
    [undefined, undefined],
  ])('%s → %s', (url, expected) => {
    expect(llmsPathOf(url)).toBe(expected)
  })
})

describe('buildLlms', () => {
  let files: Map<string, string>
  beforeAll(async () => {
    files = await buildLlms(REPO_ROOT)
  }, 60_000)

  it('每个组件、楼层、骨架、每篇快速入门与指南、每个设计变量类别、每个页面各有一个文件', async () => {
    const { all } = await loadNodeContracts()
    for (const c of all) expect(files.has(`llms/components/${c.name}.md`), c.name).toBe(true)
    for (const a of collectStart(REPO_ROOT)) expect(files.has(`llms/start/${a.slug}.md`), a.slug).toBe(true)
    for (const g of collectGuides(REPO_ROOT)) expect(files.has(`llms/guides/${g.slug}.md`), g.slug).toBe(true)
    for (const p of collectPageNav(REPO_ROOT)) expect(files.has(`llms/pages/${p.id}.md`), p.id).toBe(true)
    for (const category of ['color', 'typography', 'spacing', 'size', 'radius', 'shadow']) expect(files.has(`llms/tokens/${category}.md`), category).toBe(true)
    expect(files.has('llms/tokens/coverage.md'), '覆盖率看板不是设计变量，不收').toBe(false)
    const count = (prefix: string) => [...files.keys()].filter((k) => k.startsWith(prefix)).length
    expect(count('llms/components/')).toBe(all.length)
  })

  it('llms.txt：开头是简介，每个文件恰好列一次，每条链接都指向存在的文件', () => {
    const index = files.get('llms.txt')!
    expect(index).toMatch(/^# 叮咚设计系统\n\n> /)
    const targets = [...index.matchAll(/^- \[[^\]]+\]\(([^)]+)\)/gm)].map((m) => m[1]!)
    expect(targets.length).toBeGreaterThan(100)
    for (const target of targets) expect(files.has(target), `llms.txt 里的链接 ${target} 没有对应的文件`).toBe(true)
    expect(new Set(targets).size, '同一个文件不重复列').toBe(targets.length)
    const listed = new Set(targets)
    for (const key of files.keys()) if (key !== 'llms.txt') expect(listed.has(key), `${key} 没有列在 llms.txt 里`).toBe(true)
  })

  it('llms.txt 的分组顺序：快速入门、指南、基础组件、业务组件、楼层、骨架、设计变量、页面、全文', () => {
    const sections = [...files.get('llms.txt')!.matchAll(/^## (.+)$/gm)].map((m) => m[1])
    expect(sections).toEqual(['快速入门', '指南', '基础组件', '业务组件', '楼层', '骨架', '设计变量', '页面', '全文'])
  })

  // 快速入门、指南、页面的内容里写的站内链接，都换成了存在的相对文件；换不了的只留文字，没有死链。
  // 组件的内容要与「复制为 Markdown」逐字一致，里面照抄使用规则里的链接，不在这里查
  it('快速入门、指南、页面、设计变量里的相对链接都指向存在的文件', () => {
    let checked = 0
    for (const [key, text] of files) {
      if (!/^llms\/(?:start|guides|pages|tokens)\//.test(key)) continue
      for (const match of text.matchAll(/(?<!`)\]\(([^)\s]+)\)/g)) {
        const href = match[1]!
        if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(href)) continue
        checked++
        expect(files.has(posix.join(posix.dirname(key), href)), `${key} 里的链接 ${href} 是死链`).toBe(true)
      }
    }
    expect(checked, '前提：确实有相对链接要查').toBeGreaterThan(5)
  })

  it('全文：目录里的全部内容都在，站内链接一律只留文字，没有 /start/ 这类路由链接', () => {
    const full = files.get('llms-full.txt')!
    expect(full).toMatch(/^# 叮咚设计系统（全文）\n/)
    expect(full).toContain('# 简介')
    expect(full).toContain('# 按钮（Button）')
    expect(full).not.toMatch(/\]\(\/(?:start|guides|components|tokens|pages)\//)
    expect(full).not.toMatch(/\]\(llms\//)
  })

  it('快速入门文章：原文进来，站内链接换成相对的 .md 路径', () => {
    const intro = files.get('llms/start/introduction.md')!
    expect(intro).toContain('# 简介')
    expect(intro).toContain('[快速开始](quick-start.md)')
    expect(intro).toContain('[快速上手](../guides/getting-started.md)')
    expect(intro).not.toContain('](/start/')
  })

  it('页面：有骨架、状态、用到的楼层（链接到组件文件）和页面配置原文', () => {
    const page = files.get('llms/pages/product-detail.md')!
    expect(page).toContain('# 商品详情（product-detail）')
    expect(page).toContain('- 骨架：secondary')
    expect(page).toMatch(/- 用到的楼层：.*\[ProductSummary\]\(\.\.\/components\/ProductSummary\.md\)/)
    expect(page).toContain('```json')
    expect(page).toContain('"id": "product-detail"')
  })

  it('设计变量：表格有路径、中文名、取值、夜间取值、CSS 变量、状态', () => {
    const colors = files.get('llms/tokens/color.md')!
    expect(colors).toContain('# 颜色（设计变量）')
    expect(colors).toContain('| 变量路径 | 中文名 | 取值 | 夜间取值 | CSS 变量 | 状态 |')
    expect(colors).toMatch(/\| color\.text\.primary \| .* \| var\(--color-text-primary\) \|/)
  })

  it('只收文档站上本来就展示的内容：不含覆盖率看板、治理文件、环境变量的取值', () => {
    for (const key of files.keys()) expect(key, key).not.toMatch(/coverage|governance/i)
    const all = [...files.values()].join('\n')
    expect(all).not.toMatch(/FIGMA_TOKEN=\S/)
    expect(all).not.toMatch(/DEEPSEEK_API_KEY=\S/)
  })

  it('每个文件都是以换行结尾的非空 Markdown', () => {
    for (const [key, text] of files) {
      expect(text.length, key).toBeGreaterThan(0)
      expect(text.endsWith('\n'), key).toBe(true)
    }
  })
})

describe('llmsPlugin', () => {
  type Middleware = (req: { url?: string }, res: FakeResponse, next: (error?: unknown) => void) => void
  interface FakeResponse {
    headers: Record<string, string>
    body?: string
    setHeader: (name: string, value: string) => void
    end: (body: string) => void
  }

  function fakeResponse(): FakeResponse {
    const res: FakeResponse = {
      headers: {},
      setHeader: (name, value) => {
        res.headers[name] = value
      },
      end: (body) => {
        res.body = body
      },
    }
    return res
  }

  function startServer() {
    const plugin = llmsPlugin()
    let middleware: Middleware | undefined
    const listeners: Record<string, (file: string) => void> = {}
    const watcher = {
      on(event: string, listener: (file: string) => void) {
        listeners[event] = listener
        return watcher
      },
    }
    const server = { watcher, middlewares: { use: (fn: Middleware) => (middleware = fn) } }
    ;(plugin.configureServer as unknown as (server: unknown) => void).call({}, server)
    return { plugin, middleware: middleware!, listeners }
  }

  /** 发一个请求，等它要么被中间件回答、要么放行 */
  function request(middleware: Middleware, url: string): Promise<{ res: FakeResponse; passed: boolean }> {
    return new Promise((resolve, reject) => {
      const res = fakeResponse()
      res.end = (body) => {
        res.body = body
        resolve({ res, passed: false })
      }
      middleware({ url }, res, (error) => (error ? reject(error) : resolve({ res, passed: true })))
    })
  }

  it('开发服务器：/llms.txt 和单项 .md 用 UTF-8 纯文本回答；别的地址放行；没有的文件放行', async () => {
    const { middleware } = startServer()
    const index = await request(middleware, '/llms.txt')
    expect(index.passed).toBe(false)
    expect(index.res.headers['Content-Type']).toBe('text/plain; charset=utf-8')
    expect(index.res.body).toMatch(/^# 叮咚设计系统/)
    const article = await request(middleware, '/llms/start/quick-start.md')
    expect(article.res.body).toContain('# 快速开始')
    expect((await request(middleware, '/start/quick-start')).passed).toBe(true)
    expect((await request(middleware, '/llms/start/not-exist.md')).passed).toBe(true)
  }, 60_000)

  it('仓库里的文件有改动就丢掉缓存，下一次请求重新生成；node_modules 里的改动不算', async () => {
    const { middleware, listeners } = startServer()
    const first = await request(middleware, '/llms.txt')
    const again = await request(middleware, '/llms.txt')
    expect(again.res.body).toBe(first.res.body)
    // 缓存的是同一次生成：用 spy 数 buildLlms 的读取不方便，改为看改动后确实重新走了一遍生成（耗时不再是缓存命中的几乎为零）
    listeners.change!('/x/node_modules/pkg/index.js')
    const t0 = performance.now()
    await request(middleware, '/llms.txt')
    const cached = performance.now() - t0
    listeners.change!('/x/docs/quick-start/cli.md')
    const t1 = performance.now()
    await request(middleware, '/llms.txt')
    const regenerated = performance.now() - t1
    expect(regenerated, '改了文章之后重新生成').toBeGreaterThan(cached)
  }, 60_000)

  it('生产构建：generateBundle 把全部文件作为静态资源输出，路径与开发服务器相同', async () => {
    const plugin = llmsPlugin()
    const emitted: { type: string; fileName: string; source: string }[] = []
    const emitFile = vi.fn((file: { type: string; fileName: string; source: string }) => {
      emitted.push(file)
    })
    await (plugin.generateBundle as unknown as (this: unknown) => Promise<void>).call({ emitFile })
    const names = emitted.map((f) => f.fileName)
    expect(names).toEqual(expect.arrayContaining(['llms.txt', 'llms-full.txt', 'llms/components/Button.md', 'llms/start/introduction.md']))
    expect(emitted.every((f) => f.type === 'asset' && typeof f.source === 'string' && f.source.length > 0)).toBe(true)
  }, 60_000)
})
