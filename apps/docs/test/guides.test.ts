// 指南（方案 §7.2）：docs/guides 下的 .md/.mdx 都进栏目，顺序由 GUIDE_ORDER 决定，标题取第一个一级标题。
// 前三个 describe 是简报的用例；后面几个是补的：构建期读了哪些文件要如实报告（裁决 P13，开发服务器靠它刷新）、
// 虚拟模块 virtual:ddmc-guides 只带 slug 与标题（它是外壳常驻的一部分，不能把小节标题或正文带进首屏）、
// 每个指南文件都能被 MDX 插件编译（.md 按普通 Markdown、.mdx 按 MDX，方案 §13 的风险项）。
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { isAbsolute, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import type { Plugin, Rollup } from 'vite'
import { afterEach, describe, expect, it } from 'vitest'
import { docsDataPlugins, guidesMdxPlugins } from '../scripts/docs-plugins.js'
import { GUIDES_VIRTUAL_ID, guidesPlugin } from '../scripts/guides-plugin.js'
import { collectGuides } from '../scripts/guides-source.js'
import { GUIDE_ORDER } from '../src/data/guides-order.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const APP_ROOT = fileURLToPath(new URL('..', import.meta.url))
const temps: string[] = []
afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function fixtureRepo(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'ddmc-guides-'))
  temps.push(root)
  mkdirSync(join(root, 'docs/guides'), { recursive: true })
  for (const [name, text] of Object.entries(files)) writeFileSync(join(root, 'docs/guides', name), text)
  return root
}

describe('collectGuides', () => {
  it('仓库里的指南与 GUIDE_ORDER 一一对应，标题与小节标题取自文件', () => {
    const guides = collectGuides(REPO_ROOT)
    expect(guides.map((g) => g.slug)).toEqual([...GUIDE_ORDER])
    expect(guides.find((g) => g.slug === 'getting-started')!.title).toBe('快速上手')
    expect(guides.find((g) => g.slug === 'page-config')!.headings).toContain('四种引用')
    expect(guides.find((g) => g.slug === 'figma-writeback')!.title.length).toBeGreaterThan(0)
  })

  it('文件与顺序表对不上时报错：多出来的、缺少的都点名', () => {
    const root = fixtureRepo({ 'a.mdx': '# 甲\n', 'extra.md': '# 多余\n' })
    expect(() => collectGuides(root, ['a', 'missing'])).toThrow(/extra/)
    expect(() => collectGuides(root, ['a', 'missing'])).toThrow(/missing/)
  })

  it('没有一级标题时报错', () => {
    const root = fixtureRepo({ 'a.mdx': '正文\n' })
    expect(() => collectGuides(root, ['a'])).toThrow('一级标题')
  })

  it('同一篇指南既有 .md 又有 .mdx 时报错并点名：不能悄悄挑一个，另一个成了没人看的死文件', () => {
    const root = fixtureRepo({ 'a.md': '# 甲\n', 'a.mdx': '# 乙\n' })
    expect(() => collectGuides(root, ['a'])).toThrow(/同名.*a/)
  })

  // 指南里贴命令、配置时，围栏代码块里常有 # 开头的行（shell 注释）。它们是代码，不是标题：
  // 不能被当成指南标题，也不能混进搜索用的小节标题
  it('围栏代码块（``` 与 ~~~）里 # 开头的行不算标题，围栏之外的照常算', () => {
    const root = fixtureRepo({
      'a.mdx': ['```bash', '# 先装依赖', '## 再运行', '```', '', '# 真正的标题', '', '## 小节甲', '', '~~~', '### 不算', '~~~', '', '### 小节乙', ''].join('\n'),
    })
    const [guide] = collectGuides(root, ['a'])
    expect(guide!.title).toBe('真正的标题')
    expect(guide!.headings).toEqual(['小节甲', '小节乙'])
  })

  it('围栏要同一种字符配对、不比开头的短才算结束；没有结束的围栏一直到文件末尾', () => {
    const root = fixtureRepo({
      'a.mdx': ['# 标题', '', '````md', '```', '## 里面的', '```', '````', '', '## 外面的', '', '```', '## 没结束的', ''].join('\n'),
    })
    expect(collectGuides(root, ['a'])[0]!.headings).toEqual(['外面的'])
  })

  // CommonMark：反引号围栏的说明文字里不能有反引号，所以整行 ```code``` 是行内代码，不是围栏的开头
  it('一行写完的 ```行内代码``` 不是围栏：后面的标题照常算', () => {
    const root = fixtureRepo({
      'a.mdx': ['# 标题', '', '```行内代码```', '', '## 后面的小节', ''].join('\n'),
    })
    expect(collectGuides(root, ['a'])[0]!.headings).toEqual(['后面的小节'])
  })
})

