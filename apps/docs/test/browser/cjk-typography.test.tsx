// 跟进计划 F3：中文字号降一级（设计负责人 2026-09-30：「正文改为 14 号字，其他字号相应降级」→「仅针对中文部分」→「对，就按这个做，字号值取整」；计划 R3）。
// 只缩小汉字与全角标点：各层级的中文字号 = round(原字号 × 14/16)，英文、数字、代码的字号不变，行高不变（本页目录取整为 19）。做法是每个 docs.text.<层级>
// 的字体列表最前面放一个只覆盖汉字的字体别名 ddmc-docs-cjk-<层级>（@font-face 的 unicode-range + size-adjust，由 pnpm tokens:build 生成，docs.css 引入）。
//
// 这里在浏览器里实测（Range.getBoundingClientRect 量字宽，苹方的汉字与全角标点都是 1 em 宽）：
// - 每个层级一个样本：「中文」两个汉字宽 = 2 × 中文字号（±0.5）；同一元素里的拉丁字母、数字与去掉别名的对照元素一样宽（±0.5）；全角标点按同样的比例缩小；
//   计算出的 font-size 仍是原字号，行高不变、单行高度就是行高。浅色、深色各跑一遍。
// - 粗体是真的字面：用 Chrome 开发者协议（CSS.getPlatformFontsForNode）查汉字实际用的字体，400/500/600 分别是苹方的常规、中黑、中粗，
//   正文里的 <strong>（700）用到的也是中粗字面。协议只报用了哪个平台字体，不报浏览器是否又做了合成加粗：「不合成」靠的是 Blink 的规则
//   （请求字重 ≥ 600 而字面声明的字重 < 600 时才合成，这里 600 那条声明的就是 600），这些用例证明不了这一点（F3 评审 Minor 1）。
// - 真实页面上的元素（首页、指南、组件页）同样量一遍；组件预览 iframe 里的中文字号不变（它不用 docs.text.*，补充说明裁定 7）。
//
// 只在 macOS 上跑（F3 评审 Minor 3）：字面断言写的是苹方的 PostScript 名，字宽断言假设汉字是 1 em 宽（苹方如此）；别的平台的中文字体
// 名字、字宽都不一样，这几组用 describe.skipIf 在非 darwin 平台跳过（server.platform 是跑测试的那台机器的 process.platform）。
// 仓库的截图基准本来也只有 -chromium-darwin 一套。
import tokensManifest from '@ddmc-ds/tokens/tokens.json'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cdp, page, server } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { LAZY_WAIT } from './lazy-wait.js'

/** [层级, 原字号, 中文字号, 行高, 字重]：补充说明第二节的目标取值表 */
const SCALE = [
  ['h1', 28, 25, '42px', 600],
  ['h2', 24, 21, '32px', 600],
  ['h3', 20, 18, '32px', 600],
  ['body', 16, 14, '24px', 400],
  ['card-title', 16, 14, '28px', 500],
  ['brand', 16, 14, '24px', 600],
  ['search-input', 18, 16, '28px', 400],
  ['nav', 14, 12, '20px', 400],
  ['label', 14, 12, '20px', 500],
  ['table', 14, 12, '24px', 400],
  ['table-head', 14, 12, '24px', 600],
  ['toc', 13, 11, '19px', 400],
  ['button-sm', 12, 11, '16px', 500],
  ['badge', 10, 9, '20px', 600],
] as const

/** 共用的基础字体列表（font.family.base）：对照元素用它，等于「去掉别名」 */
const BASE_FAMILY = String((tokensManifest.tokens as { path: string; value: unknown }[]).find((t) => t.path === 'font.family.base')!.value)
// macOS 27.2 苹方汉字实测略宽于 1em（25px 两字宽 50.65625，14px 两字宽 28.5625），容差 0.8 仍远小于降一级最小差值（2px）
const TOLERANCE = 0.8
/** 字面与字宽断言依赖 macOS 的苹方：别的平台跳过（见文件头） */
const NOT_MACOS = server.platform !== 'darwin'

