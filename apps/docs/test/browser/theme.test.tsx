// 深浅色切换控件（方案 §3.1、§4）：radiogroup 三选一，切换即时生效并记住选择；存储不可用时照常切换。
import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { ThemeToggle } from '../../src/theme/ThemeToggle.js'
import { THEME_STORAGE_KEY } from '../../src/theme/theme.js'

afterEach(() => {
  vi.restoreAllMocks()
  try {
    window.localStorage.removeItem(THEME_STORAGE_KEY)
  } catch {
    // 某个用例把 Storage 打成了抛异常，恢复 mock 之后这里已经正常
  }
  delete document.documentElement.dataset.theme
})

/** 用一个临时元素量某个 docs-* 背景类的实际颜色 */
function backgroundOf(className: string): string {
  const probe = document.createElement('div')
  probe.className = className
  document.body.append(probe)
  const color = getComputedStyle(probe).backgroundColor
  probe.remove()
  return color
}

describe('深浅色切换', () => {
  it('选「深色」：<html data-theme="dark">，docs-bg 变成深色取值，并记住选择；再选「浅色」恢复', async () => {
    const screen = await render(<ThemeToggle />)
    await screen.getByRole('radio', { name: '深色' }).click()
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(backgroundOf('docs-bg')).toBe('rgb(0, 0, 0)')
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')

    await screen.getByRole('radio', { name: '浅色' }).click()
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(backgroundOf('docs-bg')).toBe('rgb(255, 255, 255)')
  })

  it('方向键在三个选项之间移动并立即切换', async () => {
    const screen = await render(<ThemeToggle />)
    await screen.getByRole('radio', { name: '浅色' }).click()
    await userEvent.keyboard('{ArrowRight}')
    expect(document.documentElement.dataset.theme).toBe('dark')
    await expect.element(screen.getByRole('radio', { name: '深色' })).toHaveAttribute('aria-checked', 'true')
  })

  it('跟随系统：按系统配色解析', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: true,
          media: query,
          onchange: null,
          addEventListener: () => {},
          removeEventListener: () => {},
          addListener: () => {},
          removeListener: () => {},
          dispatchEvent: () => false,
        }) as MediaQueryList,
    )
    const screen = await render(<ThemeToggle />)
    await screen.getByRole('radio', { name: '跟随系统' }).click()
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('本地存储写入抛异常：照常切换', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied')
    })
    const screen = await render(<ThemeToggle />)
    await screen.getByRole('radio', { name: '深色' }).click()
    expect(document.documentElement.dataset.theme).toBe('dark')
  })
})