// 裁决 P13：构建期读了哪些磁盘文件，就通过 onRead 如实报告，开发服务器据此登记依赖、改指南后左侧目录与搜索即时刷新
describe('collectGuides：报告读过的文件（onRead）', () => {
  it('每个指南文件恰好报告一次，都是绝对路径，与返回的 file 字段对得上；不传 onRead 照常工作', () => {
    const read: string[] = []
    const guides = collectGuides(REPO_ROOT, GUIDE_ORDER, (file) => read.push(file))
    expect(read.slice().sort()).toEqual(guides.map((g) => join(REPO_ROOT, g.file)).sort())
    for (const file of read) expect(isAbsolute(file), file).toBe(true)
    expect(collectGuides(REPO_ROOT).map((g) => g.title)).toEqual(guides.map((g) => g.title))
  })
})

type ResolveHook = (this: unknown, id: string) => string | undefined
type LoadHook = (this: unknown, id: string) => Promise<string | undefined>

describe('virtual:ddmc-guides（外壳常驻，只带 slug 与标题）', () => {
  it('导出 guides：与 GUIDE_ORDER 同序，每项恰好是 { slug, title }，不含小节标题、文件路径或正文', async () => {
    const plugin = guidesPlugin()
    const resolved = (plugin.resolveId as unknown as ResolveHook).call({}, GUIDES_VIRTUAL_ID)
    expect(resolved).toBeTruthy()
    const code = await (plugin.load as unknown as LoadHook).call({}, resolved!)
    expect(code).toEqual(expect.stringMatching(/^export const guides = /))
    const guides = JSON.parse(code!.replace(/^export const guides = /, '').trim()) as unknown
    expect(guides).toEqual(collectGuides(REPO_ROOT).map(({ slug, title }) => ({ slug, title })))
    expect(code, '小节标题（只给搜索索引用）不能进外壳常驻的模块').not.toContain('四种引用')
    expect(code, '文件路径不进外壳常驻的模块').not.toContain('docs/guides')
  })

  it('只解析自己的说明符', () => {
    const plugin = guidesPlugin()
    expect((plugin.resolveId as unknown as ResolveHook).call({}, 'virtual:ddmc-nav-index')).toBeUndefined()
  })
})

// 方案 §13：.md 指南里的尖括号、花括号在 MDX 下会编译失败，所以 .md 按普通 Markdown 编译（插件默认 format: 'detect'）。
// 这里直接调用 docsDataPlugins() 里的 MDX 插件（Vite 的 vite.config.ts 与每个 Vitest project 用的是同一份清单）。
type TransformHook = (this: unknown, code: string, id: string) => Promise<{ code: string } | undefined>

function flattenPlugins(option: unknown): unknown[] {
  return Array.isArray(option) ? option.flatMap(flattenPlugins) : [option]
}

function mdxPlugin(): { transform: TransformHook; enforce?: string } {
  const plugin = flattenPlugins(docsDataPlugins()).find(
    (p): p is Plugin => typeof p === 'object' && p !== null && 'name' in p && (p as Plugin).name === '@mdx-js/rollup',
  )
  expect(plugin, '前提：docsDataPlugins() 里有 MDX 插件').toBeDefined()
  return plugin as unknown as { transform: TransformHook; enforce?: string }
}

