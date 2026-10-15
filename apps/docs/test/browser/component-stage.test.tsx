// 设计负责人 2026-10-14 决定组件的画布用页面底色：先是就地展示的浮层（Dialog、Sheet、Toast、Menu——只剩组件本身之后，白色的弹窗卡片、半屏面板落在
// 白色的预览画布上看不出边界），同日推广到全部组件与「全部组件」页的卡片，像组件放在真实页面上。组件页的预览舞台（父文档里比 iframe 宽的那一块
// .docs-example-preview，「用法」与每个示例）、里面的设备框（.docs-preview-device），以及「全部组件」页每张卡片的缩略区（.docs-overview-thumb），底色都是
// 组件的页面底 color.bg.page（文档站变量 docs.color.preview-stage 引用它，设备框的 docs.color.preview-canvas 引用舞台）；iframe 里面保持透明
// （见 component-preview-height.test.tsx 的浮层用例）。原来浮层专用的 docs.color.preview-stage-overlay 与 data-overlay-stage 标记随之删除。
// 期望值从设计变量清单取（color.bg.page 的浅色与夜间值），再核对一次它们就是 #F5F5F5 / #0C0C0C。
import tokensManifest from '@ddmc-ds/tokens/tokens.json'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { IN_PLACE_OVERLAYS } from '../../src/preview/in-place-overlays.js'
import { THEME_STORAGE_KEY } from '../../src/theme/theme.js'
import { resetThemeStoreForTests } from '../../src/theme/theme-store.js'
import { LAZY_WAIT } from './lazy-wait.js'

type Theme = 'light' | 'dark'
const tokens = (tokensManifest as { tokens: { path: string; value: unknown; modes?: Record<string, unknown> }[] }).tokens
const tokenOf = (path: string) => tokens.find((t) => t.path === path)!
/** #RRGGBB → 计算样式里的 rgb(r, g, b) */
const rgb = (hex: unknown) => {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex))
  if (!m) throw new Error(`不是 #RRGGBB：${String(hex)}`)
  return `rgb(${parseInt(m[1]!, 16)}, ${parseInt(m[2]!, 16)}, ${parseInt(m[3]!, 16)})`
}
const themed = (path: string): Record<Theme, string> => ({ light: rgb(tokenOf(path).value), dark: rgb(tokenOf(path).modes?.dark ?? tokenOf(path).value) })
/** 组件的画布：组件的页面底色 */
const PAGE_BG = themed('color.bg.page')
/** 预览舞台与设备框的设计变量 */
const STAGE = themed('docs.color.preview-stage')
const CANVAS = themed('docs.color.preview-canvas')

/** 抽查的组件页：四个就地展示的浮层，加基础组件、业务组件、仍整屏的 ImageViewer、楼层与骨架——每一类都是同一种底色 */
const SAMPLED = [...Object.keys(IN_PLACE_OVERLAYS), 'Button', 'ProductCard', 'ImageViewer', 'CouponList', 'PrimaryTemplate']

/** 不看 iframe 里面：示例预览的 iframe 不挂载（舞台与设备框的底色在父文档里，与 iframe 无关），免得每个用例都去加载整个预览应用 */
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

/** 打开某个页面，并把外壳固定成浅色或深色（点切换控件，不依赖跑测试的机器当前是什么配色） */
async function renderIn(path: string, theme: Theme) {
  const screen = await render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
  await screen.getByRole('radio', { name: theme === 'dark' ? '深色' : '浅色' }).click()
  expect(document.documentElement.dataset.theme).toBe(theme)
  return screen
}

const bg = (element: Element) => getComputedStyle(element).backgroundColor

/** 组件页的舞台：「用法」一个 + 每个示例一个，示例区按需加载，等个数稳定 */
async function stagesOf(name: string, theme: Theme): Promise<HTMLElement[]> {
  await renderIn(`/components/${name}`, theme)
  await expect.poll(() => document.querySelectorAll('.docs-example-preview').length, LAZY_WAIT).toBeGreaterThanOrEqual(2)
  await expect.poll(() => document.querySelector('.docs-code-block'), LAZY_WAIT).not.toBeNull()
  return [...document.querySelectorAll<HTMLElement>('.docs-example-preview')]
}

beforeEach(async () => {
  await page.viewport(1280, 960)
  withoutPreviewFrames()
})

afterEach(() => {
  vi.unstubAllGlobals()
  try {
    window.localStorage.removeItem(THEME_STORAGE_KEY)
  } catch {
    // 存储不可用时无事可做
  }
  delete document.documentElement.dataset.theme
  // 当前选择存在模块级的内存单例里，同一个文件的用例之间会一直保留，必须清掉
  resetThemeStoreForTests()
})

describe('期望值', () => {
  it('组件的画布 = 组件的页面底色 color.bg.page（#F5F5F5 / #0C0C0C）；预览舞台与设备框的设计变量都取这个颜色', () => {
    expect(PAGE_BG).toEqual({ light: 'rgb(245, 245, 245)', dark: 'rgb(12, 12, 12)' })
    expect(STAGE).toEqual(PAGE_BG)
    expect(CANVAS).toEqual(PAGE_BG)
  })
})

describe.each(['light', 'dark'] as const)('%s 主题', (theme) => {
  it.each(SAMPLED)('%s 组件页：「用法」与每个示例的预览舞台、设备框都是页面底色', async (name) => {
    const stages = await stagesOf(name, theme)
    for (const [i, stage] of stages.entries()) {
      expect(bg(stage), `第 ${i + 1} 个预览舞台（父文档里比 iframe 宽的那一块）`).toBe(PAGE_BG[theme])
      expect(stage.hasAttribute('data-overlay-stage'), '不再有浮层专用的标记').toBe(false)
      const device = stage.querySelector('.docs-preview-device')!
      expect(bg(device), `第 ${i + 1} 个设备框`).toBe(PAGE_BG[theme])
    }
  })

  it('「全部组件」页：每张卡片的缩略区都是页面底色', async () => {
    const screen = await renderIn('/components', theme)
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    const cards = [...document.querySelectorAll<HTMLAnchorElement>('[data-docs-article] a.docs-overview-card')]
    expect(cards.length, '前提：卡片都画出来了').toBeGreaterThan(90)
    for (const card of cards) {
      const name = card.getAttribute('href')!.slice('/components/'.length)
      expect(bg(card.querySelector('.docs-overview-thumb')!), `${name} 的缩略区`).toBe(PAGE_BG[theme])
    }
  })
})
