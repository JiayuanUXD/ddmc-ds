// 接手 T4（评审 I6）：一级页骨架的 tabChange 以前只有类型测试（test/block-context-types.test.ts 的 typedTemplateHandlerChecks），
// 没有一条测试真的点过底部 TabBar。这里渲染 templates.primary（activeTab: 'cart'），ctx.handler 只对 tabChange 返回 spy：
// 点「分类」→ 恰好调用一次、载荷 { key: 'category' }；键盘聚焦「分类」按 Enter → 同样；不绑 tabChange 时点击不抛错。
// 真实页面里点了之后 tab 真的切换（页面变量 activeTab 跟着变）的测试在 packages/page/test/browser/tab-change.test.tsx
// （blocks 不能依赖 @ddmc-ds/page）。
import { values } from '@ddmc-ds/tokens'
import { describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { templates } from '../../src/index.js'
import type { TemplateContext } from '../../src/index.js'

// 参考机型（layout.screen；设计负责人 2026-09-30 决定 D-7 起为 390×844）：视口一律从设计变量取，不写死数字（守卫：tools/structure/test/device-viewport.test.ts）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

async function renderPrimary(ctx: TemplateContext) {
  await page.viewport(DEVICE.width, DEVICE.height)
  const props = templates.primary!.props.parse({ activeTab: 'cart' })
  return render(<>{templates.primary!.render(props, {}, ctx)}</>)
}

describe('PrimaryTemplate：底部 TabBar 的 tabChange', () => {
  it('点「分类」：tabChange 恰好被调用一次，载荷 { key: "category", page: "category" }（整体评审 I-1：载荷带目标页面）', async () => {
    const onTabChange = vi.fn()
    const screen = await renderPrimary({ handler: ((event: string) => (event === 'tabChange' ? onTabChange : undefined)) as TemplateContext['handler'] })
    await screen.getByRole('tab', { name: '分类' }).click()
    expect(onTabChange).toHaveBeenCalledTimes(1)
    expect(onTabChange).toHaveBeenCalledWith({ key: 'category', page: 'category' })
  })

  it('键盘：聚焦「分类」按 Enter，同样恰好调用一次、载荷 { key: "category", page: "category" }', async () => {
    const onTabChange = vi.fn()
    const screen = await renderPrimary({ handler: ((event: string) => (event === 'tabChange' ? onTabChange : undefined)) as TemplateContext['handler'] })
    const tab = screen.getByRole('tab', { name: '分类' }).element() as HTMLElement
    tab.focus()
    expect(document.activeElement).toBe(tab)
    await userEvent.keyboard('{Enter}')
    expect(onTabChange).toHaveBeenCalledTimes(1)
    expect(onTabChange).toHaveBeenCalledWith({ key: 'category', page: 'category' })
  })

  it('每个 Tab 的载荷 page：首页 home、分类 category、购物车 cart、我的 profile（与 content/pages 的页面 id 一致），「吃什么」没有页面写中文页名', async () => {
    const onTabChange = vi.fn()
    const screen = await renderPrimary({ handler: ((event: string) => (event === 'tabChange' ? onTabChange : undefined)) as TemplateContext['handler'] })
    for (const name of ['首页', '分类', '吃什么', '我的']) await screen.getByRole('tab', { name }).click()
    expect(onTabChange.mock.calls.map((c) => c[0])).toEqual([
      { key: 'home', page: 'home' },
      { key: 'category', page: 'category' },
      { key: 'eat', page: '吃什么' },
      { key: 'mine', page: 'profile' },
    ])
  })

  // 设计负责人 2026-10-27：五个一级页底部导航统一用精确复刻图标（首页/分类/吃什么/购物车/我的），
  // 中间不再渲染 AI 广告位。每个标准 tab 的图标容器都会挂两套图层（选中/未选中，切换动画用）。
  it('底部导航五个 tab 都走精确复刻 iconAsset：每个 tab 都有切换动画容器，不再有 AI 广告位', async () => {
    const screen = await renderPrimary({ handler: (() => undefined) as TemplateContext['handler'] })
    const tabs = [...screen.container.querySelectorAll<HTMLElement>('[role="tab"]')]
    expect(tabs.map((tab) => tab.textContent)).toEqual(['首页', '分类', '吃什么', '购物车', '我的'])
    for (const tab of tabs) {
      expect(tab.querySelectorAll('.tab-bar-icon-swap')).toHaveLength(1)
      expect(tab.querySelectorAll('.tab-bar-icon-swap__layer')).toHaveLength(2)
    }
  })

  it('点当前已选中的 Tab（activeTab: cart 时点「购物车」）不发 tabChange——已经在这一页，不提示跳转', async () => {
    const onTabChange = vi.fn()
    const screen = await renderPrimary({ handler: ((event: string) => (event === 'tabChange' ? onTabChange : undefined)) as TemplateContext['handler'] })
    await screen.getByRole('tab', { name: '购物车' }).click()
    expect(onTabChange).not.toHaveBeenCalled()
  })

  it('不绑 tabChange 时点击不抛错（handler 返回 undefined，TabBar 收到的 onChange 也是 undefined）', async () => {
    const screen = await renderPrimary({ handler: (() => undefined) as TemplateContext['handler'] })
    await expect(screen.getByRole('tab', { name: '分类' }).click()).resolves.toBeUndefined()
    // 受控的 activeTab 没有人改，选中项仍是「购物车」
    expect(screen.getByRole('tab', { name: '购物车' }).element().getAttribute('aria-selected')).toBe('true')
  })
})