describe('MDX 编译', () => {
  it('MDX 插件排在前面（enforce: pre），先于 React 插件把指南编译成 JS', () => {
    expect(mdxPlugin().enforce).toBe('pre')
  })

  it('docs/guides 下的每个文件都能编译：.mdx 按 MDX，.md 按普通 Markdown（现有的 figma-writeback.md 原地不动）', async () => {
    const plugin = mdxPlugin()
    for (const guide of collectGuides(REPO_ROOT)) {
      const file = join(REPO_ROOT, guide.file)
      const result = await plugin.transform.call({}, readFileSync(file, 'utf8'), file)
      expect(result?.code, `${guide.file} 应该被编译成 JS 模块`).toEqual(expect.stringContaining('export default'))
      expect(result!.code, `${guide.file} 的标题应该在编译结果里`).toContain(guide.title)
    }
  })

  // MDX 默认不带 GFM：没有 remark-gfm，管道表格（| a | b |）不会变成 <table>，而是一段段带竖线的文字
  // （实测：figma-writeback.md 的表格、新指南里的表格都是这样）。指南里表格很多，排版也给 table 写了样式（prose.css）
  it('管道表格（GFM）编译成 table 元素，任务列表、删除线也认（.md 与 .mdx 都是）', async () => {
    const plugin = mdxPlugin()
    const withTable: string[] = []
    for (const guide of collectGuides(REPO_ROOT)) {
      const file = join(REPO_ROOT, guide.file)
      const source = readFileSync(file, 'utf8')
      if (!/^\s*\|(?:\s*:?-{3,}:?\s*\|)+\s*$/m.test(source)) continue
      withTable.push(guide.slug)
      const result = await plugin.transform.call({}, source, file)
      expect(result?.code, `${guide.file} 里有表格，编译结果里要有 table 元素`).toContain('_components.table')
    }
    expect(withTable, '前提：这几篇指南里有表格').toEqual(expect.arrayContaining(['tokens', 'page-config', 'figma-writeback']))

    const table = '| 甲 | 乙 |\n|---|---|\n| 1 | 2 |\n\n- [ ] 待办\n\n~~旧~~\n'
    for (const name of ['sample.md', 'sample.mdx']) {
      const result = await plugin.transform.call({}, table, join(REPO_ROOT, 'docs/guides', name))
      expect(result?.code, name).toContain('_components.table')
      expect(result?.code, `${name} 的任务列表`).toContain('checkbox')
      expect(result?.code, `${name} 的删除线`).toContain('_components.del')
    }
  })

  // 最终评审复查（裁决 P35）：表格外面套一层横向滚动容器（scripts/docs-plugins.ts 里的 rehype 插件），表格比正文列还宽时在容器里滚动，不撑宽整页；
  // 使用规则里的表格由 rules-markdown.ts 的 table 渲染器套同一个类名（样式在 prose.css）
  it('表格外面套着横向滚动容器（docs-prose-table），.md 与 .mdx 都是', async () => {
    const plugin = mdxPlugin()
    const table = '| 甲 | 乙 |\n|---|---|\n| 1 | 2 |\n'
    for (const name of ['sample.md', 'sample.mdx']) {
      const result = await plugin.transform.call({}, table, join(REPO_ROOT, 'docs/guides', name))
      const code = result!.code
      expect(code, `${name} 的表格外面要有容器`).toContain('"docs-prose-table"')
      expect(code.indexOf('"docs-prose-table"'), `${name}：容器在表格外面`).toBeLessThan(code.indexOf('_components.table'))
    }
  })

  it('.md 里的尖括号与花括号原样保留（不当 JSX 或表达式解析）', async () => {
    const file = join(REPO_ROOT, 'docs/guides/sample.md')
    const result = await mdxPlugin().transform.call({}, '# 标题\n\n用法：pnpm tokens:compare-figma <文件1> [文件2 …]，取值写成 {color.text.primary}。\n', file)
    expect(result?.code).toContain('<文件1>')
    expect(result?.code).toContain('{color.text.primary}')
  })

  // 遗留 L38（跟进计划 F6）：remark-gfm 默认把单个波浪线也当删除线，「3~5 天，7~15 天」会删掉「5 天，7」。中文里「~」常用来写范围，
  // 所以只认双波浪线（singleTilde: false）
  it('单个波浪线不是删除线：「3~5 天」原样保留，双波浪线仍是删除线（.md 与 .mdx 都是）', async () => {
    const plugin = mdxPlugin()
    for (const name of ['sample.md', 'sample.mdx']) {
      const file = join(REPO_ROOT, 'docs/guides', name)
      const range = await plugin.transform.call({}, '配送 3~5 天，退款 7~15 天。\n', file)
      expect(range?.code, `${name}：单个波浪线不出删除线`).not.toContain('_components.del')
      expect(range?.code, `${name}：范围原样保留`).toContain('配送 3~5 天，退款 7~15 天。')
      const strike = await plugin.transform.call({}, '~~旧~~\n', file)
      expect(strike?.code, `${name}：双波浪线仍是删除线`).toContain('_components.del')
    }
  })

  // 遗留 L38（跟进计划 F6）：.md 指南按普通 Markdown 编译，原始 HTML（如 <kbd>）被丢掉、只剩里面的文字（scripts/docs-plugins.ts 的注释与
  // apps/docs/README.md「写指南」一节写明了这一点：要用 HTML 就写 .mdx 里的 JSX）。这里钉住这个行为，说明与实际不一致时会失败；
  // 并检查现有的 .md 指南里没有会被丢掉的 HTML 标签。
  it('.md 里的原始 HTML 标签被丢掉（只留文字），现有 .md 指南里没有这样的标签', async () => {
    const file = join(REPO_ROOT, 'docs/guides/sample.md')
    const result = await mdxPlugin().transform.call({}, '按 <kbd>K</kbd> 打开搜索。\n', file)
    expect(result?.code).not.toContain('kbd')
    expect(result?.code).toContain('打开搜索')
    for (const guide of collectGuides(REPO_ROOT).filter((g) => g.file.endsWith('.md'))) {
      const source = readFileSync(join(REPO_ROOT, guide.file), 'utf8')
      expect(source.match(/<\/?[A-Za-z][A-Za-z0-9-]*(?=[\s>/])/g) ?? [], `${guide.file} 里的 HTML 标签会被丢掉，改写成 Markdown 或改成 .mdx`).toEqual([])
    }
  })

  it('只处理 docs/guides 下的文件：别处的 .md（如各组件的 rules.md，按 ?raw 读原文）与 .mdx 不动', async () => {
    const plugin = mdxPlugin()
    expect(await plugin.transform.call({}, '# 使用规则\n', join(REPO_ROOT, 'packages/ui/src/button/rules.md'))).toBeUndefined()
    expect(await plugin.transform.call({}, '# 说明\n', join(REPO_ROOT, 'docs/conventions/naming.md'))).toBeUndefined()
    expect(await plugin.transform.call({}, '# 使用规则\n', `${join(REPO_ROOT, 'packages/ui/src/button/rules.md')}?raw`)).toBeUndefined()
  })
})

