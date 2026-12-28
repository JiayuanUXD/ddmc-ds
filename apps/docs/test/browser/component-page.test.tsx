// 组件详情页（方案 §5.2）：各节顺序、代码折叠、示例按需挂载、复制为 Markdown、楼层用法、Figma 链接、
// 深色外壳里预览跟着变深（组件暗黑模式 D5 起；原来是预览仍是浅色）、不存在的组件。
// 第一个 describe 是简报的用例；后面几个是补的：没有截到代码的示例只画预览（裁决 P24）、在真实浏览器里逐页看出来的
// 版面问题（表格、复制状态、标题样式）、简报用例没有逐条钉住的承诺（代码块复制与折叠、预览挂载后保持、Icon 图库位置、
// 楼层的通用模板），以及评审修复轮（裁决 P27、P28）：折叠代码的横向滚动与渐隐、窄屏预览、复制的统一实现与播报、
// 切换组件不撕裂、加载失败、规则标题进本页目录、楼层与骨架的复制内容。
import type { Demo } from '@ddmc-ds/ui/contracts'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router'
import type { NavigateFunction } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { loadBlockUsage, loadContractDetail, loadRulesMd } from '../../src/data/component-loaders.js'
import { allContracts, findContract } from '../../src/data/contracts.js'
import type { NavIndexEntry } from '../../src/data/contracts.js'
import { COPY_FEEDBACK_MS, useCopy } from '../../src/hooks/useCopy.js'
import { Shell } from '../../src/layout/Shell.js'
import { collectTocItems } from '../../src/layout/Toc.js'
import { CodeBlock } from '../../src/pages/components/CodeBlock.js'
import { ComponentPage } from '../../src/pages/components/ComponentPage.js'
import type { ComponentDetail, ComponentDetailLoader } from '../../src/pages/components/ComponentPage.js'
import { CopyMarkdownButton } from '../../src/pages/components/CopyMarkdownButton.js'
import { ExampleCard, ExamplePreview } from '../../src/pages/components/ExampleCard.js'
import { PROPS_TEXT_STRING_LIMIT } from '../../src/pages/components/props-format.js'
import { renderRulesMarkdown } from '../../src/pages/components/rules-markdown.js'
import { UsageSection } from '../../src/pages/components/UsageSection.js'
import { THEME_STORAGE_KEY } from '../../src/theme/theme.js'
import { holdCopyFeedback } from './copy-feedback.js'
import { LAZY_WAIT } from './lazy-wait.js'
import { lightPreviewFrames } from './preview-frames.js'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

function LocationProbe() {
  const location = useLocation()
  return <output data-testid="location">{location.pathname + location.hash}</output>
}

/** 拿到路由的 navigate：后退要「在页面之外」触发 */
let navigateHandle: NavigateFunction | undefined
function NavigateProbe() {
  navigateHandle = useNavigate()
  return null
}

/** 不加载示例的详情：只看契约（参数表、变体）、使用规则、楼层用法的用例用它。示例要加载组件的真实实现、截取示例代码——每个页面第一次
 * 打开都要向开发服务器请求一大批模块，整个套件并行跑的时候，这些请求会把服务器拖慢，连累别的文件里等预览 iframe 加载的用例超时
 * （实测：全部用例都走真实的示例加载时，preview-rendering 里第一条等 Button 预览的用例在全量套件里两次都超过 10 秒）。 */
const loadWithoutDemos: ComponentDetailLoader = async (nav) => {
  const [contract, rulesMd, usage] = await Promise.all([
    loadContractDetail(nav.source, nav.name),
    loadRulesMd(nav.source),
    nav.layer === 'block' ? loadBlockUsage(nav.name) : undefined,
  ])
  return { contract, demos: [], demoSources: {}, rulesMd, usage }
}

/** 外壳 + 组件页（不加载示例），带路由位置与后退的探针 */
function renderWithoutDemos(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/components/:name"
          element={
            <Shell>
              <ComponentPage load={loadWithoutDemos} />
            </Shell>
          }
        />
      </Routes>
      <LocationProbe />
      <NavigateProbe />
    </MemoryRouter>,
  )
}

/** 等两帧：让异步的界面更新（本页目录、IntersectionObserver）有机会发生 */
const twoFrames = () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  window.localStorage.removeItem(THEME_STORAGE_KEY)
  delete document.documentElement.dataset.theme
})

const articleText = () => document.querySelector('[data-docs-article]')!.textContent ?? ''

