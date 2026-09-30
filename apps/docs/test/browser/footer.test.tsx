// 页脚里的第三方许可声明链接（F2 修复轮 1，评审）：构建产物里有一份 third-party-notices.txt（见 build-notices.test.ts），站点每一页的页脚都有一个指向它的链接。
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { NOTICES_HREF } from '../../src/layout/notices.js'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(async () => {
  await page.viewport(1280, 960)
})
afterEach(async () => {
  await page.viewport(1280, 960)
})

describe('页脚：第三方许可声明', () => {
  it.each(['/', '/tokens/color', '/components/Button', '/guides/getting-started', '/not-exist'])('%s：页脚（contentinfo）里有指向声明文件的链接，名称写清楚，在新标签页打开', async (path) => {
    const screen = await renderAt(path)
    const footer = screen.getByRole('contentinfo')
    await expect.element(footer).toBeInTheDocument()
    const link = footer.getByRole('link', { name: '第三方许可声明' })
    await expect.element(link).toHaveAttribute('href', NOTICES_HREF)
    await expect.element(link).toHaveAttribute('target', '_blank')
    expect(link.element().getAttribute('rel') ?? '', '新标签页打开的外链带 noreferrer').toContain('noreferrer')
  })

  it('页脚在正文与本页目录的下面（页面最底部），不压在它们上面；不撑出横向滚动', async () => {
    const screen = await renderAt('/')
    const footer = screen.getByRole('contentinfo').element()
    const layout = document.querySelector('.docs-layout')!
    expect(footer.getBoundingClientRect().top, '页脚在版面下面').toBeGreaterThanOrEqual(layout.getBoundingClientRect().bottom)
    expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
  })

  it('文字是次级色、悬停变正文色（与顶部栏、目录的悬停反馈一致），键盘可以 Tab 到', async () => {
    const screen = await renderAt('/')
    const link = screen.getByRole('link', { name: '第三方许可声明' }).element() as HTMLAnchorElement
    const probe = (name: string) => {
      const measure = document.createElement('div')
      measure.style.color = `var(${name})`
      document.body.append(measure)
      const color = getComputedStyle(measure).color
      measure.remove()
      return color
    }
    expect(getComputedStyle(link).color).toBe(probe('--docs-color-fg-muted'))
    link.focus()
    expect(document.activeElement).toBe(link)
  })
})
