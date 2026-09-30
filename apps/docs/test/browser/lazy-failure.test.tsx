// 最终评审 S14：按需加载的 chunk 失败时（部署了新版本、旧标签页要的文件已经不在；开发服务器重新优化了依赖；断网），原来没有任何
// 错误边界，整个根组件卸载、页面一片空白——数据加载失败时倒有明确的「加载失败」。现在：
// - 路由正文的 chunk 失败：正文显示「加载失败，请刷新页面重试。」，外壳（顶部栏、栏目标签）照常；换到别的页面后复原；
// - 搜索弹窗的 chunk 失败：弹窗不打开，外壳照常，焦点回到搜索框；
// - 外壳图标的 chunk 失败：图标的位置留空，外壳照常。
// 用 vi.mock 让这三个按需模块加载失败，走的是 App 真实的路由表、搜索入口与外壳图标。浏览器模式下工厂本身不能抛错（会在
// vitest 自己的模块拦截里变成未处理的错误，到不了页面），所以工厂返回一个「一读导出就抛错」的模块：模拟出来的模块在页面里
// 求值时读导出、抛错，页面里的 import() 因此被拒——与 chunk 下载失败时按需加载拿到的结果一样。
// 这三个模块在本文件里都是坏的，所以这里只放这几条用例。
import { MemoryRouter, useNavigate } from 'react-router'
import type { NavigateFunction } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { LAZY_WAIT } from './lazy-wait.js'

vi.mock('../../src/pages/guides/GuidePage.js', () => ({
  get GuidePage(): never {
    throw new Error('模拟：指南页的按需 chunk 加载失败')
  },
}))
vi.mock('../../src/search/SearchDialog.js', () => ({
  get SearchDialog(): never {
    throw new Error('模拟：搜索弹窗的按需 chunk 加载失败')
  },
}))
vi.mock('../../src/layout/shell-icon-impl.js', () => ({
  get Icon(): never {
    throw new Error('模拟：外壳图标的按需 chunk 加载失败')
  },
}))

let navigateHandle: NavigateFunction | undefined
function NavigateProbe() {
  navigateHandle = useNavigate()
  return null
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
      <NavigateProbe />
    </MemoryRouter>,
  )
}

/** 错误边界接住加载失败时会在控制台留下线索；用例据此确认「失败已经发生、并且被接住了」，再看外壳在不在 */
function watchConsoleErrors() {
  const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
  return { loggedFailure: (what: string) => spy.mock.calls.some((args) => args.some((arg) => String(arg).includes(what))) }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('按需加载失败', () => {
  it('路由正文（指南页）的 chunk 加载失败：正文显示「加载失败，请刷新页面重试。」，外壳照常；换到别的页面后复原，外壳是同一个', async () => {
    watchConsoleErrors()
    const screen = await renderAt('/guides/tokens')
    await expect.element(screen.getByRole('alert')).toHaveTextContent('加载失败，请刷新页面重试。')
    await expect.element(screen.getByRole('navigation', { name: '栏目' })).toBeInTheDocument()
    const header = document.querySelector('.docs-header')
    expect(header, '顶部栏还在').not.toBeNull()

    navigateHandle!('/pages')
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    expect(document.querySelector('[role="alert"]'), '换页后不再显示「加载失败」').toBeNull()
    expect(document.querySelector('.docs-header'), '外壳没有重新挂载').toBe(header)
  })

  it('搜索弹窗的 chunk 加载失败：弹窗不打开，外壳照常，焦点回到搜索框；再点一次也一样', async () => {
    const errors = watchConsoleErrors()
    const screen = await renderAt('/pages')
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    const trigger = screen.getByRole('button', { name: '搜索' })
    for (const attempt of [1, 2]) {
      await trigger.click()
      await expect.poll(() => errors.loggedFailure('搜索弹窗的按需 chunk 加载失败'), LAZY_WAIT).toBe(true)
      await expect.poll(() => document.activeElement, { message: `第 ${attempt} 次：焦点回到搜索框` }).toBe(trigger.element())
      expect(document.querySelector('dialog[open]'), `第 ${attempt} 次：没有打开的弹窗`).toBeNull()
      expect(document.querySelector('.docs-header'), `第 ${attempt} 次：外壳还在`).not.toBeNull()
    }
  })

  it('外壳图标的 chunk 加载失败：图标的位置留空（占位尺寸不变），外壳照常', async () => {
    const errors = watchConsoleErrors()
    const screen = await renderAt('/pages')
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    await expect.poll(() => errors.loggedFailure('外壳图标的按需 chunk 加载失败'), LAZY_WAIT).toBe(true)
    const slot = screen.getByRole('button', { name: '搜索' }).element().querySelector<HTMLElement>('.docs-icon-slot')!
    expect(slot.querySelector('svg'), '图标没有加载出来').toBeNull()
    expect(slot.getBoundingClientRect().width, '占位尺寸不变').toBeGreaterThan(0)
    expect(document.querySelector('.docs-header'), '外壳还在').not.toBeNull()
  })
})