/** 计算样式里的底色是不是「深色」：完全透明不算；其余按亮度判断（rgb() 或 rgba()，别的写法直接报错，免得算出 NaN 还通过） */
function paintsDark(css: string): boolean {
  const match = css.match(/^rgba?\((.+)\)$/)
  if (!match) throw new Error(`认不出的颜色写法：${css}`)
  const [r, g, b, a = 1] = match[1]!.split(/[\s,/]+/).filter(Boolean).map(Number)
  if (a === 0) return false
  return (0.2126 * r! + 0.7152 * g! + 0.0722 * b!) / 255 < 0.5
}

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

  // 设计负责人 2026-09-30 看过深色外壳之后的决定（这条断言的改动经他授权）：组件只有浅色（方案 §4、总体方案 §7.2），深色外壳里预览区原来是一大块白色的
  // 舞台，现在舞台是深色（docs.color.preview-stage），组件只在里面的设备框里保留自己的浅色画布；预览文档本身仍是浅色的，不带 data-theme。
  // 组件暗黑模式 D5（计划 D5「当前深色舞台 + 浅色设备画布的处理改为设备画布跟随主题」，主会话补充说明 D5-notes.md 裁定 2）改写了这条：组件有了暗色，
  // 深色外壳里预览文档写 data-theme="dark"、是深色方案，设备框的画布（docs.color.preview-canvas）跟着主题。原来断言的是「预览文档不带 data-theme」
  // 「设备框是白色」「预览文档不是深色方案」；舞台、iframe 与预览文档自己不画底的断言照旧。跟随系统、切换、真实像素、body 的核对在 preview-theme.test.tsx
  // 设计负责人 2026-10-13 的要求（取代 D5 评审的裁定）：深色下设备框的画布不再是比舞台暗一档的 #0C0C0C（在舞台上显出一块黑色圆角底），改成与舞台同色，
  // 与浅色一样看不出设备框的边界；用例名原来是「……设备框画布跟着变深……」，设备框的断言原来是 rgb(12, 12, 12)
  it('深色外壳里，预览区是深色舞台，设备框画布与舞台同色（没有另一块黑色底），预览文档写 data-theme="dark"、是深色方案', async () => {
    const screen = await renderAt('/components/Button')
    await screen.getByRole('radio', { name: '深色' }).click()
    const frame = screen.getByTitle('组件预览')
    await expect.element(frame).toBeInTheDocument()
    const iframe = frame.element() as HTMLIFrameElement
    await expect.poll(() => iframe.contentDocument?.querySelector('[data-ddmc-component="Button"]') ?? null, LAZY_WAIT).not.toBeNull()
    expect(iframe.contentDocument!.documentElement.dataset.theme).toBe('dark')
    // 舞台是深色的（预览舞台色，深色下是 surface 一档），不再是一大块白色
    expect(getComputedStyle(iframe.closest('.docs-example-preview')!).backgroundColor, '深色舞台：组件的页面底 #0C0C0C（设计负责人 2026-10-14 决定组件画布用页面底色）').toBe('rgb(12, 12, 12)')
    // 设备框的画布与舞台同色（设计负责人 2026-10-13：去掉深色画布的黑色底，取代 D5 评审裁定的页面底 #0C0C0C）；iframe 自己不画底，里面的预览文档是深色方案、也不画底
    const stageColor = getComputedStyle(iframe.closest('.docs-example-preview')!).backgroundColor
    expect(getComputedStyle(iframe.closest('.docs-preview-device')!).backgroundColor, '设备框的画布与舞台同色').toBe(stageColor)
    expect(getComputedStyle(iframe.closest('.docs-preview-device')!).backgroundColor, '设备框的画布：与舞台同为组件的页面底 #0C0C0C').toBe('rgb(12, 12, 12)')
    expect(paintsDark(getComputedStyle(iframe).backgroundColor), 'iframe 本身没有画深色').toBe(false)
    const previewDocument = iframe.contentDocument!
    expect(getComputedStyle(previewDocument.documentElement).colorScheme, '预览文档是深色方案（与外壳一致）').toBe('dark')
    expect(paintsDark(getComputedStyle(previewDocument.documentElement).backgroundColor), '预览文档的根元素没有画深色底').toBe(false)
    expect(paintsDark(getComputedStyle(previewDocument.body).backgroundColor), '预览文档的 body 没有画深色底').toBe(false)
  })

  // 设计负责人 2026-10-09 的要求：设备框去掉描边（原来这里断言「带 1px 边框」）。浅色下画布与舞台同色，不再有边界
  // 设计负责人 2026-10-14 决定组件画布用页面底色：用例名原来是「……舞台与设备框的画布都是白色……」，原来断言 rgb(255, 255, 255)
  it('浅色外壳里，舞台与设备框的画布都是组件的页面底 #F5F5F5；设备框没有描边', async () => {
    const screen = await renderAt('/components/Button')
    await screen.getByRole('radio', { name: '浅色' }).click()
    const iframe = screen.getByTitle('组件预览')
    await expect.element(iframe).toBeInTheDocument()
    const stage = iframe.element().closest('.docs-example-preview') as HTMLElement
    const device = iframe.element().closest('.docs-preview-device') as HTMLElement
    expect(getComputedStyle(stage).backgroundColor).toBe('rgb(245, 245, 245)')
    expect(getComputedStyle(device).backgroundColor).toBe('rgb(245, 245, 245)')
    expect(getComputedStyle(device).borderTopWidth).toBe('0px')
  })

  it('不存在的组件：显示未找到，外壳照常', async () => {
    const screen = await renderAt('/components/NotExist')
    await expect.element(screen.getByText('未找到组件「NotExist」。')).toBeInTheDocument()
    await expect.element(screen.getByRole('navigation', { name: '栏目' })).toBeInTheDocument()
  })
})

