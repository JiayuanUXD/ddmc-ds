// 组件暗黑模式 D1（docs/superpowers/plans/2026-10-09-dark-mode.md，补充裁定 1）：tokens.css 的深色覆盖块与「跟随系统」在真实浏览器里的层叠。
// - 显式 data-theme="dark"：组件与语义变量、文档站外壳变量（--docs-*）都用深色取值；
// - 不写 data-theme、系统是深色：组件与语义变量用深色取值，--docs-* 不跟随系统（文档站外壳只认 data-theme）；
// - 显式 data-theme="light"：系统是深色也用浅色取值（显式属性压住系统深色）；
// - 嵌套（D1 评审 I1）：写在任意元素上的 data-theme 都管它自己这棵子树——系统深色下嵌套 light 是浅色、外层 light 里嵌套 dark 是深色、
//   外层 dark 里嵌套 light 是浅色（PageView 等不是文档根节点，也要能自己定深浅）。
// 不在整页上模拟系统深色：开发者协议的 Emulation.setEmulatedMedia 作用于整个编排页面，同一页面里并行跑的截图测试会一起变深。
// 改为在独立的 iframe 里加载 tokens.css，把跟随系统块的媒体条件换成 all 来模拟「系统是深色」；媒体条件原文另外断言。
import { afterEach, describe, expect, it } from 'vitest'
import tokensCss from '@ddmc-ds/tokens/tokens.css?raw'
import tokensManifest from '@ddmc-ds/tokens/tokens.json'

interface Entry {
  path: string
  cssVar: string
  tier: string
  type: string
  value: unknown
  modes?: Record<string, unknown>
}

const SYSTEM_DARK_QUERY = '@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) {'
const entries = (tokensManifest as { tokens: Entry[] }).tokens
/** 深色取值变了的组件与语义颜色 */
const dsDark = entries.filter((e) => e.tier !== 'app' && e.tier !== 'primitive' && e.type === 'color' && e.modes?.dark !== undefined)
/** 深色取值变了的文档站外壳颜色 */
const docsDark = entries.filter((e) => e.tier === 'app' && e.type === 'color' && e.modes?.dark !== undefined)

const frames: HTMLIFrameElement[] = []
afterEach(() => {
  for (const f of frames.splice(0)) f.remove()
})

type Theme = 'light' | 'dark'

/** 独立 iframe：只加载给定的 CSS，根节点按需写 data-theme；nested 依次嵌套几层 <div data-theme>，最里层是探针 #probe */
async function frameWith(css: string, theme?: Theme, nested: Theme[] = []): Promise<Document> {
  const iframe = document.createElement('iframe')
  frames.push(iframe)
  const loaded = new Promise((resolve) => iframe.addEventListener('load', resolve, { once: true }))
  const open = nested.map((t, i) => `<div${i === nested.length - 1 ? ' id="probe"' : ''} data-theme="${t}">`).join('')
  const close = nested.map(() => '</div>').join('')
  iframe.srcdoc = `<!doctype html><html${theme ? ` data-theme="${theme}"` : ''}><head><style>${css}</style></head><body>${open}${close}</body></html>`
  document.body.append(iframe)
  await loaded
  return iframe.contentDocument!
}

/** 读探针（有嵌套时是最里层的 div，否则是根节点）上的变量 */
const read = (doc: Document, cssVar: string) =>
  doc.defaultView!.getComputedStyle(doc.getElementById('probe') ?? doc.documentElement).getPropertyValue(cssVar).trim()
/** 模拟系统深色：把跟随系统块的媒体条件换成 all */
const systemDark = () => tokensCss.replace('@media (prefers-color-scheme: dark) {', '@media all {')

function expectAll(doc: Document, list: Entry[], mode: Theme) {
  expect(list.length).toBeGreaterThan(0)
  for (const e of list) expect(read(doc, e.cssVar), `${e.path}（${mode}）`).toBe(String(mode === 'dark' ? e.modes!.dark : (e.modes?.light ?? e.value)))
}

describe('tokens.css：深色覆盖块与跟随系统（暗黑模式 D1）', () => {
  it('跟随系统块的媒体条件是 (prefers-color-scheme: dark)，选择器是 :root:not([data-theme="light"])，只出现一次', () => {
    expect(tokensCss.split(SYSTEM_DARK_QUERY)).toHaveLength(2)
    expect(systemDark()).not.toContain('prefers-color-scheme')
  })

  it('系统浅色、不写 data-theme：组件、语义与文档站变量都是浅色取值', async () => {
    const doc = await frameWith(tokensCss)
    expectAll(doc, dsDark, 'light')
    expectAll(doc, docsDark, 'light')
  })

  it('系统深色、不写 data-theme：组件与语义变量是深色取值；文档站 --docs-* 不跟随系统，仍是浅色', async () => {
    const doc = await frameWith(systemDark())
    expectAll(doc, dsDark, 'dark')
    expectAll(doc, docsDark, 'light')
  })

  it('系统深色、显式 data-theme="light"：仍是浅色取值（显式属性压住系统深色）', async () => {
    const doc = await frameWith(systemDark(), 'light')
    expectAll(doc, dsDark, 'light')
    expectAll(doc, docsDark, 'light')
  })

  it('系统浅色、显式 data-theme="dark"：组件、语义与文档站变量都是深色取值', async () => {
    const doc = await frameWith(tokensCss, 'dark')
    expectAll(doc, dsDark, 'dark')
    expectAll(doc, docsDark, 'dark')
  })

  it('系统深色、显式 data-theme="dark"：同样是深色取值', async () => {
    const doc = await frameWith(systemDark(), 'dark')
    expectAll(doc, dsDark, 'dark')
    expectAll(doc, docsDark, 'dark')
  })

  // D1 评审 I1：data-theme 写在嵌套元素上也要生效（tokens.css 最后一块 [data-theme="light"] 重新写出同一组变量的浅色取值）
  describe('嵌套：写在哪个元素上就管哪棵子树', () => {
    it('系统深色、根节点不写、嵌套 data-theme="light"：嵌套元素里是浅色取值', async () => {
      expectAll(await frameWith(systemDark(), undefined, ['light']), dsDark, 'light')
    })

    for (const [system, css] of [['浅色', () => tokensCss], ['深色', systemDark]] as const) {
      it(`系统${system}、外层 data-theme="light"、嵌套 data-theme="dark"：嵌套元素里是深色取值`, async () => {
        expectAll(await frameWith(css(), 'light', ['dark']), dsDark, 'dark')
      })

      it(`系统${system}、外层 data-theme="dark"、嵌套 data-theme="light"：嵌套元素里是浅色取值`, async () => {
        expectAll(await frameWith(css(), 'dark', ['light']), dsDark, 'light')
      })

      it(`系统${system}、外层 dark、嵌套 light、再嵌套 dark：最里层是深色取值（就近的 data-theme 说了算）`, async () => {
        expectAll(await frameWith(css(), 'dark', ['light', 'dark']), dsDark, 'dark')
      })
    }

    it('文档站外壳的 --docs-* 不受嵌套 light 影响：外层 dark 里嵌套 light，--docs-* 仍是深色（显式浅色块只含组件与语义变量）', async () => {
      expectAll(await frameWith(tokensCss, 'dark', ['light']), docsDark, 'dark')
    })
  })
})