/** 元素（或文字节点的一段）在屏幕上的宽度：Range 的外接矩形，量的是字形的排版宽度，不含元素的内边距 */
function textWidth(node: Node, start?: number, end?: number): number {
  const range = (node.ownerDocument ?? document).createRange()
  if (start === undefined) range.selectNodeContents(node)
  else {
    range.setStart(node, start)
    range.setEnd(node, end!)
  }
  return range.getBoundingClientRect().width
}

const mounted: Element[] = []
afterEach(() => {
  for (const element of mounted.splice(0)) element.remove()
})

/** 一个层级的样本：汉字、拉丁字母、数字、全角标点各一段，中间用半角空格隔开（不让汉字与字母挨着，免得量到中西文之间的自动间距）。
 * family 给了就是对照元素：同一个文字类，只把字体列表换成不带别名的基础字体 */
function mountSample(level: string, family?: string): Record<'root' | 'zh' | 'latin' | 'digits' | 'punct', HTMLElement> {
  const root = document.createElement('p')
  root.className = `docs-text-${level}`
  root.style.margin = '0'
  root.style.whiteSpace = 'nowrap'
  if (family) root.style.fontFamily = family
  const part = (text: string) => {
    const span = document.createElement('span')
    span.textContent = text
    return span
  }
  const zh = part('中文')
  const latin = part('Button')
  const digits = part('2026')
  const punct = part('，。（）')
  root.append(zh, ' ', latin, ' ', digits, ' ', punct)
  document.body.append(root)
  mounted.push(root)
  return { root, zh, latin, digits, punct }
}

/** 等别名的字面真正加载好：unicode-range 的字面只有用到范围里的字时才加载，document.fonts.load 主动触发一次 */
async function fontsReady(level: string, weight: number, base: number): Promise<void> {
  await document.fonts.load(`${weight} ${base}px ddmc-docs-cjk-${level}`, '中文，')
  await document.fonts.ready
}

interface PlatformFont {
  familyName: string
  postScriptName: string
  isCustomFont: boolean
  glyphCount: number
}

interface CdpNode {
  nodeId: number
  attributes?: string[]
  children?: CdpNode[]
  contentDocument?: CdpNode
  shadowRoots?: CdpNode[]
}

/** 用 Chrome 开发者协议查一个元素里的文字实际是用哪个字体画的（含 PostScript 名，能分出常规、中黑、中粗）。
 * 测试跑在 Vitest 的 iframe 里，协议会话挂在外层页面上：取整棵树（pierce 进 iframe），按临时打上的标记找到节点 */
async function platformFontsOf(element: Element): Promise<PlatformFont[]> {
  const marker = `cjk-${Math.random().toString(36).slice(2)}`
  element.setAttribute('data-cdp-probe', marker)
  // 协议只报已经排好版的文字用了哪些字体：先强制排版，再等一帧画出来（刚插进页面的元素，不这样会拿到空列表）
  element.getBoundingClientRect()
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  try {
    const session = cdp()
    await session.send('DOM.enable')
    await session.send('CSS.enable')
    const { root } = (await session.send('DOM.getDocument', { depth: -1, pierce: true })) as { root: CdpNode }
    const find = (node: CdpNode | undefined): number | undefined => {
      if (!node) return undefined
      const attributes = node.attributes ?? []
      for (let i = 0; i < attributes.length; i += 2) if (attributes[i] === 'data-cdp-probe' && attributes[i + 1] === marker) return node.nodeId
      for (const child of [...(node.children ?? []), ...(node.shadowRoots ?? []), node.contentDocument]) {
        const found = find(child)
        if (found !== undefined) return found
      }
      return undefined
    }
    const nodeId = find(root)
    if (nodeId === undefined) throw new Error('在开发者协议的文档树里找不到要查的元素')
    const { fonts } = (await session.send('CSS.getPlatformFontsForNode', { nodeId })) as { fonts: PlatformFont[] }
    return fonts
  } finally {
    element.removeAttribute('data-cdp-probe')
  }
}