// 设备框（设计负责人 2026-09-30 看过深色外壳之后的决定）：预览槽就是设备框——浅色画布、设备宽度、内容高度、--radius-12 圆角，深色的舞台上读起来是一块
// 浅色的手机屏幕。原来还有 1px 边框，设计负责人 2026-10-09 要求去掉。尺寸一律来自 layout.screen（参考机型现在是 390×844，设计负责人 2026-09-30 决定 D-7，
// 原为 375×812），文档站里不另写设备尺寸，所以预览要自己跟着变。
describe('预览区的设备框：尺寸来自 layout.screen', () => {
  const root = () => document.documentElement
  const cssVar = (name: string) => getComputedStyle(root()).getPropertyValue(name).trim()

  it('iframe 保持设备整宽；设备框没有描边、外宽就是设备宽度，带 --radius-12 圆角', async () => {
    const screen = await renderAt('/components/Button')
    const iframe = screen.getByTitle('组件预览')
    await expect.element(iframe).toBeInTheDocument()
    const frame = iframe.element() as HTMLIFrameElement
    const device = frame.closest('.docs-preview-device') as HTMLElement
    const deviceWidth = parseFloat(cssVar('--layout-screen-width'))
    expect(frame.getBoundingClientRect().width, 'iframe 的宽度就是设备宽度').toBe(deviceWidth)
    expect(frame.clientWidth, 'iframe 里的内容也是设备整宽（自带边框会把它压窄两个像素）').toBe(deviceWidth)
    const border = parseFloat(getComputedStyle(device).borderTopWidth)
    expect(border, '设备框没有描边（设计负责人 2026-10-09）').toBe(0)
    expect(device.getBoundingClientRect().width, '设备框外宽 = 设备宽度（没有边框）').toBe(deviceWidth)
    expect(getComputedStyle(device).borderTopLeftRadius, '圆角是 --radius-12').toBe(cssVar('--radius-12'))
    expect(getComputedStyle(device).overflow, '圆角要裁住里面的 iframe').toBe('hidden')
  })

  // 参考机型改成 390×844（D-7）之后，原来「换成 390×844」的覆盖值正好就是默认值，用例什么也证明不了（跟进计划 F2 交接）。F2 的交接改成 375×812（原来的参考机型）
  // 又留了个洞（F2 评审 M2）：有人把预览的高度写回旧机型的 `812px`，这条用例照样通过，要靠别的用例才抓得到。所以覆盖值取一个既不是现在的默认值、
  // 也不是原来的参考机型的尺寸——360×780（一款真实存在的较小手机）——并先断言这两点：哪天参考机型变成这个尺寸，这里会明说，而不是悄悄又空转。
  it('宽高跟着 layout.screen：换成既不是默认、也不是旧参考机型的 360×780，组件预览与骨架预览的设备框、iframe 都跟着变', async () => {
    const OVERRIDE = { width: 360, height: 780 }
    const PREVIOUS_REFERENCE = { width: 375, height: 812 }
    expect(parseFloat(cssVar('--layout-screen-width')), '前提：覆盖的宽度与默认的参考机型宽度不同，否则这条用例证明不了任何事').not.toBe(OVERRIDE.width)
    expect(parseFloat(cssVar('--layout-screen-height')), '前提：覆盖的高度与默认的参考机型高度不同').not.toBe(OVERRIDE.height)
    expect(OVERRIDE.width, '前提：覆盖的宽度也不是旧参考机型（375）的宽度，写回旧的字面量会被抓到').not.toBe(PREVIOUS_REFERENCE.width)
    expect(OVERRIDE.height, '前提：覆盖的高度也不是旧参考机型（812）的高度，写回旧的字面量会被抓到').not.toBe(PREVIOUS_REFERENCE.height)
    lightPreviewFrames()
    root().style.setProperty('--layout-screen-width', `${OVERRIDE.width}px`)
    root().style.setProperty('--layout-screen-height', `${OVERRIDE.height}px`)
    try {
      const screen = await render(
        <div>
          <ExamplePreview contractName="Button" demoName="default" isTemplate={false} title="组件预览" />
          <ExamplePreview contractName="Button" demoName="default" isTemplate title="骨架预览" />
        </div>,
      )
      const [component, template] = [...screen.container.querySelectorAll<HTMLElement>('.docs-preview-device')]
      expect(getComputedStyle(component!).width, '组件预览的设备框宽度').toBe(`${OVERRIDE.width}px`)
      expect(getComputedStyle(template!).width, '骨架预览的设备框宽度').toBe(`${OVERRIDE.width}px`)
      expect(parseFloat(getComputedStyle(template!).minHeight), '骨架预览的设备框高度是整屏').toBe(OVERRIDE.height)
      // 预览 iframe 要排到加载名额才挂载（MAX_LOADING_PREVIEWS 个同时加载，实测降到 1 之后——见 usePreviewLoadSlot.ts）：
      // 两个预览不再同时出现，第二个要等第一个 load 让出名额。这里不等真实 load（about:blank 的 load 可能在 React 挂上
      // onLoad 之前就发完了，名额要等到 maxHoldMs 才释放），自己发一个 load 事件把名额让出去，结果与网络快慢无关。
      const frameOf = (title: string) => screen.container.querySelector<HTMLIFrameElement>(`iframe[title="${title}"]`)
      await expect.poll(() => Boolean(frameOf('组件预览')), LAZY_WAIT).toBe(true)
      expect(frameOf('组件预览')!.getBoundingClientRect().width).toBe(OVERRIDE.width)
      frameOf('组件预览')!.dispatchEvent(new Event('load'))
      await expect.poll(() => Boolean(frameOf('骨架预览')), LAZY_WAIT).toBe(true)
      expect(frameOf('组件预览')!.getBoundingClientRect().width).toBe(OVERRIDE.width)
      expect(frameOf('骨架预览')!.getBoundingClientRect().width).toBe(OVERRIDE.width)
      expect(frameOf('骨架预览')!.getBoundingClientRect().height, '骨架预览的 iframe 是整屏高').toBe(OVERRIDE.height)
    } finally {
      root().style.removeProperty('--layout-screen-width')
      root().style.removeProperty('--layout-screen-height')
    }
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
    const screen = await renderWithoutDemos('/components/Button')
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
    const screen = await renderWithoutDemos('/components/Button')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    const code = [...document.querySelectorAll<HTMLElement>('#api-props + .docs-table-wrap tbody td:first-child code')].find((c) => c.textContent === 'aria-label')
    expect(code, '前提：参数表里有 aria-label').toBeDefined()
    const lineHeight = parseFloat(getComputedStyle(code!).lineHeight)
    expect(code!.getBoundingClientRect().height, 'aria-label 折成了两行').toBeLessThan(lineHeight * 2)
  })

  it('变体表里示例数据的长字符串被缩短，API 参考里没有撑出横向滚动条的表格（楼层 ReviewArea 的示例数据带整段图片地址）', async () => {
    const screen = await renderWithoutDemos('/components/ReviewArea')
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
    const screen = await renderWithoutDemos('/components/Button')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    holdCopyFeedback()
    await screen.getByRole('button', { name: '复制为 Markdown' }).click()
    await screen.getByRole('button', { name: '源码' }).click()
    await expect.element(screen.getByRole('button', { name: '已复制', exact: true })).toBeInTheDocument()
    await expect.element(screen.getByRole('button', { name: '已复制源码路径' })).toBeInTheDocument()
    // 换回真实时钟再去别的组件：两个按钮的「已复制」不会再按时自己消失（排着的回退随假时钟一起作废），回到初始文字只能是换组件把状态清掉的
    vi.useRealTimers()

    const target = findContract('Icon')!
    await screen
      .getByRole('navigation', { name: '组件目录' })
      .getByRole('link', { name: new RegExp(`^${target.label}(?:\\s*草稿)?$`) })
      .click()
    await expect.element(screen.getByRole('heading', { level: 1, name: target.label, exact: true })).toBeInTheDocument()
    await expect.element(screen.getByRole('button', { name: '复制为 Markdown' })).toBeInTheDocument()
    await expect.element(screen.getByRole('button', { name: '源码' })).toBeInTheDocument()
  })

  // 评审 I4：换组件时，第一次渲染不能把新组件的头部配上旧组件的内容。否则后退回 /components/A#tokens 时，锚点会在旧内容里
  // 找到、滚过去，随后内容被清空成「加载中…」，A 的内容到齐后没有人再滚一次
  it('在 Button 点「设计变量」→ 从左侧目录去图标页 → 后退：回到 Button 的 #tokens，停在顶部栏下沿，页面是 Button 的', async () => {
    const screen = await renderWithoutDemos('/components/Button')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    const tokensAtHeaderOffset = () => {
      const heading = document.getElementById('tokens')
      const header = document.querySelector('.docs-header')
      return !!heading && !!header && Math.abs(heading.getBoundingClientRect().top - header.getBoundingClientRect().bottom) <= 1
    }

    const chip = [...document.querySelectorAll<HTMLAnchorElement>('.docs-link-chips a')].find((a) => a.textContent?.trim() === '设计变量')
    expect(chip, '前提：头部有「设计变量」小标签').toBeDefined()
    await userEvent.click(chip!)
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/components/Button#tokens')
    await expect.poll(tokensAtHeaderOffset, LAZY_WAIT).toBe(true)

    const target = findContract('Icon')!
    await screen
      .getByRole('navigation', { name: '组件目录' })
      .getByRole('link', { name: new RegExp(`^${target.label}(?:\\s*草稿)?$`) })
      .click()
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/components/Icon')
    await expect.element(screen.getByRole('heading', { level: 1, name: target.label, exact: true })).toBeInTheDocument()

    navigateHandle!(-1)
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/components/Button#tokens')
    await expect.element(screen.getByRole('heading', { level: 1, name: '按钮', exact: true })).toBeInTheDocument()
    await expect.poll(tokensAtHeaderOffset, LAZY_WAIT).toBe(true)
  })

  // 评审 P27：rules.md 自己的二、三级标题进本页目录，嵌在「使用规则」下面
  it('本页目录：Button 使用规则里的「什么时候用」是三级条目，嵌在「使用规则」与「API 参考」之间；文档标题不进目录', async () => {
    const screen = await renderWithoutDemos('/components/Button')
    await expect.element(screen.getByRole('navigation', { name: '本页目录' })).toBeInTheDocument()
    const entries = () => [...document.querySelectorAll<HTMLAnchorElement>('nav[aria-label="本页目录"] a')].map((a) => ({ text: a.textContent ?? '', level: a.dataset.level }))
    await expect.poll(() => entries().some((entry) => entry.text === 'API 参考'), LAZY_WAIT).toBe(true)
    const list = entries()
    const rules = list.findIndex((entry) => entry.text === '使用规则' && entry.level === '2')
    const api = list.findIndex((entry) => entry.text === 'API 参考' && entry.level === '2')
    expect(rules, '前提：目录里有「使用规则」').toBeGreaterThanOrEqual(0)
    const between = list.slice(rules + 1, api)
    expect(between.length, '使用规则下面有自己的小节').toBeGreaterThan(1)
    expect(between.every((entry) => entry.level === '3')).toBe(true)
    expect(between.map((entry) => entry.text)).toContain('什么时候用')
    expect(list.map((entry) => entry.text), '规则文件开头的一级标题是文档标题，与「使用规则」重复，去掉了').not.toContain('按钮（Button）使用规则')
  })

  it('本页目录：规则里的三级标题（Notification 的 importance）是四级条目，缩进比二级小节更深', async () => {
    const screen = await renderWithoutDemos('/components/Notification')
    await expect.element(screen.getByRole('navigation', { name: '本页目录' })).toBeInTheDocument()
    const link = () => [...document.querySelectorAll<HTMLAnchorElement>('nav[aria-label="本页目录"] a')].find((a) => a.textContent?.startsWith('importance'))
    await expect.poll(link, LAZY_WAIT).not.toBeUndefined()
    expect(link()!.dataset.level).toBe('4')
    const level3 = document.querySelector<HTMLAnchorElement>('nav[aria-label="本页目录"] a[data-level="3"]')!
    expect(parseFloat(getComputedStyle(link()!).paddingLeft), '四级条目缩进更深').toBeGreaterThan(parseFloat(getComputedStyle(level3).paddingLeft))
  })

  // 接手 T4（主会话裁定第 5 条，楼层改动带来的断言调整）：PrimaryTemplate 的 cartBadge（number | string）按 CONVENTIONS §7 改名 badge、
  // 改成 Badge 数据形状（object），真实契约里不再有 type 为数组的联合类型参数。联合类型的展示改用 Icon 的 size（anyOf 固定值）来查；
  // type 数组（number | string）的拼法仍由 test/component-markdown.test.ts 的夹具用例覆盖。
  it('楼层与骨架页的参数表不再是空的：ReviewArea 列出 totalCount，PrimaryTemplate 列出 badge；联合类型写成 11 | 12 | 14 | 16 | 24 | 32（Icon 的 size）', async () => {
    const reviewArea = await renderWithoutDemos('/components/ReviewArea')
    await expect.element(reviewArea.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    const names = () => [...document.querySelectorAll<HTMLElement>('#api-props + .docs-table-wrap tbody td:first-child code')].map((c) => c.textContent)
    expect(names()).toContain('totalCount')
    expect(articleText()).not.toContain('该组件没有参数')
    await reviewArea.unmount()

    const rowOf = (name: string) =>
      [...document.querySelectorAll<HTMLTableRowElement>('#api-props + .docs-table-wrap tbody tr')].find((tr) => tr.firstElementChild?.querySelector('code')?.textContent === name)
    const primary = await renderWithoutDemos('/components/PrimaryTemplate')
    await expect.element(primary.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    expect(rowOf('badge'), '前提：参数表里有 badge').toBeDefined()
    expect(rowOf('badge')!.children[1]!.textContent).toBe('object')
    await primary.unmount()

    withoutPreviewFrames()
    const icon = await renderWithoutDemos('/components/Icon')
    await expect.element(icon.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    expect(rowOf('size'), '前提：Icon 的参数表里有 size').toBeDefined()
    expect(rowOf('size')!.children[1]!.textContent, '联合类型不能连成 111214162432').toBe('11 | 12 | 14 | 16 | 24 | 32')
  })

  // 评审 M5：必填用屏幕阅读器读得到的文字表达，不只是一个 * 号加 aria-label
  it('必填的参数：名字旁边有视觉上隐藏、读屏读得到的「必填」文字（TabBar 的 items）', async () => {
    const screen = await renderWithoutDemos('/components/TabBar')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    const row = [...document.querySelectorAll<HTMLTableRowElement>('#api-props + .docs-table-wrap tbody tr')].find((tr) => tr.firstElementChild?.querySelector('code')?.textContent === 'items')
    expect(row, '前提：参数表里有 items').toBeDefined()
    const hidden = row!.firstElementChild!.querySelector<HTMLElement>('.sr-only')
    expect(hidden?.textContent).toBe('必填')
    expect(hidden!.getBoundingClientRect().width, '视觉上隐藏').toBeLessThanOrEqual(1)
    expect(row!.firstElementChild!.querySelector('[aria-label="必填"]'), '不再靠 span 上的 aria-label').toBeNull()
  })

  it('有默认值的参数不标必填：PrimaryTemplate 的 header 有默认值 "standard"，虽然在 JSON Schema 的 required 里，调用方可以不传', async () => {
    const screen = await renderWithoutDemos('/components/PrimaryTemplate')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    const row = [...document.querySelectorAll<HTMLTableRowElement>('#api-props + .docs-table-wrap tbody tr')].find((tr) => tr.firstElementChild?.querySelector('code')?.textContent === 'header')
    expect(row, '前提：参数表里有 header').toBeDefined()
    expect(row!.children[2]!.textContent, '前提：它有默认值').toBe('"standard"')
    expect(row!.firstElementChild!.querySelector('.sr-only'), '有默认值，不标必填').toBeNull()
    expect(row!.firstElementChild!.textContent).not.toContain('*')
  })

  // 评审 I3、I2：复制出去的 Markdown 里，楼层与骨架的用法是页面配置里的真实片段；联合类型的参数也能复制
  // 接手 T4：PrimaryTemplate 的 cartBadge 改名 badge（Badge 数据形状，object），参数表那一行随之改写
  it('复制骨架（PrimaryTemplate）：写进剪贴板的有参数表和 template 字段的真实写法，按钮提示已复制', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    const screen = await renderWithoutDemos('/components/PrimaryTemplate')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    holdCopyFeedback()
    await screen.getByRole('button', { name: '复制为 Markdown' }).click()
    await expect.element(screen.getByRole('button', { name: '已复制', exact: true })).toBeInTheDocument()
    const text = writeText.mock.calls[0]![0]
    expect(text).toMatch(/\| badge \| object \| — \| 购物车角标：底部 TabBar 购物车 Tab 上的角标/)
    expect(text).toContain('在页面配置顶层的 `template` 字段里这样写：')
    expect(text).toMatch(/出处：`content\/pages\/[a-z-]+\/page\.json`/)
    expect(text).toContain('"type": "primary"')
    expect(text).not.toContain('"type": "PrimaryTemplate"')
  })

  // 评审 N1：SheetTemplate 只在浮层里用到，复制出去的说明要写 overlays.<名>.template，不能说成页面顶层的 template。
  // 第一处用例是购物车页的「金额明细」浮层（overlays.amountDetail.template）
  it('复制浮层骨架（SheetTemplate）：说明写在 overlays.amountDetail.template 里，不说页面顶层的 template', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    const screen = await renderWithoutDemos('/components/SheetTemplate')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    holdCopyFeedback()
    await screen.getByRole('button', { name: '复制为 Markdown' }).click()
    await expect.element(screen.getByRole('button', { name: '已复制', exact: true })).toBeInTheDocument()
    const text = writeText.mock.calls[0]![0]
    expect(text).toContain('在页面配置的 `overlays.amountDetail.template` 字段（浮层自己的骨架）里这样写：')
    expect(text).not.toContain('在页面配置顶层的 `template` 字段里这样写')
    expect(text).toContain('出处：`content/pages/cart/page.json`')
    expect(text).toContain('"type": "sheet"')
    expect(text).not.toContain('"type": "SheetTemplate"')
  })

  it('复制楼层（ReviewArea）：用法是页面配置里的真实片段和出处，参数表不是「没有参数」', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    const screen = await renderWithoutDemos('/components/ReviewArea')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    await screen.getByRole('button', { name: '复制为 Markdown' }).click()
    const text = writeText.mock.calls[0]![0]
    expect(text).toContain('在页面配置的插槽（`slots`）里这样写：')
    expect(text).toContain('"type": "ReviewArea"')
    expect(text).toMatch(/出处：`content\/pages\/[a-z-]+\/page\.json`/)
    expect(text).toContain('| totalCount |')
    expect(text).not.toContain('没有参数。')
  })
})

