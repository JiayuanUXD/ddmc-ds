import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { DividerTitle } from '../../src/divider-title/DividerTitle.js'
import { ModuleTitle } from '../../src/module-title/ModuleTitle.js'

describe('DividerTitle 渲染与交互', () => {
  it('默认渲染「猜你喜欢」文本', async () => {
    const screen = await render(<DividerTitle />)
    expect(screen.container.textContent).toContain('猜你喜欢')
  })

  it('支持自定义标题文本', async () => {
    const screen = await render(<DividerTitle text="为你推荐" />)
    expect(screen.container.textContent).toContain('为你推荐')
  })

  it('渲染两侧菱形点与分隔细线', async () => {
    const screen = await render(<DividerTitle text="精品推荐" />)
    const diamonds = screen.container.querySelectorAll('[data-part="菱形"]')
    const lines = screen.container.querySelectorAll('[data-part="线"]')
    expect(diamonds.length).toBe(2)
    expect(lines.length).toBe(2)
  })

  it('传入 onPress 时作为按钮可点击并触发回调（符合规范对象形式入参）', async () => {
    const onPress = vi.fn()
    const screen = await render(<DividerTitle text="热卖榜单" onPress={onPress} />)
    await screen.getByRole('button').click()
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(onPress).toHaveBeenCalledWith({ text: '热卖榜单' })
  })

  it('传入 onPress 时支持键盘 Tab 聚焦与 Enter 触发', async () => {
    const onPress = vi.fn()
    await render(<DividerTitle text="热卖榜单" onPress={onPress} />)
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('未传 onPress 时不渲染为 button，不进入焦点顺序（P1-R11）', async () => {
    const screen = await render(<DividerTitle text="猜你喜欢" />)
    expect(screen.container.querySelector('button')).toBeNull()
  })

  it('紧凑尺寸：整行高 18，仍有两个菱形和两条细线', async () => {
    const screen = await render(<DividerTitle text="猜你喜欢" size="compact" />)
    expect(screen.container.querySelectorAll('[data-part="菱形"]').length).toBe(2)
    expect(screen.container.querySelectorAll('[data-part="线"]').length).toBe(2)
    const row = screen.container.querySelector('[data-ddmc-component] > *') as HTMLElement
    expect(row.getBoundingClientRect().height).toBe(18)
  })

  it('默认尺寸整行高仍是 36', async () => {
    const screen = await render(<DividerTitle text="猜你喜欢" />)
    const row = screen.container.querySelector('[data-ddmc-component] > *') as HTMLElement
    expect(row.getBoundingClientRect().height).toBe(36)
  })
})

describe('ModuleTitle 渲染与交互', () => {
  it('今日疯抢变体渲染 4 个字形与 1 个火焰装饰', async () => {
    const screen = await render(<ModuleTitle variant="today-frenzy" />)
    const images = screen.container.querySelectorAll('img')
    expect(images.length).toBe(5)
  })

  it('传入 onPress 时作为按钮可点击并触发回调', async () => {
    const onPress = vi.fn()
    const screen = await render(<ModuleTitle variant="today-frenzy" onPress={onPress} />)
    await screen.getByRole('button').click()
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(onPress).toHaveBeenCalledWith({ variant: 'today-frenzy' })
  })

  it('传入 onPress 时支持键盘 Tab 聚焦与 Enter 触发（I1）', async () => {
    const onPress = vi.fn()
    await render(<ModuleTitle variant="today-frenzy" onPress={onPress} />)
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(onPress).toHaveBeenCalledWith({ variant: 'today-frenzy' })
  })

  it('未传 onPress 时不渲染为 button', async () => {
    const screen = await render(<ModuleTitle variant="today-frenzy" />)
    expect(screen.container.querySelector('button')).toBeNull()
  })
})

// 接手 T4 修复轮 1（评审 M-7）：绑定 onPress 后 ModuleTitle 渲染成 <button>，里面只有 aria-hidden 的字形图片，原来没有可访问名称——
// 读屏读不出这是哪个标题，测试也只能按 role 找（上面两条用的是不带名称的 getByRole('button')）。名称取「今日疯抢」：设计稿「模块标题」
// 的今日疯抢变体（Figma AJikPirZmrpaP59L6Gqhnn 10145:19273）由 4 个字形图片拼的就是这四个字，契约变体中文名也是「今日疯抢」（module-title.contract.ts:27）。
describe('ModuleTitle 绑定 onPress 后的按钮有可访问名称（接手 T4 修复轮 1）', () => {
  it('按 role + 名称「今日疯抢」找得到，点击触发 onPress({ variant })', async () => {
    const onPress = vi.fn()
    const screen = await render(<ModuleTitle variant="today-frenzy" onPress={onPress} />)
    await screen.getByRole('button', { name: '今日疯抢' }).click()
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(onPress).toHaveBeenCalledWith({ variant: 'today-frenzy' })
  })
})