describe.skipIf(NOT_MACOS).each(['light', 'dark'] as const)('中文字号降一级（%s）', (theme) => {
  beforeEach(() => {
    document.documentElement.dataset.theme = theme
  })
  afterEach(() => {
    delete document.documentElement.dataset.theme
  })

  it.each(SCALE)('%s：汉字 %i → %i，英文、数字不变；字号的计算值仍是原字号，行高 %s', async (level, base, cjk, lineHeight, weight) => {
    const sample = mountSample(level)
    const control = mountSample(level, BASE_FAMILY)
    await fontsReady(level, weight, base)

    // 汉字：两个字宽 2 × 中文字号；对照元素（去掉别名）是 2 × 原字号——量法本身对，缩小确实来自别名
    expect(Math.abs(textWidth(sample.zh) - 2 * cjk), `${level}「中文」${textWidth(sample.zh)} 对 ${2 * cjk}`).toBeLessThanOrEqual(TOLERANCE)
    expect(Math.abs(textWidth(control.zh) - 2 * base), `对照元素「中文」${textWidth(control.zh)} 对 ${2 * base}`).toBeLessThanOrEqual(TOLERANCE)
    // 英文、数字：与对照元素一样宽
    expect(textWidth(sample.latin), '前提：量得到拉丁字母').toBeGreaterThan(0)
    expect(Math.abs(textWidth(sample.latin) - textWidth(control.latin)), `${level}「Button」${textWidth(sample.latin)} 对 ${textWidth(control.latin)}`).toBeLessThanOrEqual(TOLERANCE)
    expect(Math.abs(textWidth(sample.digits) - textWidth(control.digits)), `${level}「2026」${textWidth(sample.digits)} 对 ${textWidth(control.digits)}`).toBeLessThanOrEqual(TOLERANCE)
    // 全角标点：与汉字同样的比例（浏览器的标点挤压两边一样，比例不变）
    const expectedPunct = (textWidth(control.punct) * cjk) / base
    expect(Math.abs(textWidth(sample.punct) - expectedPunct), `${level}「，。（）」${textWidth(sample.punct)} 对 ${expectedPunct}`).toBeLessThanOrEqual(TOLERANCE)

    // 计算出的字号、行高不变；单行的高度就是行高（别名的字面不改行盒）；字体列表最前面是该层级的别名
    const style = getComputedStyle(sample.root)
    expect(style.fontSize).toBe(`${base}px`)
    expect(style.lineHeight).toBe(lineHeight)
    expect(style.fontWeight).toBe(String(weight))
    expect(sample.root.getBoundingClientRect().height).toBeCloseTo(Number.parseFloat(lineHeight), 1)
    expect(style.fontFamily.replace(/"/g, '').startsWith(`ddmc-docs-cjk-${level}, `), style.fontFamily).toBe(true)
  })

  it('代码（docs.text.code，等宽字体）不参与：汉字仍是 2 × 13，字体列表里没有别名', async () => {
    const code = mountSample('code')
    await document.fonts.ready
    expect(Math.abs(textWidth(code.zh) - 2 * 13), `代码里「中文」${textWidth(code.zh)}`).toBeLessThanOrEqual(TOLERANCE)
    expect(getComputedStyle(code.root).fontFamily).not.toContain('ddmc-docs-cjk')
  })
})

describe.skipIf(NOT_MACOS)('每档字重用真的字面（补充说明裁定 3）', () => {
  /** 只放汉字的样本：查到的字体就是别名指向的那个字面 */
  function mountHan(level: string, html = '中文汉字'): HTMLElement {
    const root = document.createElement('p')
    root.className = `docs-text-${level}`
    root.innerHTML = html
    document.body.append(root)
    mounted.push(root)
    return root
  }

  it.each([
    ['body', 400, 'PingFangSC-Regular'],
    ['label', 500, 'PingFangSC-Medium'],
    ['card-title', 500, 'PingFangSC-Medium'],
    ['h1', 600, 'PingFangSC-Semibold'],
    ['table-head', 600, 'PingFangSC-Semibold'],
    ['badge', 600, 'PingFangSC-Semibold'],
  ] as const)('%s（字重 %i）的汉字用 %s 画', async (level, weight, postScriptName) => {
    const element = mountHan(level)
    await document.fonts.load(`${weight} 16px ddmc-docs-cjk-${level}`, '中文汉字')
    const fonts = await platformFontsOf(element)
    expect(fonts.map((f) => f.postScriptName)).toEqual([postScriptName])
  })

  // 只证明 700 落到了 600 那条声明的真实字面（中粗），不证明浏览器没有在它上面再合成加粗——那由 Blink 的规则保证，见文件头（F3 评审 Minor 1）
  it('正文里的 <strong>（浏览器默认 bolder，400 → 700）：汉字落到 600 那条声明的中粗字面 PingFangSC-Semibold，宽度仍按正文的中文字号', async () => {
    const element = mountHan('body', '正文<strong>加粗汉字</strong>')
    const strong = element.querySelector('strong')!
    await document.fonts.load('700 16px ddmc-docs-cjk-body', '加粗汉字')
    expect(getComputedStyle(strong).fontWeight).toBe('700')
    expect((await platformFontsOf(strong)).map((f) => f.postScriptName)).toEqual(['PingFangSC-Semibold'])
    expect(Math.abs(textWidth(strong) - 4 * 14), `「加粗汉字」${textWidth(strong)}`).toBeLessThanOrEqual(2 * TOLERANCE)
  })
})

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

/** 元素里第一段连续两个汉字的宽度（真实页面上的元素：取它里面第一个带汉字的文字节点） */
function firstTwoHanWidth(element: Element): number {
  const walker = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const match = /\p{Script=Han}{2}/u.exec(node.textContent ?? '')
    if (match) return textWidth(node, match.index, match.index + 2)
  }
  throw new Error(`元素里没有连续两个汉字：${element.textContent?.slice(0, 40)}`)
}

describe.skipIf(NOT_MACOS)('真实页面上的元素', () => {
  beforeEach(async () => {
    await page.viewport(1440, 900)
  })
  afterEach(async () => {
    await page.viewport(1280, 960)
  })

  // 原来量首页（一页写着栏目名的页面）；首页 2026-11-10 起跳到「简介」，改量总览页：同样有 h1.docs-text-h1 与 .docs-page-lead
  it('总览页：一级标题的汉字 25、导语 14；顶部栏的站名 14、栏目标签 12、搜索框文字 12', async () => {
    const screen = await renderAt('/pages')
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    await document.fonts.ready
    const expectations: [string, number][] = [
      ['h1.docs-text-h1', 25],
      ['.docs-page-lead', 14],
      ['.docs-brand-name', 14],
      ['.docs-tab', 12],
      ['.docs-search-trigger', 12],
    ]
    for (const [selector, cjk] of expectations) {
      const element = document.querySelector(selector)
      expect(element, `前提：页面上有 ${selector}`).not.toBeNull()
      expect(Math.abs(firstTwoHanWidth(element!) - 2 * cjk), `${selector} 的两个汉字 ${firstTwoHanWidth(element!)}`).toBeLessThanOrEqual(TOLERANCE)
    }
  })

  it('指南：正文 14、一级标题 25、二级标题 21、加粗 14；同一段里的英文（Markdown）与去掉别名的对照一样宽', async () => {
    const screen = await renderAt('/guides/getting-started')
    await expect.element(screen.getByRole('heading', { level: 1, name: '快速上手' })).toBeInTheDocument()
    await document.fonts.ready
    const prose = document.querySelector('.docs-prose')!
    const expectations: [Element | null, number, string][] = [
      [prose.querySelector('h1'), 25, '一级标题'],
      [prose.querySelector('h2'), 21, '二级标题'],
      [prose.querySelector('p'), 14, '正文'],
      [prose.querySelector('strong'), 14, '加粗'],
    ]
    for (const [element, cjk, what] of expectations) {
      expect(element, `前提：指南里有${what}`).not.toBeNull()
      expect(Math.abs(firstTwoHanWidth(element!) - 2 * cjk), `${what}的两个汉字 ${firstTwoHanWidth(element!)}`).toBeLessThanOrEqual(TOLERANCE)
    }
    // 同一段里的英文：在原段落里量「Markdown」，再在一份去掉别名的拷贝里量，宽度一样
    const paragraph = [...prose.querySelectorAll('li, p')].find((e) => e.textContent?.includes('Markdown'))
    expect(paragraph, '前提：指南里有带「Markdown」的段落').toBeDefined()
    const latinWidth = (root: Element) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const at = node.textContent!.indexOf('Markdown')
        if (at !== -1) return textWidth(node, at, at + 'Markdown'.length)
      }
      throw new Error('没有找到 Markdown')
    }
    const copy = paragraph!.cloneNode(true) as HTMLElement
    copy.style.fontFamily = BASE_FAMILY
    paragraph!.after(copy)
    mounted.push(copy)
    expect(Math.abs(latinWidth(paragraph!) - latinWidth(copy)), `Markdown ${latinWidth(paragraph!)} 对 ${latinWidth(copy)}`).toBeLessThanOrEqual(TOLERANCE)
    expect(Math.abs(firstTwoHanWidth(copy) - 2 * 16), '对照：去掉别名的拷贝里汉字是原字号').toBeLessThanOrEqual(TOLERANCE)
  })

  it('组件页：左侧目录 12、本页目录 11、草稿小标记 9、使用规则正文 14、表头与表格 12、二级标题 21', async () => {
    const screen = await renderAt('/components/Button')
    await expect.element(screen.getByRole('heading', { level: 2, name: '使用规则' })).toBeInTheDocument()
    const toc = screen.getByRole('navigation', { name: '本页目录' })
    await expect.poll(() => toc.element().querySelectorAll('a').length, LAZY_WAIT).toBeGreaterThan(2)
    await expect.poll(() => document.querySelector('#rules ~ .docs-prose p') !== null, LAZY_WAIT).toBe(true)
    await expect.poll(() => document.querySelector('.docs-table th') !== null, LAZY_WAIT).toBe(true)
    await document.fonts.ready
    const expectations: [string, number][] = [
      ['nav[aria-label="组件目录"] .docs-nav-link', 12],
      ['nav[aria-label="本页目录"] .docs-toc-link', 11],
      ['.docs-badge', 9],
      ['#rules ~ .docs-prose p', 14],
      ['.docs-table th', 12],
      ['.docs-table td', 12],
      ['h2#rules', 21],
    ]
    for (const [selector, cjk] of expectations) {
      const element = [...document.querySelectorAll(selector)].find((e) => /\p{Script=Han}{2}/u.test(e.textContent ?? ''))
      expect(element, `前提：页面上有带汉字的 ${selector}`).toBeDefined()
      expect(Math.abs(firstTwoHanWidth(element!) - 2 * cjk), `${selector} 的两个汉字 ${firstTwoHanWidth(element!)}`).toBeLessThanOrEqual(TOLERANCE)
    }
  })

  it('组件预览 iframe 里的中文字号不变：它不用 docs.text.*，汉字仍是 2 × 计算字号（补充说明裁定 7）', async () => {
    const screen = await renderAt('/components/Button')
    const frameLocator = screen.getByTitle('组件预览')
    await expect.element(frameLocator).toBeInTheDocument()
    const frame = frameLocator.element() as HTMLIFrameElement
    const doc = await vi.waitFor(
      () => {
        const inner = frame.contentDocument
        if (!inner?.querySelector('[data-ddmc-component="Button"]')) throw new Error('预览还没渲染出按钮')
        return inner
      },
      { timeout: 10_000, interval: 50 },
    )
    await doc.fonts.ready
    // 第一个示例是「确认」按钮：量按钮文字里的两个汉字（含字间距，如果按钮的文字样式带字间距的话）
    const button = doc.querySelector('[data-ddmc-component="Button"]')!
    const walker = doc.createTreeWalker(button, NodeFilter.SHOW_TEXT)
    let text: Node | null = walker.nextNode()
    while (text && !/\p{Script=Han}{2}/u.test(text.textContent ?? '')) text = walker.nextNode()
    expect(text, '前提：预览的按钮里有两个汉字').not.toBeNull()
    const style = doc.defaultView!.getComputedStyle(text!.parentElement!)
    expect(style.fontFamily, '预览里的组件不带别名').not.toContain('ddmc-docs-cjk')
    const fontSize = Number.parseFloat(style.fontSize)
    const letterSpacing = Number.parseFloat(style.letterSpacing) || 0
    const at = /\p{Script=Han}{2}/u.exec(text!.textContent!)!.index
    const width = textWidth(text!, at, at + 2)
    expect(Math.abs(width - 2 * (fontSize + letterSpacing)), `预览里两个汉字宽 ${width}，计算字号 ${fontSize}`).toBeLessThanOrEqual(TOLERANCE)
  })
})
