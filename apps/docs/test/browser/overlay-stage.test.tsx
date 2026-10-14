// 设计负责人 2026-10-14 决定「画布改用页面底色」：就地展示的浮层（Dialog、Sheet、Toast、Menu，清单 src/preview/in-place-overlays.ts）只剩组件本身之后，
// 白色的弹窗卡片、半屏面板落在白色的预览画布上看不出边界。这四个组件的预览舞台（父文档里比 iframe 宽的那一块 .docs-example-preview，「用法」与每个示例）、
// 里面的设备框（.docs-preview-device），以及「全部组件」页这四张卡片的缩略区（.docs-overview-thumb），底色改用组件的页面底色 color.bg.page
// （文档站变量 docs.color.preview-stage-overlay 引用它），像浮层浮在页面上；iframe 里面保持透明（见 component-preview-height.test.tsx 的浮层用例）。
// 其他组件的舞台、设备框、缩略区不变（浅色白色、深色 #1A1A1A：docs.color.preview-stage / preview-canvas）。
// 期望值从设计变量清单取（color.bg.page 的浅色与夜间值、docs.color.preview-stage 的浅深值），再核对一次它们就是 #F5F5F5 / #0C0C0C、#FFFFFF / #1A1A1A。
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
/** 浮层的画布：组件的页面底色 */
const PAGE_BG = themed('color.bg.page')
/** 其他组件的舞台与设备框（两者同色）：预览舞台色 */
const STAGE = themed('docs.color.preview-stage')

const OVERLAYS = Object.keys(IN_PLACE_OVERLAYS)
/** 对照：普通组件（ui、biz）与仍整屏的 ImageViewer */
const OTHERS = ['Button', 'ProductCard', 'ImageViewer']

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
  it('浮层画布 = 组件的页面底色 color.bg.page（#F5F5F5 / #0C0C0C）；其他组件仍是预览舞台色（#FFFFFF / #1A1A1A）；清单正是四个浮层', () => {
    expect(PAGE_BG).toEqual({ light: 'rgb(245, 245, 245)', dark: 'rgb(12, 12, 12)' })
    expect(STAGE).toEqual({ light: 'rgb(255, 255, 255)', dark: 'rgb(26, 26, 26)' })
    expect([...OVERLAYS].sort()).toEqual(['Dialog', 'Menu', 'Sheet', 'Toast'])
  })
})

describe.each(['light', 'dark'] as const)('%s 主题', (theme) => {
  it.each(OVERLAYS)('%s 组件页：「用法」与每个示例的预览舞台、设备框都是页面底色', async (name) => {
    const stages = await stagesOf(name, theme)
    for (const [i, stage] of stages.entries()) {
      expect(bg(stage), `第 ${i + 1} 个预览舞台（父文档里比 iframe 宽的那一块）`).toBe(PAGE_BG[theme])
      const device = stage.querySelector('.docs-preview-device')!
      expect(bg(device), `第 ${i + 1} 个设备框`).toBe(PAGE_BG[theme])
    }
  })

  it.each(OTHERS)('%s 组件页（对照）：预览舞台与设备框仍是预览舞台色，不变', async (name) => {
    const stages = await stagesOf(name, theme)
    for (const [i, stage] of stages.entries()) {
      expect(bg(stage), `第 ${i + 1} 个预览舞台`).toBe(STAGE[theme])
      expect(bg(stage.querySelector('.docs-preview-device')!), `第 ${i + 1} 个设备框`).toBe(STAGE[theme])
    }
  })

  it('「全部组件」页：四个浮层卡片的缩略区是页面底色，其余卡片的缩略区仍是预览舞台色', async () => {
    const screen = await renderIn('/components', theme)
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    const cards = [...document.querySelectorAll<HTMLAnchorElement>('[data-docs-article] a.docs-overview-card')]
    expect(cards.length, '前提：卡片都画出来了').toBeGreaterThan(90)
    const seen: string[] = []
    for (const card of cards) {
      const name = card.getAttribute('href')!.slice('/components/'.length)
      const thumb = card.querySelector('.docs-overview-thumb')!
      if (OVERLAYS.includes(name)) {
        seen.push(name)
        expect(bg(thumb), `${name} 的缩略区`).toBe(PAGE_BG[theme])
      } else {
        expect(bg(thumb), `${name} 的缩略区`).toBe(STAGE[theme])
      }
    }
    expect(seen.sort(), '四个浮层的卡片都在').toEqual([...OVERLAYS].sort())
  })
})
