// 组件详情页（方案 §5.2）：各节顺序、代码折叠、示例按需挂载、复制为 Markdown、楼层用法、Figma 链接、
// 深色外壳里预览仍是浅色、不存在的组件。
// 第一个 describe 是简报的用例；后面几个是补的：没有截到代码的示例只画预览（裁决 P24）、在真实浏览器里逐页看出来的
// 版面问题（表格、复制状态、标题样式）、简报用例没有逐条钉住的承诺（代码块复制与折叠、预览挂载后保持、Icon 图库位置、
// 楼层的通用模板）。
import type { Demo } from '@ddmc-ds/ui/contracts'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { allContracts, findContract } from '../../src/data/contracts.js'
import type { NavIndexEntry } from '../../src/data/contracts.js'
import { CodeBlock } from '../../src/pages/components/CodeBlock.js'
import { ExampleCard } from '../../src/pages/components/ExampleCard.js'
import { PROPS_TEXT_STRING_LIMIT } from '../../src/pages/components/props-format.js'
import { renderRulesMarkdown } from '../../src/pages/components/rules-markdown.js'
import { UsageSection } from '../../src/pages/components/UsageSection.js'
import { THEME_STORAGE_KEY } from '../../src/theme/theme.js'
import { LAZY_WAIT } from './lazy-wait.js'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  window.localStorage.removeItem(THEME_STORAGE_KEY)
  delete document.documentElement.dataset.theme
})

const articleText = () => document.querySelector('[data-docs-article]')!.textContent ?? ''

/** 不看预览的用例用它：IntersectionObserver 永远不报「进入视口」，示例预览的 iframe 就不会挂载。每个 iframe 都要向开发服务器
 * 请求整个预览入口，整个套件并行跑的时候，多出来的这些请求会把服务器拖慢，连累别的文件里等 iframe 加载的用例超时
 * （实测：没有它，preview-rendering 里等 ProductGallery 预览的用例在全量套件里稳定超过 10 秒）。 */
function withoutPreviewFrames() {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return []
      }
    },
  )
}

describe('组件详情页', () => {
  it('Button：二级标题依次为 用法、示例、使用规则、API 参考、设计变量；用法给出引入代码', async () => {
    const screen = await renderAt('/components/Button')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    const h2 = [...document.querySelectorAll('[data-docs-article] h2')].map((h) => h.textContent)
    expect(h2).toEqual(['用法', '示例', '使用规则', 'API 参考', '设计变量'])
    expect(articleText()).toContain("import { Button } from '@ddmc-ds/ui'")
  })

  it('长示例代码默认折叠，点「展开代码」后展开；短代码不显示折叠按钮', async () => {
    const screen = await renderAt('/components/ReviewArea')
    const toggle = screen.getByRole('button', { name: '展开代码' }).first()
    await expect.element(toggle).toHaveAttribute('aria-expanded', 'false')
    await toggle.click()
    await expect.element(screen.getByRole('button', { name: '收起代码' }).first()).toHaveAttribute('aria-expanded', 'true')
  })

  it('示例预览进入视口才挂载 iframe', async () => {
    const screen = await renderAt('/components/Button')
    await expect.element(screen.getByRole('heading', { level: 2, name: '示例' })).toBeInTheDocument()
    const headings = [...document.querySelectorAll<HTMLElement>('[data-docs-article] h3[id^="example-"]')]
    expect(headings.length).toBeGreaterThan(3)
    expect(document.querySelectorAll('iframe[title^="示例预览："]').length).toBeLessThan(headings.length)
    const last = headings.at(-1)!
    last.scrollIntoView()
    await expect.poll(() => last.parentElement!.querySelector('iframe'), LAZY_WAIT).not.toBeNull()
  })

  it('「复制为 Markdown」把名称、参数、回调写进剪贴板', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    const screen = await renderAt('/components/Button')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    await screen.getByRole('button', { name: /复制为 Markdown/ }).click()
    expect(writeText).toHaveBeenCalledOnce()
    const text = writeText.mock.calls[0]![0]
    expect(text).toContain('# 按钮（Button）')
    expect(text).toContain('| fullWidth |')
    expect(text).toContain('onPress')
  })

  it('楼层页：用法给出真实页面配置片段并注明出处，下方仍有组件预览', async () => {
    const screen = await renderAt('/components/ReviewArea')
    await expect.element(screen.getByText(/^出处：/)).toBeInTheDocument()
    expect(articleText()).toContain('"type": "ReviewArea"')
    expect(articleText()).toMatch(/content\/pages\/[a-z-]+\/page\.json/)
    await expect.element(screen.getByTitle('组件预览')).toBeInTheDocument()
  })

  it('有 Figma 节点的组件显示 Figma 链接', async () => {
    const withFigma = allContracts.find((c) => c.figma)!
    const screen = await renderAt(`/components/${withFigma.name}`)
    await expect.element(screen.getByRole('link', { name: 'Figma' })).toHaveAttribute('href', expect.stringContaining('figma.com/design/'))
  })

  it('深色外壳里，预览区仍是浅色舞台，预览文档不带 data-theme', async () => {
    const screen = await renderAt('/components/Button')
    await screen.getByRole('radio', { name: '深色' }).click()
    const frame = screen.getByTitle('组件预览')
    await expect.element(frame).toBeInTheDocument()
    const iframe = frame.element() as HTMLIFrameElement
    await expect.poll(() => iframe.contentDocument?.querySelector('[data-ddmc-component="Button"]') ?? null, LAZY_WAIT).not.toBeNull()
    expect(iframe.contentDocument!.documentElement.dataset.theme).toBeUndefined()
    expect(getComputedStyle(iframe.closest('.docs-example-preview')!).backgroundColor).toBe('rgb(255, 255, 255)')
  })

  it('不存在的组件：显示未找到，外壳照常', async () => {
    const screen = await renderAt('/components/NotExist')
    await expect.element(screen.getByText('未找到组件「NotExist」。')).toBeInTheDocument()
    await expect.element(screen.getByRole('navigation', { name: '栏目' })).toBeInTheDocument()
  })
})