// 评审 I2：拼 Markdown 出错是程序错误，要照常抛出来，不能被当成「复制失败」
describe('复制为 Markdown：程序错误照常抛出', () => {
  it('详情数据有问题、拼 Markdown 时抛错：错误冒出来，按钮不显示「复制失败」，也没有去动剪贴板', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {}) // 抛出来的错误会被测试环境再打印一遍，这里是故意的，不刷屏
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    const errors: unknown[] = []
    const onError = (event: ErrorEvent) => {
      errors.push(event.error)
      event.preventDefault()
    }
    window.addEventListener('error', onError)
    try {
      const nav = findContract('Button')!
      const broken = { contract: { callbacks: [{ name: 5, label: '坏数据' }], jsonSchema: {} }, demos: [], demoSources: {}, rulesMd: undefined, usage: undefined } as unknown as ComponentDetail
      const screen = await render(<CopyMarkdownButton nav={nav} detail={broken} />)
      await screen.getByRole('button', { name: '复制为 Markdown' }).click()
      await expect.poll(() => errors.length).toBe(1)
      expect(String(errors[0])).toMatch(/replace is not a function/)
      expect(writeText).not.toHaveBeenCalled()
      await expect.element(screen.getByRole('button', { name: '复制为 Markdown' })).toBeInTheDocument()
      expect(screen.container.textContent).not.toContain('复制失败')
    } finally {
      window.removeEventListener('error', onError)
    }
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
    withoutPreviewFrames() // 每个预览 iframe 都是一整个预览应用（Icon 的示例预览只用图标子集，不注册全量图标），这里只看图库与标题顺序
    const screen = await renderWithoutDemos('/components/Icon')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    expect([...document.querySelectorAll('[data-docs-article] h2')].map((h) => h.textContent)).toEqual(['用法', '示例', '全部图标', '使用规则', 'API 参考', '设计变量'])
    // 图库要等全量图标集注册完才出现尺寸切换
    await expect.element(screen.getByRole('radiogroup', { name: '图标尺寸' })).toBeInTheDocument()
  })
})

