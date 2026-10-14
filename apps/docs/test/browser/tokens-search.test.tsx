// 设计变量的查找（设计负责人 2026-10-14「去掉组件页面内的搜索」，附图是「设计变量 · 颜色」页标题右边的搜索框）：
// 设计变量页不再有页内搜索框（原来阶段 2 任务 7 需求 3 加在标题旁边，输入后正文换成跨类别的结果），查找统一走顶部的全站搜索（⌘K），
// 它的「设计变量」分组按路径、中文名、取值都能找到。页内搜索能按浅色、深色两个取值找（页面上两个都写着），全站搜索原来只收浅色取值，
// 这次把夜间取值不同的那个也加进设计变量条目的可搜索文字里（只加取值，分组与排序规则不变），去掉页内搜索后不丢这项能力。
// 原来这里的用例（页内搜索的跨类别结果、清空恢复、无结果提示）随页内搜索一起删掉；按中文名、路径的查找由 search.test.tsx 与
// test/search-core.test.ts 覆盖，这里只补按取值的。
import { MemoryRouter, useLocation } from 'react-router'
import { describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'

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

/** 搜索弹窗「设计变量」分组里每个选项的副标题（设计变量路径） */
const tokenOptionPaths = () =>
  [...document.querySelectorAll('[role="group"][aria-label="设计变量"] [role="option"] .docs-search-subtitle')].map((node) => node.textContent)

describe('设计变量页：没有页内搜索', () => {
  it.each(['color', 'typography', 'motion'])('/tokens/%s：标题旁边没有搜索框，正文里没有输入框；标题下照常是导语与这个类别的内容', async (category) => {
    const screen = await renderAt(`/tokens/${category}`)
    await expect.element(screen.getByRole('heading', { level: 1, name: /^设计变量 · / })).toBeInTheDocument()
    const article = document.querySelector('[data-docs-article]')!
    expect(article.querySelectorAll('input'), '正文里没有输入框').toHaveLength(0)
    expect(screen.container.textContent).not.toContain('按路径、中文名或取值搜索全部设计变量')
    const header = article.querySelector('header')!
    expect([...header.querySelectorAll('h1, p')].map((node) => node.tagName), '标题区只有标题与导语').toEqual(['H1', 'P'])
    expect(header.querySelector('label'), '标题区没有「搜索」标签').toBeNull()
  })
})

describe('全站搜索按取值找设计变量', () => {
  it('输入 #515151：找到浅色取值是它的 color.neutral.675，也找到夜间取值是它的 color.border.divider、color.border.subtle', async () => {
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    await screen.getByRole('combobox').fill('#515151')
    await expect.element(screen.getByRole('group', { name: '设计变量' })).toBeInTheDocument()
    const paths = tokenOptionPaths()
    for (const path of ['color.neutral.675', 'color.border.divider', 'color.border.subtle']) expect(paths, path).toContain(path)
  })

  it('输入 16px：找到取值是 16px 的设计变量（dimension.16、space.16）', async () => {
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    await screen.getByRole('combobox').fill('16px')
    await expect.element(screen.getByRole('group', { name: '设计变量' })).toBeInTheDocument()
    const paths = tokenOptionPaths()
    for (const path of ['dimension.16', 'space.16']) expect(paths, path).toContain(path)
  })

  it('按夜间取值找到的条目，选中后跳到它所在类别页的锚点', async () => {
    const screen = await renderAt('/components/Button')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    await screen.getByRole('combobox').fill('#515151')
    const option = screen.getByRole('option').filter({ hasText: 'color.border.divider' })
    await expect.element(option).toBeInTheDocument()
    await option.click()
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/tokens/color#token-color.border.divider')
  })
})
