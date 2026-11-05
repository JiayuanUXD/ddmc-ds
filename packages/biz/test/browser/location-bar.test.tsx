import { describe, it, expect, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { LocationBar } from '../../src/location-bar/LocationBar.js'
describe('LocationBar 交互', () => {
  // fix round 1（P3-R19）：地址按钮不再有覆盖用的静态 aria-label="查看收货地址"，无障碍名称改
  // 从可见内容（视觉隐藏的"收货地址："前缀 + 地址文案 + 站点文案）算出——按正则匹配地址文案，
  // 断言"名称包含地址"，不依赖具体拼接出的完整字符串（浏览器合并空白的方式不是这里要测的东西）。
  const ADDRESS_NAME = /张建创业工坊/
  // Track C（fix-wave.md）：address/site 改为必填 prop 后，测试不能再靠不传参数借用组件默认值——
  // 这两个常量就是原来那对默认值，显式传给下面每一个 <LocationBar>，画面/断言与改之前完全一致。
  const ADDRESS = '张建创业工坊'
  const SITE = '唐镇站'

  it('点击地址区域触发 onAddressPress', async () => {
    const onAddressPress = vi.fn()
    const screen = await render(<LocationBar address={ADDRESS} site={SITE} onAddressPress={onAddressPress} />)
    await screen.getByRole('button', { name: ADDRESS_NAME }).click()
    expect(onAddressPress).toHaveBeenCalledTimes(1)
  })

  it('聚焦地址区域后按 Enter 触发 onAddressPress（原生 button 天生可聚焦、可键盘激活）', async () => {
    const onAddressPress = vi.fn()
    const screen = await render(<LocationBar address={ADDRESS} site={SITE} onAddressPress={onAddressPress} />)
    ;(screen.getByRole('button', { name: ADDRESS_NAME }).element() as HTMLElement).focus()
    await userEvent.keyboard('{Enter}')
    expect(onAddressPress).toHaveBeenCalledTimes(1)
  })

  it('无障碍名称包含可见地址文案（WCAG 2.5.3 label-in-name）', async () => {
    const screen = await render(<LocationBar address={ADDRESS} site={SITE} onAddressPress={() => {}} />)
    const name = screen.getByRole('button', { name: ADDRESS_NAME }).element().getAttribute('aria-label')
    // 不应该再有单独的 aria-label 覆盖；这里再次确认属性本身缺席，名称完全来自内容
    expect(name).toBeNull()
  })

  it('没有 onAddressPress 时地址区域不是按钮，也不能被聚焦', async () => {
    const screen = await render(<LocationBar address={ADDRESS} site={SITE} />)
    await expect.element(screen.getByRole('button', { name: ADDRESS_NAME })).not.toBeInTheDocument()
    const icon = screen.container.querySelector('[data-ddmc-component="Icon"]') as HTMLElement
    const holder = icon.parentElement as HTMLElement
    holder.focus()
    expect(document.activeElement).not.toBe(holder)
  })

  it('购物车地址显示配送前缀，点击与首页共用回调', async () => {
    const onAddressPress = vi.fn()
    const screen = await render(<LocationBar variant="cart" address={ADDRESS} onAddressPress={onAddressPress} />)
    await screen.getByRole('button', { name: /配送至/ }).click()
    expect(onAddressPress).toHaveBeenCalledTimes(1)
  })
})