describe('代码块', () => {
  const longCode = Array.from({ length: 30 }, (_, i) => `const line${i + 1} = ${i + 1}`).join('\n')

  it('点右上角「复制代码」把代码写进剪贴板，按钮改为「已复制」', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    const screen = await render(<CodeBlock code="<Button />" language="tsx" />)
    holdCopyFeedback()
    await screen.getByRole('button', { name: '复制代码' }).click()
    expect(writeText).toHaveBeenCalledOnce()
    expect(writeText.mock.calls[0]![0]).toBe('<Button />')
    await expect.element(screen.getByRole('button', { name: '已复制' })).toBeInTheDocument()
  })

  it('剪贴板写入失败时提示「复制失败」，不抛出未处理的异常', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))
    const screen = await render(<CodeBlock code="x" language="tsx" />)
    holdCopyFeedback()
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

// 评审 I1、M11：折叠只截断竖直方向；被截断的代码底部渐隐；复制按钮不压在第一行的字上
describe('代码块：折叠的横向滚动、底部渐隐、复制按钮', () => {
  const longLine = `const items = [${Array.from({ length: 40 }, (_, i) => `'第 ${i + 1} 项的很长很长的内容'`).join(', ')}]`
  const longCode = Array.from({ length: 30 }, (_, i) => `const line${i + 1} = ${i + 1}`).join('\n')
  const narrow = (children: ReactNode) => <div style={{ width: 300 }}>{children}</div>

  it('短代码里的超长行：折叠状态下横向照样能滚（没有「展开代码」按钮，行尾只能靠滚动够到）', async () => {
    const screen = await render(narrow(<CodeBlock code={longLine} language="tsx" />))
    const pre = screen.container.querySelector('pre')!
    expect(screen.container.querySelector('.docs-code-toggle'), '前提：这段代码没超出折叠高度，没有展开按钮').toBeNull()
    expect(getComputedStyle(pre).overflowX).toBe('auto')
    expect(pre.scrollWidth, '超长的行在里面滚，没被切掉').toBeGreaterThan(pre.clientWidth)
  })

  it('长代码折叠时只在竖直方向截断，横向仍是 auto；点「展开代码」后竖直方向也放开', async () => {
    const screen = await render(narrow(<CodeBlock code={`${longLine}\n${longCode}`} language="tsx" />))
    const pre = screen.container.querySelector('pre')!
    expect(getComputedStyle(pre).overflowY).toBe('hidden')
    expect(getComputedStyle(pre).overflowX).toBe('auto')
    await screen.getByRole('button', { name: '展开代码' }).click()
    await expect.element(screen.getByRole('button', { name: '收起代码' })).toBeInTheDocument()
    expect(getComputedStyle(pre).overflowY).not.toBe('hidden')
    expect(getComputedStyle(pre).overflowX).toBe('auto')
  })

  // 渐隐用遮罩（mask-image）让文字自己渐隐：面板底色在深色下是半透明的，盖一层同色渐变会叠出更亮的一条带子
  it('折叠且被截断时，被截断的底部几行渐隐（遮罩渐变）；展开后没有', async () => {
    const screen = await render(<CodeBlock code={longCode} language="tsx" />)
    const pre = screen.container.querySelector('pre')!
    const mask = () => getComputedStyle(pre).maskImage
    expect(mask(), '折叠且被截断：有渐隐').toMatch(/linear-gradient/)
    await screen.getByRole('button', { name: '展开代码' }).click()
    await expect.poll(mask).toBe('none')
    await screen.getByRole('button', { name: '收起代码' }).click()
    await expect.poll(mask).toMatch(/linear-gradient/)
  })

  it('短代码没有被截断，不渐隐', async () => {
    const screen = await render(<CodeBlock code="const a = 1" language="tsx" />)
    expect(getComputedStyle(screen.container.querySelector('pre')!).maskImage).toBe('none')
  })

  it('复制按钮不压在代码上：代码区右边让出按钮的位置，第一行的字不会从按钮下面穿过去', async () => {
    const screen = await render(narrow(<CodeBlock code={longLine} language="tsx" />))
    const pre = screen.container.querySelector('pre')!
    const style = getComputedStyle(pre)
    const contentRight = pre.getBoundingClientRect().right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight)
    expect(contentRight).toBeLessThanOrEqual(screen.container.querySelector('.docs-code-copy')!.getBoundingClientRect().left)
  })
})

