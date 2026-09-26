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
