import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { IngredientBadge } from '../../src/ingredient-badge/IngredientBadge.js'
import { MemberBadge } from '../../src/member-badge/MemberBadge.js'

describe('IngredientBadge 交互与渲染', () => {
  it('默认渲染「配料干净」文字与箭头', async () => {
    const screen = await render(<IngredientBadge />)
    expect(screen.container.textContent).toContain('配料干净')
  })

  it('支持自定义认证文字', async () => {
    const screen = await render(<IngredientBadge label="有机认证" />)
    expect(screen.container.textContent).toContain('有机认证')
  })

  it('传入 onPress 时作为按钮可点击并触发回调', async () => {
    const onPress = vi.fn()
    const screen = await render(<IngredientBadge label="清洁标签" onPress={onPress} />)
    await screen.getByRole('button').click()
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('传入 onPress 时支持键盘 Tab 聚焦与 Enter 触发', async () => {
    const onPress = vi.fn()
    await render(<IngredientBadge label="配料干净" onPress={onPress} />)
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('未传 onPress 时不渲染为 button，不进入焦点顺序（P1-R11）', async () => {
    const screen = await render(<IngredientBadge label="配料干净" />)
    expect(screen.container.querySelector('button')).toBeNull()
  })

  it('视觉样式精准还原（C2）：上内边距 4px、右箭头缩放', async () => {
    const screen = await render(<IngredientBadge label="配料干净" />)
    const pressable = screen.container.firstElementChild?.firstElementChild as HTMLElement
    expect(pressable).not.toBeNull()
    const style = window.getComputedStyle(pressable)
    expect(style.paddingTop).toBe('4px')

    const iconWrapper = pressable.querySelector('span[style*="scale(0.8333)"]') as HTMLElement
    expect(iconWrapper).not.toBeNull()
    expect(iconWrapper.style.transform).toContain('scale(0.8333)')
  })
})

describe('MemberBadge 交互与渲染', () => {
  it('正确拆分年限数字与单位（3年）', async () => {
    const screen = await render(<MemberBadge level="3年" />)
    expect(screen.container.textContent).toContain('3')
    expect(screen.container.textContent).toContain('年')
  })

  it('传入 onPress 时作为按钮可点击并触发回调', async () => {
    const onPress = vi.fn()
    const screen = await render(<MemberBadge level="5年" onPress={onPress} />)
    await screen.getByRole('button').click()
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('传入 onPress 时支持键盘 Tab 聚焦与 Enter 触发（I1）', async () => {
    const onPress = vi.fn()
    await render(<MemberBadge level="3年" onPress={onPress} />)
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('纯文本等级（如绿卡）正确渲染', async () => {
    const screen = await render(<MemberBadge level="绿卡" />)
    expect(screen.container.textContent).toContain('绿卡')
  })
})
