// 页脚里的第三方许可声明链接（F2 修复轮 1，评审）：构建产物里有一份 third-party-notices.txt（见 build-notices.test.ts），站点每一页的页脚都有一个指向它的链接。
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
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
  // 把鼠标移开，免得停在页脚链接上影响后面的用例
  await userEvent.unhover(document.body)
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
    const screen = await renderAt('/no-such-page')
    const footer = screen.getByRole('contentinfo').element()
    const layout = document.querySelector('.docs-layout')!
    expect(footer.getBoundingClientRect().top, '页脚在版面下面').toBeGreaterThanOrEqual(layout.getBoundingClientRect().bottom)
    expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
  })

  // F2 遗留 3（复审 Minor 3）：原来标题这么写，断言却只有静止时的颜色与程序里的 focus()——悬停样式删掉、链接被移出 Tab 顺序都抓不到。
  // 现在用真实的指针悬停（userEvent.hover）与真实的 Tab 键（userEvent.tab）
  it('文字是次级色、悬停变正文色（与顶部栏、目录的悬停反馈一致），键盘可以 Tab 到', async () => {
    const screen = await renderAt('/no-such-page')
    const link = screen.getByRole('link', { name: '第三方许可声明' }).element() as HTMLAnchorElement
    const probe = (name: string) => {
      const measure = document.createElement('div')
      measure.style.color = `var(${name})`
      document.body.append(measure)
      const color = getComputedStyle(measure).color
      measure.remove()
      return color
    }
    const muted = probe('--docs-color-fg-muted')
    const fg = probe('--docs-color-fg')
    expect(muted, '前提：次级色与正文色不同，否则悬停断言量不出东西').not.toBe(fg)
    expect(getComputedStyle(link).color, '平时是次级色').toBe(muted)

    // 悬停：指针移到链接上变正文色，移开恢复次级色
    await userEvent.hover(link)
    await expect.poll(() => getComputedStyle(link).color, { message: '悬停时' }).toBe(fg)
    await userEvent.unhover(link)
    await expect.poll(() => getComputedStyle(link).color, { message: '指针移开以后' }).toBe(muted)

    // Tab：焦点放在页脚里紧挨在链接前面的一个临时按钮上，按一次 Tab 键，焦点落到链接上（链接在键盘的 Tab 顺序里）
    const previous = document.createElement('button')
    previous.type = 'button'
    previous.textContent = '链接前面的可聚焦元素'
    link.before(previous)
    try {
      previous.focus()
      expect(document.activeElement, '前提：焦点在临时按钮上').toBe(previous)
      await userEvent.tab()
      expect(document.activeElement, '按 Tab 之后焦点在链接上').toBe(link)
    } finally {
      previous.remove()
    }
  })
})