// 评审 M1：正文比设备宽度（layout.screen.width，390）的预览槽窄时（窄屏），预览区横向滚动，槽的左边够得着（居中对齐时溢出会左右各分一半，左边永远看不到）
describe('示例卡片：窄屏', () => {
  beforeEach(withoutPreviewFrames)

  it('预览槽比预览区宽时：预览区横向滚动，槽的左边没有伸到预览区外面', async () => {
    const demo: Demo = { name: 'default', label: '默认', render: () => null }
    const screen = await render(
      <div style={{ width: 300 }}>
        <ExampleCard contractName="Button" demo={demo} code="<Button />" isTemplate={false} />
      </div>,
    )
    const stage = screen.container.querySelector<HTMLElement>('.docs-example-preview')!
    const slot = stage.firstElementChild as HTMLElement
    expect(getComputedStyle(stage).overflowX).toBe('auto')
    expect(stage.scrollWidth, '前提：槽比预览区宽').toBeGreaterThan(stage.clientWidth)
    expect(slot.getBoundingClientRect().left, '槽的左边没被裁掉').toBeGreaterThanOrEqual(stage.getBoundingClientRect().left)
    expect(slot.getBoundingClientRect().width, '槽保持设备宽度，不被压窄').toBeGreaterThan(stage.clientWidth)
  })
})

