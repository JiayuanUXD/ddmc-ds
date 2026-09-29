// ⌘K 搜索（方案 §6）：打开、搜中文、键盘选择并跳转、Esc 关闭并归还焦点、最近搜索、存储不可用。
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { RECENT_STORAGE_KEY } from '../../src/search/recent.js'

function LocationProbe() {
  const location = useLocation()
  return <output data-testid="location">{location.pathname + location.hash}</output>
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
      <LocationProbe />
    </MemoryRouter>,
  )
}

afterEach(() => {
  vi.restoreAllMocks()
  try {
    window.localStorage.removeItem(RECENT_STORAGE_KEY)
  } catch {
    // 恢复 mock 后已经正常
  }
})

describe('全站搜索', () => {
  it('⌘K 打开，搜「按钮」，回车跳到 Button 组件页', async () => {
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    const input = screen.getByRole('combobox')
    await expect.element(input).toBeInTheDocument()
    await input.fill('按钮')
    await expect.element(screen.getByRole('option').first()).toBeInTheDocument()
    await userEvent.keyboard('{Enter}')
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/components/Button')
    await expect.element(screen.getByRole('dialog', { name: '搜索文档' })).not.toBeInTheDocument()
  })

  it('点顶部搜索框打开，Esc 关闭后焦点回到搜索框', async () => {
    const screen = await renderAt('/tokens/color')
    const trigger = screen.getByRole('button', { name: /搜索/ })
    await trigger.click()
    await expect.element(screen.getByRole('combobox')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await expect.element(screen.getByRole('dialog', { name: '搜索文档' })).not.toBeInTheDocument()
    expect(document.activeElement).toBe(trigger.element())
  })

  it('搜设计变量路径，跳到类别页锚点', async () => {
    const screen = await renderAt('/components/Button')
    await userEvent.keyboard('{Control>}k{/Control}')
    await screen.getByRole('combobox').fill('color.text.primary')
    await expect.element(screen.getByRole('option').first()).toBeInTheDocument()
    await userEvent.keyboard('{Enter}')
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/tokens/color#token-color.text.primary')
  })

  it('选过的结果出现在下次打开时的「最近搜索」里', async () => {
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    await screen.getByRole('combobox').fill('按钮')
    await expect.element(screen.getByRole('option').first()).toBeInTheDocument()
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    await expect.element(screen.getByRole('group', { name: '最近搜索' })).toBeInTheDocument()
  })

  it('本地存储读写抛异常：搜索照常可用，不显示最近搜索', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied')
    })
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    await screen.getByRole('combobox').fill('按钮')
    await expect.element(screen.getByRole('option').first()).toBeInTheDocument()
    await userEvent.keyboard('{Enter}')
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/components/Button')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    await expect.element(screen.getByRole('combobox')).toBeInTheDocument()
    expect(document.querySelector('[role="group"][aria-label="最近搜索"]')).toBeNull()
  })
})

// 组合框模式下焦点始终留在输入框里，浏览器不会替我们把 aria-activedescendant 指向的选项滚进视野：
// 结果多到要滚动时（搜「按钮」有 40 条），选中项要自己保持在列表的可见范围内。
describe('结果列表滚动', () => {
  const listbox = () => document.querySelector<HTMLElement>('[role="listbox"]')!
  const activeOption = () => document.querySelector<HTMLElement>('[role="option"][aria-selected="true"]')!
  const firstOption = () => document.querySelector<HTMLElement>('[role="option"]')!
  // 滚动位置取整、选项高度带小数，滚到位后选项边缘与列表边缘可能差不到 1 像素，所以留 1 像素的容差
  const SUBPIXEL = 1
  const visibleInList = (option: HTMLElement) => {
    const box = option.getBoundingClientRect()
    const list = listbox().getBoundingClientRect()
    return box.top >= list.top - SUBPIXEL && box.bottom <= list.bottom + SUBPIXEL
  }

  it('上下键一路按下去，选中项始终在结果列表的可见范围内', async () => {
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    await screen.getByRole('combobox').fill('按钮')
    await expect.element(screen.getByRole('option').first()).toBeInTheDocument()
    expect(listbox().scrollHeight, '前提：结果多到需要滚动，否则这条用例什么也没验证').toBeGreaterThan(listbox().clientHeight)

    await userEvent.keyboard('{ArrowDown}'.repeat(20))
    await expect.poll(() => visibleInList(activeOption())).toBe(true)

    await userEvent.keyboard('{ArrowUp}'.repeat(20))
    await expect.poll(() => visibleInList(activeOption())).toBe(true)
    expect(activeOption()).toBe(firstOption())
  })

  it('改了搜索词，结果列表回到顶部，第一项在可见范围内', async () => {
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    const input = screen.getByRole('combobox')
    await input.fill('按钮')
    await expect.element(screen.getByRole('option').first()).toBeInTheDocument()
    await userEvent.keyboard('{ArrowDown}'.repeat(20))
    await expect.poll(() => listbox().scrollTop).toBeGreaterThan(0)

    await input.fill('按')
    await expect.poll(() => visibleInList(firstOption())).toBe(true)
  })
})
