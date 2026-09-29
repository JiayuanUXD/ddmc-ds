import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { SearchBar } from '../../src/search-bar/SearchBar.js'

describe('SearchBar 渲染与交互', () => {
  it('默认渲染 AI 入口、扫码图标、热词与搜索按钮', async () => {
    const screen = await render(<SearchBar hotword="新鲜草莓" />)
    expect(screen.container.textContent).toContain('新鲜草莓')
    expect(screen.container.textContent).toContain('搜索')
    expect(screen.getByRole('button', { name: 'AI助手' })).not.toBeNull()
    expect(screen.getByRole('button', { name: '扫码' })).not.toBeNull()
    expect(screen.getByRole('button', { name: '搜索' })).not.toBeNull()
  })

  it('showAi 为 false 时不渲染 AI 入口', async () => {
    const screen = await render(<SearchBar hotword="新鲜草莓" showAi={false} />)
    expect(screen.container.querySelector('[aria-label="AI助手"]')).toBeNull()
  })

  it('点击 AI 入口触发 onAiPress 回调', async () => {
    const onAiPress = vi.fn()
    const screen = await render(<SearchBar hotword="新鲜草莓" onAiPress={onAiPress} />)
    await screen.getByRole('button', { name: 'AI助手' }).click()
    expect(onAiPress).toHaveBeenCalledTimes(1)
    expect(onAiPress).toHaveBeenCalledWith({})
  })

  it('点击扫码图标触发 onScan 回调', async () => {
    const onScan = vi.fn()
    const screen = await render(<SearchBar hotword="新鲜草莓" onScan={onScan} />)
    await screen.getByRole('button', { name: '扫码' }).click()
    expect(onScan).toHaveBeenCalledTimes(1)
    expect(onScan).toHaveBeenCalledWith({})
  })

  it('点击搜索按钮触发 onSearch 回调并附带热词', async () => {
    const onSearch = vi.fn()
    const screen = await render(<SearchBar hotword="智利车厘子" onSearch={onSearch} />)
    await screen.getByRole('button', { name: '搜索' }).click()
    expect(onSearch).toHaveBeenCalledTimes(1)
    expect(onSearch).toHaveBeenCalledWith({ keyword: '智利车厘子' })
  })

  it('支持键盘 Tab 聚焦并通过 Enter 激活搜索', async () => {
    const onSearch = vi.fn()
    await render(<SearchBar hotword="智利车厘子" showAi={false} onSearch={onSearch} />)
    // showAi 为 false 时，第一个可聚焦元素是扫码，第二个是搜索
    await userEvent.tab()
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    expect(onSearch).toHaveBeenCalledTimes(1)
    expect(onSearch).toHaveBeenCalledWith({ keyword: '智利车厘子' })
  })

  it('分隔线颜色精准还原（C2）：#CCCCCC (black20)', async () => {
    const screen = await render(<SearchBar hotword="草莓" />)
    const divider = screen.container.querySelector('[data-part="分隔线"]') as HTMLElement
    expect(divider).not.toBeNull()
    const style = window.getComputedStyle(divider)
    expect(style.backgroundColor).toBe('rgb(204, 204, 204)')
  })
})