// 指南在仓库根的 docs/guides，往上没有 node_modules（react 装在 apps/docs 里）：MDX 编译结果 `import 'react/jsx-runtime'` 在生产构建里
// 曾经解析不到（Rolldown：failed to resolve import "react/jsx-runtime"）；开发服务器与测试按名字命中预打包的依赖，一直没暴露。
// 这里单独做一次真实的生产构建（只含 MDX 相关的插件，很快）：构建要成功，每篇指南是自己的按需加载 chunk，入口里没有指南正文。
describe('指南的生产构建', () => {
  it('构建通过；每篇指南各自成一个 chunk（按需加载），入口 chunk 里没有任何一篇的正文', async () => {
    const guides = collectGuides(REPO_ROOT)
    const entryId = 'virtual:guides-build-entry'
    const loaders = guides.map((guide) => `${JSON.stringify(guide.slug)}: () => import(${JSON.stringify(join(REPO_ROOT, guide.file))})`)
    const result = await build({
      root: APP_ROOT,
      configFile: false,
      logLevel: 'silent',
      plugins: [
        ...guidesMdxPlugins(),
        {
          name: 'guides-build-entry',
          resolveId: (id) => (id === entryId ? `\0${entryId}` : undefined),
          // 挂到 globalThis 上：光 export 没人用的话，整个对象连同里面的动态 import 会被 tree-shaking 摇掉
          load: (id) => (id === `\0${entryId}` ? `globalThis.guideLoaders = { ${loaders.join(', ')} }\n` : undefined),
        },
      ],
      build: { write: false, rollupOptions: { input: entryId } },
    })
    const chunks = (result as Rollup.RollupOutput).output.filter((item): item is Rollup.OutputChunk => item.type === 'chunk')
    const entry = chunks.find((chunk) => chunk.isEntry)!
    for (const guide of guides) {
      const chunk = chunks.find((item) => item.facadeModuleId === join(REPO_ROOT, guide.file))
      expect(chunk, `${guide.slug} 应该是自己的 chunk`).toBeDefined()
      expect(chunk!.code, `${guide.slug} 的 chunk 里有它的标题`).toContain(guide.title)
      expect(entry.code, `入口里不能有 ${guide.slug} 的正文`).not.toContain(guide.title)
    }
  })
})