// 裁决 P24（覆盖简报）：示例没有截到代码（详情里 demoSources[示例名] 缺失或为空）时，卡片只画预览，不画空的代码面板，
// 也不给「展开代码」「复制代码」——否则用户会点到复制出一个空字符串、或展开一块空白。
describe('示例卡片：没有截到代码时只显示预览（裁决 P24）', () => {
  const demo: Demo = { name: 'default', label: '默认', render: () => null }
  beforeEach(withoutPreviewFrames)

  for (const [title, code] of [
    ['代码为空字符串', ''],
    ['代码只有空白', '  \n\t '],
  ] as const) {
    it(`${title}：没有代码面板、展开与复制按钮，预览区补上下边框与下圆角`, async () => {
      const screen = await render(<ExampleCard contractName="Button" demo={demo} code={code} isTemplate={false} />)
      const preview = screen.container.querySelector<HTMLElement>('.docs-example-preview')
      expect(preview, '预览区照常存在').not.toBeNull()
      expect(screen.container.querySelector('.docs-code-block'), '不画代码面板').toBeNull()
      expect(screen.container.querySelector('pre'), '不画空的 <pre>').toBeNull()
      expect(screen.container.querySelector('button'), '没有任何按钮（展开、复制都不该有）').toBeNull()
      // 预览区平时只有上半圆角、没有下边框（下面接着代码面板）；没有代码面板时它自己要收成完整的一块
      const style = getComputedStyle(preview!)
      expect(style.borderBottomWidth, '预览区补上下边框').not.toBe('0px')
      expect(style.borderBottomLeftRadius, '预览区补上下圆角').not.toBe('0px')
    })
  }

  it('有代码时（对照）：预览区下面接着代码面板，带复制按钮', async () => {
    const screen = await render(<ExampleCard contractName="Button" demo={demo} code={'<Button>确定</Button>'} isTemplate={false} />)
    await expect.element(screen.getByRole('button', { name: '复制代码' })).toBeInTheDocument()
    expect(screen.container.querySelector('.docs-code-block pre')?.textContent).toBe('<Button>确定</Button>')
    expect(getComputedStyle(screen.container.querySelector('.docs-example-preview')!).borderBottomWidth, '接着代码面板时预览区没有下边框').toBe('0px')
  })
})

