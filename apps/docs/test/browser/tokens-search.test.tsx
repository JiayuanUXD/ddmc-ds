// 阶段 2 任务 7 需求 3/7：全局搜索——按路径、中文名、取值过滤「设计变量」栏目全部类别的变量，
// 不局限于当前所在的类别。用真实路由 + 真实输入事件驱动（不是直接调用 searchTokens()），验证的
// 是搜索框接进页面之后的整条链路。
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'

describe('设计变量：全局搜索', () => {
  it('在颜色类别页搜索一个属于透明度类别的中文名，能跨类别找到并给出「查看类别」链接', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/tokens/color']}>
        <App />
      </MemoryRouter>,
    )
    const input = screen.getByPlaceholder('按路径、中文名或取值搜索全部设计变量')
    await expect.element(input).toBeInTheDocument()

    // 「按压」只是 opacity.pressed（透明度·按压）的中文名一部分，颜色类别页本身不会出现这个词——
    // 断言收窄到搜索结果本身，不是随便搜什么都恰好能在颜色页找到点什么。
    await input.fill('按压')

    await expect.element(screen.getByText('opacity.pressed')).toBeInTheDocument()
    expect(screen.container.textContent).toContain('透明度·按压')
    expect(screen.container.textContent).toContain('查看类别')
    // 颜色类别页原本的语义色分组标题不应该再出现——搜索结果已经替换掉了类别正文，不是叠加在上面。
    expect(screen.container.textContent).not.toContain('语义色')
  })

  it(
    '修复轮 1 repro：搜索「字号」以前完全找不到东西（font.* 不在任何类别页），现在能命中 font.size.12 并链接到文字类别',
    async () => {
      const screen = await render(
        <MemoryRouter initialEntries={['/tokens/color']}>
          <App />
        </MemoryRouter>,
      )
      const input = screen.getByPlaceholder('按路径、中文名或取值搜索全部设计变量')
      await expect.element(input).toBeInTheDocument()

      await input.fill('字号')

      await expect.element(screen.getByText('font.size.12')).toBeInTheDocument()
      expect(screen.container.textContent).toContain('字号·12')
    },
  )

  it('修复轮 1 repro：搜索「像素」能命中 dimension.16（原来 dimension.* 不在任何类别页，搜不到）', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/tokens/color']}>
        <App />
      </MemoryRouter>,
    )
    const input = screen.getByPlaceholder('按路径、中文名或取值搜索全部设计变量')
    await expect.element(input).toBeInTheDocument()

    await input.fill('像素·16')

    await expect.element(screen.getByText('dimension.16')).toBeInTheDocument()
  })

  // 2026-10-09 舍弃「设计变量 · 组件值」页：组件值（tier: component）不再属于设计变量栏目的任何类别，只在各组件页上；
  // 这里的搜索只搜各类别页上的变量，搜不到时提示组件值去组件页看（原用例「搜索组件值也能命中，标注『组件值』类别」随页面一起删掉）。
  it('搜索组件值的中文名不再命中，也不出现指向 /tokens/component 的链接；空结果提示组件值在各组件页的「设计变量」一节', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/tokens/color']}>
        <App />
      </MemoryRouter>,
    )
    const input = screen.getByPlaceholder('按路径、中文名或取值搜索全部设计变量')
    await expect.element(input).toBeInTheDocument()

    // 「AI 提示条」只出现在 add-to-cart-bar.ai-badge-radius/ai-badge-text 两条组件值的中文名里。
    await input.fill('AI 提示条')

    await expect.element(screen.getByText(/没有找到匹配「AI 提示条」的设计变量/)).toBeInTheDocument()
    expect(screen.container.textContent).toContain('组件值在各组件页的「设计变量」一节')
    expect(screen.container.textContent).not.toContain('add-to-cart-bar.ai-badge-radius')
    expect(screen.container.querySelector('a[href^="/tokens/component"]')).toBeNull()
  })

  it('搜索取值文本（十六进制颜色值）也能命中', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/tokens/color']}>
        <App />
      </MemoryRouter>,
    )
    const input = screen.getByPlaceholder('按路径、中文名或取值搜索全部设计变量')
    await expect.element(input).toBeInTheDocument()

    await input.fill('#00B740')

    expect(screen.container.textContent).toContain('color.bg.brand')
  })

  it('清空搜索框会恢复当前类别原本的内容', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/tokens/color']}>
        <App />
      </MemoryRouter>,
    )
    const input = screen.getByPlaceholder('按路径、中文名或取值搜索全部设计变量')
    await expect.element(input).toBeInTheDocument()

    await input.fill('按压')
    await expect.element(screen.getByText('查看类别')).toBeInTheDocument()

    await input.fill('')
    await expect.element(screen.getByText('语义色', { exact: true })).toBeInTheDocument()
    expect(screen.container.textContent).not.toContain('查看类别')
  })

  it('搜索不到任何变量时给出中文提示', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/tokens/color']}>
        <App />
      </MemoryRouter>,
    )
    const input = screen.getByPlaceholder('按路径、中文名或取值搜索全部设计变量')
    await expect.element(input).toBeInTheDocument()

    await input.fill('这个字符串不会匹配任何设计变量zzz')

    await expect.element(screen.getByText(/没有找到匹配/)).toBeInTheDocument()
  })
})