// F2 评审 M6：指南里对外壳控件的描述要与代码一致。深浅色切换原来是三个文字按钮（「浅色 / 深色 / 跟随系统」），F2 起是太阳、月亮、显示器三个图标，
// 没有可见文字，也没有悬停提示（title 已去掉，名称只由 aria-label 给）；「快速上手」里那一节还写着「右上角可以选浅色、深色或跟随系统」，读起来像有三个文字选项。
describe('指南里对深浅色切换的描述与控件一致（F2 评审 M6）', () => {
  const gettingStarted = readFileSync(join(REPO_ROOT, 'docs/guides/getting-started.mdx'), 'utf8')
  const section = /^## 深浅色\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(gettingStarted)?.[1] ?? ''

  it('「快速上手」的「深浅色」一节找得到（防止用例空转）', () => {
    expect(section.trim().length).toBeGreaterThan(20)
  })

  it('写明右上角是太阳、月亮、显示器三个图标，依次是浅色、深色、跟随系统；不说有文字选项，也不承诺悬停提示', () => {
    for (const word of ['太阳', '月亮', '显示器', '浅色', '深色', '跟随系统']) expect(section, `这一节要提到「${word}」`).toContain(word)
    expect(section, '不再写「可以选浅色、深色或跟随系统」（读起来像文字选项）').not.toContain('可以选浅色')
    expect(section, '没有悬停提示，不能写悬停可见名称').not.toMatch(/悬停|提示/)
  })

  // 组件暗黑模式 D6：这一节原来写「只影响文档站本身。组件预览始终是浅色，因为组件目前只有浅色」，本条原来断言的就是这句话。
  // D5 起组件与页面预览跟着外壳的深浅色（apps/docs/src/preview/preview-theme.ts），这句话不再成立，改成断言新的事实，并指向暗黑模式指南
  it('写明组件与页面预览跟着外壳的深浅色（D5 起），不再说预览始终是浅色；指向暗黑模式指南', () => {
    expect(section, '「组件预览始终是浅色」已过时').not.toContain('始终是浅色')
    expect(section, '「组件目前只有浅色」已过时').not.toContain('只有浅色')
    expect(section).toMatch(/组件.*预览.*跟着/)
    expect(section, '跟随系统时预览自己跟随系统').toContain('跟随系统')
    expect(section, '链接到暗黑模式指南').toContain('](/guides/dark-mode)')
  })
})

// 组件暗黑模式 D6（docs/superpowers/plans/2026-10-09-dark-mode.md D6「新增指南 docs/guides/dark-mode.md（文档站「指南」可见）」）：
// 暗黑模式指南进栏目，写到计划与主会话补充说明要求的几件事（怎么开启、跟随系统、嵌套优先级、蒙层与背景图压暗、页面与导出的切换、写新组件的规则、
// 截图基准、待确认清单在哪里看）；指南里点名的代码写法要真的存在，免得代码改了指南还在说旧写法。
describe('暗黑模式指南（组件暗黑模式 D6）', () => {
  const read = (rel: string): string => readFileSync(join(REPO_ROOT, rel), 'utf8')

  it('登记在 GUIDE_ORDER 里，文件是 docs/guides/dark-mode.md，标题是「暗黑模式」', () => {
    expect(GUIDE_ORDER).toContain('dark-mode')
    const guide = collectGuides(REPO_ROOT).find((g) => g.slug === 'dark-mode')
    expect(guide?.file).toBe('docs/guides/dark-mode.md')
    expect(guide?.title).toBe('暗黑模式')
  })

  it('小节覆盖计划要求的几件事', () => {
    const headings = collectGuides(REPO_ROOT).find((g) => g.slug === 'dark-mode')?.headings ?? []
    for (const heading of ['怎么开启', '嵌套与优先级', '整屏蒙层与背景图压暗', '在哪里切换', '写新组件的规则', '截图基准与缩略图', '待设计负责人确认的事项']) {
      expect(headings, `缺小节「${heading}」`).toContain(heading)
    }
  })

  it('点名的写法与命令都写到了，而且在代码里真的存在', () => {
    const text = read('docs/guides/dark-mode.md')
    for (const word of ['data-theme="dark"', 'data-theme="light"', 'prefers-color-scheme', 'NightDim', 'ImageDim', 'withImageDim', 'TintedImg', 'theme', 'pnpm docs:thumbnails', 'pnpm governance list --phase 6']) {
      expect(text, `指南里要写到 ${word}`).toContain(word)
    }
    // 指南说的 API 与代码一致
    expect(read('packages/ui/src/device/index.ts')).toMatch(/export \{[^}]*\bImageDim\b[^}]*\bNightDim\b[^}]*\bwithImageDim\b[^}]*\} from '\.\/dims\.js'/)
    expect(read('packages/ui/src/layered-image.tsx')).toMatch(/export function TintedImg\(/)
    expect(read('packages/page/src/PageView.tsx')).toMatch(/theme\?: 'light' \| 'dark'/)
    expect(read('package.json')).toContain('"docs:thumbnails"')
    // tokens.css 的覆盖块确实是指南描述的三种选择器（显式深色、跟随系统、显式浅色）
    const css = read('packages/tokens/dist/tokens.css')
    expect(css).toContain('[data-theme="dark"]')
    expect(css).toMatch(/@media \(prefers-color-scheme: dark\) \{\s*:root:not\(\[data-theme="light"\]\)/)
    expect(css).toContain('[data-theme="light"]')
  })
})