// 桌面宽度下的版面：浏览器模式的默认视口只有 414 宽（没有左侧目录，表格也比真实的窄得多），这一组用例自己设成桌面宽度，
// 结束后还原。下面这些都是在真实浏览器里逐页看出来的问题（表头折成一字一行、变体表被示例数据撑爆、复制状态带到别的组件），
// 逐条钉住。
describe('桌面宽度下的版面', () => {
  let original: { width: number; height: number }
  beforeEach(async () => {
    withoutPreviewFrames()
    original = { width: window.innerWidth, height: window.innerHeight }
    await page.viewport(1280, 960)
  })
  afterEach(async () => {
    await page.viewport(original.width, original.height)
  })

  it('表头不折行：Button 参数表的表头单元格都只占一行（「默认值」一列很窄，折行会变成一字一行）', async () => {
    const screen = await renderAt('/components/Button')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    const heads = [...document.querySelectorAll<HTMLElement>('#api-props + .docs-table-wrap th')]
    expect(heads.map((th) => th.textContent)).toEqual(['参数', '类型', '默认值', '说明'])
    for (const th of heads) {
      const style = getComputedStyle(th)
      const oneLine = parseFloat(style.lineHeight) + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom)
      expect(th.getBoundingClientRect().height, `表头「${th.textContent}」折成了多行`).toBeLessThanOrEqual(oneLine + 1)
    }
  })

  it('参数名不从中间断开：Button 参数表里的 aria-label 只占一行', async () => {
    const screen = await renderAt('/components/Button')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    const code = [...document.querySelectorAll<HTMLElement>('#api-props + .docs-table-wrap tbody td:first-child code')].find((c) => c.textContent === 'aria-label')
    expect(code, '前提：参数表里有 aria-label').toBeDefined()
    const lineHeight = parseFloat(getComputedStyle(code!).lineHeight)
    expect(code!.getBoundingClientRect().height, 'aria-label 折成了两行').toBeLessThan(lineHeight * 2)
  })

  it('变体表里示例数据的长字符串被缩短，API 参考里没有撑出横向滚动条的表格（楼层 ReviewArea 的示例数据带整段图片地址）', async () => {
    const screen = await renderAt('/components/ReviewArea')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    const cells = [...document.querySelectorAll<HTMLElement>('#api-variants + .docs-table-wrap tbody td:last-child code')]
    expect(cells.length, '前提：变体表里有参数列').toBeGreaterThan(0)
    const longestString = (value: unknown): number =>
      typeof value === 'string' ? [...value].length : value && typeof value === 'object' ? Math.max(0, ...Object.values(value).map(longestString)) : 0
    for (const cell of cells) {
      expect(longestString(JSON.parse(cell.textContent ?? 'null')), '变体参数里的字符串应缩短到上限以内（含末尾的「…」）').toBeLessThanOrEqual(PROPS_TEXT_STRING_LIMIT + 1)
    }
    const wraps = [...document.querySelectorAll<HTMLElement>('[data-docs-article] .docs-table-wrap')]
    expect(wraps.length).toBeGreaterThan(0)
    for (const wrap of wraps) expect(wrap.scrollWidth, '表格比正文还宽，撑出了横向滚动条').toBeLessThanOrEqual(wrap.clientWidth + 1)
  })

  it('短代码不显示折叠按钮：Button 页的引入代码与示例代码都没超出折叠高度，页面上没有「展开代码」', async () => {
    const screen = await renderAt('/components/Button')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    expect(document.querySelectorAll('.docs-code-block').length, '前提：页面上有代码块').toBeGreaterThan(3)
    expect(document.querySelectorAll('.docs-code-toggle')).toHaveLength(0)
  })

  // ComponentPage 不会因为 :name 变化而重新挂载：头部两个复制按钮的状态要跟着组件走，不能把「已复制」带到下一个组件
  it('复制状态不带到别的组件：在 Button 页点过「复制为 Markdown」与「源码」，从左侧目录进到图标页，两个按钮回到初始文字', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    const screen = await renderAt('/components/Button')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    await screen.getByRole('button', { name: '复制为 Markdown' }).click()
    await screen.getByRole('button', { name: '源码' }).click()
    await expect.element(screen.getByRole('button', { name: '已复制', exact: true })).toBeInTheDocument()
    await expect.element(screen.getByRole('button', { name: '已复制源码路径' })).toBeInTheDocument()

    const target = findContract('Icon')!
    await screen
      .getByRole('navigation', { name: '组件目录' })
      .getByRole('link', { name: new RegExp(`^${target.label}(?:\\s*草稿)?$`) })
      .click()
    await expect.element(screen.getByRole('heading', { level: 1, name: target.label, exact: true })).toBeInTheDocument()
    await expect.element(screen.getByRole('button', { name: '复制为 Markdown' })).toBeInTheDocument()
    await expect.element(screen.getByRole('button', { name: '源码' })).toBeInTheDocument()
  })
})

// 方案 §5.2 里简报的测试没有逐条钉住、但页面承诺了的行为：
describe('示例预览与全部图标', () => {
  it('预览进入视口一次后保持挂载：滚走以后 iframe 不会被卸载', async () => {
    const screen = await renderAt('/components/Button')
    await expect.element(screen.getByRole('heading', { level: 2, name: '示例' })).toBeInTheDocument()
    const last = [...document.querySelectorAll<HTMLElement>('[data-docs-article] h3[id^="example-"]')].at(-1)!
    last.scrollIntoView()
    await expect.poll(() => last.parentElement!.querySelector('iframe'), LAZY_WAIT).not.toBeNull()
    window.scrollTo(0, 0)
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    expect(last.parentElement!.querySelector('iframe'), '滚出视口后仍然挂载').not.toBeNull()
  })

  it('Icon 页：「全部图标」图库仍在，位置在「示例」之后、「使用规则」之前', async () => {
    withoutPreviewFrames() // Icon 的预览 iframe 每个都要再加载一遍全量图标集，这里只看图库与标题顺序
    const screen = await renderAt('/components/Icon')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    expect([...document.querySelectorAll('[data-docs-article] h2')].map((h) => h.textContent)).toEqual(['用法', '示例', '全部图标', '使用规则', 'API 参考', '设计变量'])
    // 图库要等全量图标集注册完才出现搜索框
    await expect.element(screen.getByPlaceholder('搜索图标名称')).toBeInTheDocument()
  })
})