// 评审 M3：方案说预览「进入视口附近」才挂载。在真实页面里 IntersectionObserver 的 rootMargin 生效；测试页本身在一个 iframe 里，
// 目标被 iframe 的边界裁掉，margin 起不了作用，所以这里用一个记录参数的替身，验证传的是百分比（不写死像素）、并且观察者报「相交」就挂载
describe('示例预览：进入视口附近就挂载（rootMargin）', () => {
  it('创建观察者时用百分比的 rootMargin；观察者报告相交后才挂载 iframe，挂载后不再观察', async () => {
    const created: { options?: IntersectionObserverInit; callback: IntersectionObserverCallback; disconnected: boolean }[] = []
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        record: (typeof created)[number]
        constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
          this.record = { options, callback, disconnected: false }
          created.push(this.record)
        }
        observe() {}
        unobserve() {}
        disconnect() {
          this.record.disconnected = true
        }
        takeRecords() {
          return []
        }
      },
    )
    const screen = await render(<ExamplePreview contractName="Button" demoName="default" isTemplate={false} title="预览" />)
    expect(screen.container.querySelector('iframe'), '还没进视口：不挂载').toBeNull()
    expect(created).toHaveLength(1)
    expect(created[0]!.options?.rootMargin, '百分比，不写 px').toMatch(/^\d+% \d+%$/)
    expect(created[0]!.options!.rootMargin!.startsWith('0%'), '纵向有余量').toBe(false)
    created[0]!.callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver)
    await expect.element(screen.getByTitle('预览')).toBeInTheDocument()
    expect(created[0]!.disconnected, '挂载后不再观察').toBe(true)
  })
})

// 评审 I5：复制的统一实现——成功、失败都自己回到初始状态，并用 role=status 的隐藏文字播报
function CopyProbe({ text }: { text: string }) {
  const { state, copy } = useCopy()
  return (
    <button type="button" onClick={() => void copy(text)}>
      状态：{state}
    </button>
  )
}

describe('useCopy', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('复制成功是 done，过了 COPY_FEEDBACK_MS 回到 idle；再点一次重新计时', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    const screen = await render(<CopyProbe text="abc" />)
    const button = screen.getByRole('button')
    await expect.element(button).toHaveTextContent('状态：idle')

    await button.click()
    await expect.element(button).toHaveTextContent('状态：done')
    expect(writeText).toHaveBeenCalledWith('abc')

    vi.advanceTimersByTime(COPY_FEEDBACK_MS * 0.6)
    await button.click() // 重新计时
    vi.advanceTimersByTime(COPY_FEEDBACK_MS * 0.6)
    await twoFrames()
    await expect.element(button).toHaveTextContent('状态：done')
    vi.advanceTimersByTime(COPY_FEEDBACK_MS * 0.4)
    await expect.element(button).toHaveTextContent('状态：idle')
  })

  it('剪贴板写入失败是 failed（不抛出未处理的异常），同样自己回到 idle', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))
    const screen = await render(<CopyProbe text="abc" />)
    const button = screen.getByRole('button')
    await button.click()
    await expect.element(button).toHaveTextContent('状态：failed')
    vi.advanceTimersByTime(COPY_FEEDBACK_MS)
    await expect.element(button).toHaveTextContent('状态：idle')
  })
})

describe('复制结果的播报', () => {
  it('代码块：点复制后，role=status（polite）的隐藏文字变成「已复制」，过一会儿清空，按钮文字也回到「复制代码」', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    const screen = await render(<CodeBlock code="x" language="tsx" />)
    const status = screen.getByRole('status')
    await expect.element(status).toBeEmptyDOMElement()
    await expect.element(status).toHaveAttribute('aria-live', 'polite')
    holdCopyFeedback()
    await screen.getByRole('button', { name: '复制代码' }).click()
    await expect.element(status).toHaveTextContent('已复制')
    await expect.element(screen.getByRole('button', { name: '已复制' })).toBeInTheDocument()
    vi.advanceTimersByTime(COPY_FEEDBACK_MS)
    await expect.element(status).toBeEmptyDOMElement()
    await expect.element(screen.getByRole('button', { name: '复制代码' })).toBeInTheDocument()
  })

  it('复制失败也播报「复制失败」', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))
    const screen = await render(<CodeBlock code="x" language="tsx" />)
    holdCopyFeedback()
    await screen.getByRole('button', { name: '复制代码' }).click()
    await expect.element(screen.getByRole('status')).toHaveTextContent('复制失败')
  })

  it('头部的「复制为 Markdown」与「源码」各自播报（每个控件自己一个 status）', async () => {
    withoutPreviewFrames()
    vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    const screen = await renderWithoutDemos('/components/Button')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    const messages = () => [...document.querySelectorAll('[data-docs-article] header [role="status"]')].map((el) => el.textContent)
    expect(messages()).toEqual(['', ''])
    holdCopyFeedback()
    await screen.getByRole('button', { name: '复制为 Markdown' }).click()
    await expect.poll(messages).toEqual(['已复制', ''])
    await screen.getByRole('button', { name: '源码' }).click()
    await expect.poll(messages).toEqual(['已复制', '已复制源码路径'])
  })
})

