import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import type { IconGridItem } from '../../src/icon-grid/IconGrid.js'
import { IconGrid } from '../../src/icon-grid/IconGrid.js'

const mockItems: IconGridItem[] = [
  { id: '1', label: '新鲜蔬菜', icon: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"/>', badge: { type: 'text', text: '热卖' } },
  { id: '2', label: '时令水果', icon: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"/>' },
  { id: '3', label: '肉禽蛋品', icon: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"/>' },
  { id: '4', label: '海鲜水产', icon: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"/>' },
  { id: '5', label: '乳品烘焙', icon: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"/>' },
]

describe('IconGrid 渲染与交互', () => {
  it('正确渲染宫格各项的文字与角标', async () => {
    const screen = await render(<IconGrid items={mockItems} />)
    expect(screen.container.textContent).toContain('新鲜蔬菜')
    expect(screen.container.textContent).toContain('热卖')
    expect(screen.container.textContent).toContain('乳品烘焙')
  })

  it('totalPages >= 2 时渲染分页指示器', async () => {
    const screen = await render(<IconGrid items={mockItems} activePage={0} totalPages={2} />)
    expect(screen.container.querySelector('[data-part="分页指示器"]')).not.toBeNull()
  })

  it('totalPages < 2 或未传时，不渲染分页指示器', async () => {
    const screen = await render(<IconGrid items={mockItems} />)
    expect(screen.container.querySelector('[data-part="分页指示器"]')).toBeNull()
  })

  it('点击导航项触发 onSelect 回调（单对象参数，载荷是被点的 key）', async () => {
    const onSelect = vi.fn()
    const screen = await render(<IconGrid items={mockItems} onSelect={onSelect} />)
    await screen.getByRole('button', { name: '新鲜蔬菜 热卖' }).click()
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect).toHaveBeenCalledWith({ key: '1' })
  })

  it('支持键盘 Tab 聚焦并通过 Enter 激活导航项', async () => {
    const onSelect = vi.fn()
    await render(<IconGrid items={mockItems} onSelect={onSelect} />)
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect).toHaveBeenCalledWith({ key: '1' })
  })

  it('未提供 onSelect 时不渲染任何可聚焦控件（P1-R11 / CONVENTIONS §4）', async () => {
    const screen = await render(<IconGrid items={mockItems} />)
    expect(screen.container.querySelector('button')).toBeNull()
    expect(screen.container.textContent).toContain('新鲜蔬菜')
  })

  it('视觉样式精准还原（C2）：上下内边距 12px、指示器上内边距 4px、轨道色 #E6E6E6', async () => {
    const screen = await render(
      <IconGrid items={mockItems} activePage={0} totalPages={2} />
    )
    const container = screen.container.firstElementChild as HTMLElement
    const containerStyle = window.getComputedStyle(container)
    expect(containerStyle.paddingTop).toBe('12px')
    expect(containerStyle.paddingBottom).toBe('12px')

    const indicator = screen.container.querySelector('[data-part="分页指示器"]') as HTMLElement
    expect(indicator).not.toBeNull()
    const indicatorStyle = window.getComputedStyle(indicator)
    expect(indicatorStyle.paddingTop).toBe('4px')

    const track = indicator.firstElementChild?.firstElementChild as HTMLElement
    expect(track).not.toBeNull()
    const trackStyle = window.getComputedStyle(track)
    expect(trackStyle.backgroundColor).toBe('rgb(230, 230, 230)')
  })
})
