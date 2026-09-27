import { describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { badgeDemos } from '../../src/badge/index.js'
import { Button } from '../../src/button/Button.js'
import { buttonDemos } from '../../src/button/index.js'
import { CartButton } from '../../src/cart-button/CartButton.js'
import { cartButtonDemos } from '../../src/cart-button/index.js'
import { cellDemos } from '../../src/cell/index.js'
import { homeIndicatorDemos } from '../../src/home-indicator/index.js'
import { iconDemos } from '../../src/icon/index.js'
import { navBarDemos } from '../../src/nav-bar/index.js'
import { Pressable } from '../../src/pressable/Pressable.js'
import { pressableDemos } from '../../src/pressable/index.js'
import { squircleDemos } from '../../src/squircle/index.js'
import { statusBarDemos } from '../../src/status-bar/index.js'
import { tagDemos } from '../../src/tag/index.js'
import { titleTagDemos } from '../../src/title-tag/index.js'
import type { Demo } from '../../src/contract/index.js'

describe('Button 交互', () => {
  it('点击触发 onPress', async () => {
    const onPress = vi.fn()
    const screen = await render(<Button onPress={onPress}>去结算</Button>)
    await screen.getByRole('button', { name: '去结算' }).click()
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('disabled 时点击不触发 onPress', async () => {
    const onPress = vi.fn()
    const screen = await render(
      <Button disabled onPress={onPress}>
        去结算
      </Button>,
    )
    // force：绕过 Playwright 的可操作性检查，直接派发点击——验证浏览器对原生 disabled 按钮
    // 本身就不派发 click 事件（而不仅仅是测试工具跳过了点击）
    await screen.getByRole('button', { name: '去结算' }).click({ force: true })
    expect(onPress).not.toHaveBeenCalled()
  })
})

describe('Pressable 交互', () => {
  it('点击触发 onPress', async () => {
    const onPress = vi.fn()
    const screen = await render(<Pressable onPress={onPress}>去看看</Pressable>)
    await screen.getByRole('button', { name: '去看看' }).click()
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('聚焦后按 Enter 触发 onPress（原生 button 天生可聚焦、可键盘激活，不需要自定义按键处理）', async () => {
    const onPress = vi.fn()
    const screen = await render(<Pressable onPress={onPress}>去看看</Pressable>)
    ;(screen.getByRole('button', { name: '去看看' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{Enter}')
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('聚焦后按 Space 触发 onPress', async () => {
    const onPress = vi.fn()
    const screen = await render(<Pressable onPress={onPress}>去看看</Pressable>)
    ;(screen.getByRole('button', { name: '去看看' }).element() as HTMLElement).focus()
    await userEvent.keyboard(' ')
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('disabled 时点击不触发 onPress', async () => {
    const onPress = vi.fn()
    const screen = await render(
      <Pressable disabled onPress={onPress}>
        去看看
      </Pressable>,
    )
    await screen.getByRole('button', { name: '去看看' }).click({ force: true })
    expect(onPress).not.toHaveBeenCalled()
  })
})

describe('CartButton 交互', () => {
  it('点击触发 onPress（默认态：加入购物车）', async () => {
    const onPress = vi.fn()
    const screen = await render(<CartButton onPress={onPress} />)
    await screen.getByRole('button', { name: '加入购物车' }).click()
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('聚焦后按 Enter 触发 onPress（原生 button 天生可聚焦、可键盘激活）', async () => {
    const onPress = vi.fn()
    const screen = await render(<CartButton onPress={onPress} />)
    ;(screen.getByRole('button', { name: '加入购物车' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{Enter}')
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('聚焦后按 Space 触发 onPress', async () => {
    const onPress = vi.fn()
    const screen = await render(<CartButton onPress={onPress} />)
    ;(screen.getByRole('button', { name: '加入购物车' }).element() as HTMLElement).focus()
    await userEvent.keyboard(' ')
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('state="disabled" 时点击不触发 onPress（原生 disabled 按钮本身就不派发 click）', async () => {
    const onPress = vi.fn()
    const screen = await render(<CartButton state="disabled" onPress={onPress} />)
    // force：绕过 Playwright 的可操作性检查，直接派发点击——验证浏览器对原生 disabled 按钮
    // 本身就不派发 click 事件（而不仅仅是测试工具跳过了点击）
    await screen.getByRole('button', { name: '加入购物车' }).click({ force: true })
    expect(onPress).not.toHaveBeenCalled()
  })

  it('state="out-of-stock" 时仍然可点击（订阅到货提醒，不是禁用），无障碍名称变为"到货提醒"', async () => {
    const onPress = vi.fn()
    const screen = await render(<CartButton state="out-of-stock" onPress={onPress} />)
    await screen.getByRole('button', { name: '到货提醒' }).click()
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('aria-label 可覆盖默认的无障碍名称', async () => {
    const onPress = vi.fn()
    const screen = await render(<CartButton aria-label="加购到我的收藏夹" onPress={onPress} />)
    await screen.getByRole('button', { name: '加购到我的收藏夹' }).click()
    expect(onPress).toHaveBeenCalledTimes(1)
  })
})

const demoSets: Array<[string, Demo[]]> = [
  ['button', buttonDemos],
  ['pressable', pressableDemos],
  ['tag', tagDemos],
  ['title-tag', titleTagDemos],
  ['cell', cellDemos],
  ['nav-bar', navBarDemos],
  ['status-bar', statusBarDemos],
  ['home-indicator', homeIndicatorDemos],
  ['icon', iconDemos],
  ['squircle', squircleDemos],
  ['badge', badgeDemos],
  ['cart-button', cartButtonDemos],
]

// final-fix E3（架构方案 §5.5「每个示例自动截图」）：以前只截每个契约的第一个示例，现在遍历每个
// 契约的每一个示例——新增示例、以后新增契约都会自动被纳入截图基准，不需要再手动往数组里加一行。
// Icon、Squircle 之前完全没有基准图（不在旧的手写数组里），这里一并补上。
describe('组件示例截图基准（375 宽视口，每个契约的每个示例）', () => {
  for (const [kebabName, demos] of demoSets) {
    for (const demo of demos) {
      it(`${kebabName}：${demo.name}`, async () => {
        await page.viewport(375, 812)
        const screen = await render(<>{demo.render()}</>)
        await expect.element(screen.locator).toMatchScreenshot(`${kebabName}-${demo.name}`)
      })
    }
  }
})