// 评审 M2：加载数据（契约、示例、示例代码、rules.md、楼层用法）失败时，页面要说加载失败，不能一直停在「加载中…」
describe('组件页：加载失败', () => {
  it('load 被拒绝：正文显示「加载失败」，头部照常，「复制为 Markdown」保持不可用', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const screen = await render(
      <MemoryRouter initialEntries={['/components/Button']}>
        <Routes>
          <Route path="/components/:name" element={<ComponentPage load={() => Promise.reject(new Error('chunk load failed'))} />} />
        </Routes>
      </MemoryRouter>,
    )
    await expect.element(screen.getByText(/加载失败/)).toBeInTheDocument()
    expect(screen.container.textContent).not.toContain('加载中…')
    await expect.element(screen.getByRole('heading', { level: 1, name: '按钮', exact: true })).toBeInTheDocument()
    await expect.element(screen.getByRole('button', { name: '复制为 Markdown' })).toHaveAttribute('aria-disabled', 'true')
  })

  it('换到另一个组件后重新加载：失败的提示不带过去', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    let fail = true
    const load = vi.fn(async (nav: NavIndexEntry) => {
      if (fail) throw new Error('chunk load failed')
      return { contract: undefined, demos: [], demoSources: {}, rulesMd: undefined, usage: undefined, name: nav.name } as ComponentDetail
    })
    const screen = await render(
      <MemoryRouter initialEntries={['/components/Button']}>
        <Routes>
          <Route path="/components/:name" element={<ComponentPage load={load} />} />
        </Routes>
        <NavigateProbe />
      </MemoryRouter>,
    )
    await expect.element(screen.getByText(/加载失败/)).toBeInTheDocument()
    fail = false
    navigateHandle!('/components/Icon')
    await expect.element(screen.getByRole('heading', { level: 1, name: '图标', exact: true })).toBeInTheDocument()
    await expect.poll(() => screen.container.textContent).not.toContain('加载失败')
  })
})

// 使用规则里更深的标题（####、#####）降级后是 h5、h6：不能退化成和正文一样的字重
describe('使用规则的排版', () => {
  it('降级后的三到六级标题都有标题样式，字重高于正文', async () => {
    const screen = await render(
      <div className="docs-prose" dangerouslySetInnerHTML={{ __html: renderRulesMarkdown('# 文档标题\n## 二\n### 三\n#### 四\n##### 五\n\n正文') }} />,
    )
    const headings = [...screen.container.querySelectorAll('h3, h4, h5, h6')]
    expect(headings.map((h) => h.tagName)).toEqual(['H3', 'H4', 'H5', 'H6'])
    const bodyWeight = Number(getComputedStyle(screen.container.querySelector('p')!).fontWeight)
    for (const h of headings) expect(Number(getComputedStyle(h).fontWeight), `${h.tagName} 的字重`).toBeGreaterThan(bodyWeight)
  })
})

// 本页目录只收二、三级标题；规则文件里的四级标题（h4 且 id 以 rules- 开头）是唯一例外（方案 §3.3 的目录约定不变）
describe('本页目录：收集哪些标题', () => {
  it('二、三级标题都收；四级标题只收使用规则里的（id 以 rules- 开头），别处的四级标题不收', () => {
    const root = document.createElement('div')
    root.innerHTML = '<h2>甲</h2><h4>别处的四级</h4><h4 id="rules-1">规则里的四级</h4><h3>乙</h3><h5 id="rules-2">五级不收</h5>'
    document.body.append(root)
    try {
      expect(collectTocItems(root).map((item) => [item.text, item.level])).toEqual([
        ['甲', 2],
        ['规则里的四级', 4],
        ['乙', 3],
      ])
    } finally {
      root.remove()
    }
  })
})

describe('用法：楼层没有页面在用时给通用模板', () => {
  const block: NavIndexEntry = { name: 'NoSuchBlock', label: '虚构楼层', layer: 'block', status: 'draft', summary: '', source: 'packages/blocks/src/no-such-block' }

  it('楼层：显示 { id, type, props } 模板与「目前没有页面用到它」的提示，不折叠', async () => {
    const screen = await render(<UsageSection nav={block} firstDemo={undefined} isTemplate={false} usage={undefined} />)
    await expect.element(screen.getByText(/目前没有页面用到它/)).toBeInTheDocument()
    expect(screen.container.querySelector('pre')?.textContent).toBe(JSON.stringify({ id: '<楼层 id>', type: 'NoSuchBlock', props: {} }, null, 2))
    expect(screen.container.querySelector('.docs-code-toggle')).toBeNull()
    expect(screen.container.textContent).not.toContain('出处：')
  })

  // 评审 I3：骨架写在页面配置的 template 字段里，不是插槽里的楼层 type；评审 N1：这个字段有两处（页面顶层、浮层的
  // overlays.<名>.template），没有页面在用、不知道是哪一处时两处都说，不能说成只有顶层
  it('骨架：模板是 template 字段的写法（注册名用占位，不编造），不写成楼层的 "type": "<骨架名>"；两处可写的位置都说', async () => {
    const template: NavIndexEntry = { ...block, name: 'NoSuchTemplate', label: '虚构骨架' }
    const screen = await render(<UsageSection nav={template} firstDemo={undefined} isTemplate usage={undefined} />)
    await expect.element(screen.getByText(/目前没有页面用到它/)).toBeInTheDocument()
    const code = screen.container.querySelector('pre')?.textContent ?? ''
    expect(JSON.parse(code)).toEqual({ template: { type: '<骨架的注册名>', props: {} } })
    expect(code).not.toContain('NoSuchTemplate')
    const hint = screen.container.querySelector('p')?.textContent ?? ''
    expect(hint).toContain('骨架写在页面配置的 template 字段里（页面顶层的 template，或浮层的 overlays.<名>.template）')
    expect(hint).not.toContain('写在页面配置顶层的')
  })

  it('有真实用例：给出那一段配置和出处，不再走通用模板', async () => {
    const usage = { file: 'content/pages/checkout/page.json', snippet: '{\n  "type": "secondary"\n}', where: { kind: 'page-template' } as const }
    const screen = await render(<UsageSection nav={block} firstDemo={undefined} isTemplate usage={usage} />)
    expect(screen.container.querySelector('pre')?.textContent).toBe(usage.snippet)
    await expect.element(screen.getByText(/^出处：/)).toBeInTheDocument()
    expect(screen.container.textContent).toContain(usage.file)
    expect(screen.container.textContent).not.toContain('目前没有页面用到它')
  })
})