describe('代码块', () => {
  const longCode = Array.from({ length: 30 }, (_, i) => `const line${i + 1} = ${i + 1}`).join('\n')

  it('点右上角「复制代码」把代码写进剪贴板，按钮改为「已复制」', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    const screen = await render(<CodeBlock code="<Button />" language="tsx" />)
    await screen.getByRole('button', { name: '复制代码' }).click()
    expect(writeText).toHaveBeenCalledOnce()
    expect(writeText.mock.calls[0]![0]).toBe('<Button />')
    await expect.element(screen.getByRole('button', { name: '已复制' })).toBeInTheDocument()
  })

  it('剪贴板写入失败时提示「复制失败」，不抛出未处理的异常', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))
    const screen = await render(<CodeBlock code="x" language="tsx" />)
    await screen.getByRole('button', { name: '复制代码' }).click()
    await expect.element(screen.getByRole('button', { name: '复制失败' })).toBeInTheDocument()
  })

  it('超出折叠高度：默认折叠到 docs.code-collapsed-height，点「展开代码」完整显示，再点「收起代码」折回去', async () => {
    const screen = await render(<CodeBlock code={longCode} language="tsx" />)
    const pre = screen.container.querySelector('pre')!
    const collapsedHeight = parseFloat(getComputedStyle(pre).maxHeight)
    expect(collapsedHeight, '折叠高度来自 --docs-code-collapsed-height').toBeGreaterThan(0)
    expect(pre.scrollHeight, '前提：代码比折叠高度长').toBeGreaterThan(collapsedHeight)
    expect(pre.clientHeight).toBeLessThanOrEqual(collapsedHeight)

    await screen.getByRole('button', { name: '展开代码' }).click()
    await expect.element(screen.getByRole('button', { name: '收起代码' })).toHaveAttribute('aria-expanded', 'true')
    expect(pre.clientHeight, '展开后完整显示').toBe(pre.scrollHeight)

    await screen.getByRole('button', { name: '收起代码' }).click()
    await expect.element(screen.getByRole('button', { name: '展开代码' })).toHaveAttribute('aria-expanded', 'false')
    expect(pre.clientHeight).toBeLessThanOrEqual(collapsedHeight)
  })

  it('collapsible=false（引入代码、通用模板用）：再长也不折叠，没有展开按钮', async () => {
    const screen = await render(<CodeBlock code={longCode} language="json" collapsible={false} />)
    const pre = screen.container.querySelector('pre')!
    expect(pre.clientHeight, '完整显示').toBe(pre.scrollHeight)
    expect(screen.container.querySelector('.docs-code-toggle')).toBeNull()
  })
})

// 使用规则里的三级标题（###，如 Notification 的「importance」「leading」）降级后是 h5：不能退化成和正文一样的字重
describe('使用规则的排版', () => {
  it('降级后的三到六级标题都有标题样式，字重高于正文', async () => {
    const screen = await render(
      <div className="docs-prose" dangerouslySetInnerHTML={{ __html: renderRulesMarkdown('# 一\n## 二\n### 三\n#### 四\n\n正文') }} />,
    )
    const headings = [...screen.container.querySelectorAll('h3, h4, h5, h6')]
    expect(headings.map((h) => h.tagName)).toEqual(['H3', 'H4', 'H5', 'H6'])
    const bodyWeight = Number(getComputedStyle(screen.container.querySelector('p')!).fontWeight)
    for (const h of headings) expect(Number(getComputedStyle(h).fontWeight), `${h.tagName} 的字重`).toBeGreaterThan(bodyWeight)
  })
})

describe('用法：楼层没有页面在用时给通用模板', () => {
  it('显示 { id, type, props } 模板与「目前没有页面用到它」的提示，不折叠', async () => {
    const nav: NavIndexEntry = { name: 'NoSuchBlock', label: '虚构楼层', layer: 'block', status: 'draft', summary: '', source: 'packages/blocks/src/no-such-block' }
    const screen = await render(<UsageSection nav={nav} firstDemo={undefined} isTemplate={false} />)
    await expect.element(screen.getByText(/目前没有页面用到它/)).toBeInTheDocument()
    expect(screen.container.querySelector('pre')?.textContent).toBe(JSON.stringify({ id: '<楼层 id>', type: 'NoSuchBlock', props: {} }, null, 2))
    expect(screen.container.querySelector('.docs-code-toggle')).toBeNull()
    expect(screen.container.textContent).not.toContain('出处：')
  })
})
