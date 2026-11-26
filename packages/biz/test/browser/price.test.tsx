import { describe, it, expect, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { Price } from '../../src/price/Price.js'
import { priceExamples } from '../../src/price/price.examples.js'

describe('Price 设计场景及说明交互', () => {
  it.each([['detail', 36], ['card', 20], ['compact', 14], ['cart', 18]] as const)('%s 普通价保持对应行高', async (size, height) => {
    const screen = await render(<Price size={size} value="38.76" unit="/份" />)
    const root = screen.container.querySelector('[data-ddmc-component="Price"]')!
    expect(root.getBoundingClientRect().height).toBe(height)
  })
  it('单/双列活动价的单位与划线价共用基线（Figma 9:1196）', async () => {
    const screen = await render(<Price size="card" value="38.76" unit="/份" layout="inline" originalPrice="40.76" />)
    const root = screen.container.querySelector('[data-ddmc-component="Price"]')!
    const unit = root.querySelector('[data-part="unit"]')!.getBoundingClientRect()
    const origin = root.querySelector('[data-part="original"]')!.getBoundingClientRect()
    expect(root.getBoundingClientRect().height).toBe(20)
    expect(unit.top - root.getBoundingClientRect().top).toBe(6)
    expect(origin.top).toBe(unit.top)
    expect(origin.height).toBe(unit.height)
  })
  it('单列折算单价按 Figma 9:1212 上移 1px，并保留水平间距 2px', async () => {
    const screen = await render(<Price size="card" value="38.76" layout="inline" extra="约￥57.25/500g" extraPlacement="inline" />)
    const root = screen.container.querySelector('[data-ddmc-component="Price"]')!
    const amount = root.querySelector('[data-part="amount"]')!.getBoundingClientRect()
    const extra = root.querySelector('[data-part="extra"]')!.getBoundingClientRect()
    expect(root.getBoundingClientRect().height).toBe(20)
    expect(extra.top - root.getBoundingClientRect().top).toBe(5)
    expect(extra.height).toBe(15)
    expect(extra.left - amount.right).toBe(2)
  })
  it.each([
    ['1294', 35, 'extra-text', 4.5, 'regular', 21],
    ['1321', 35, 'extra-text', 5, 'original', 21],
    ['1333', 20, 'extra-text', 5, 'amount', 0],
    ['1344', 35, 'extra-text', 4.5, 'original', 21],
    ['1358', 36, 'unit', 6, 'member', 20],
    ['1370', 20, 'prefix-text', 5, 'amount', 0],
    ['1378', 20, 'prefix-text', 5, 'original', 6],
    ['1388', 36, 'prefix-text', 5, 'original', 22],
  ] as const)('Figma 9:%s 的文字对齐与分行位置', async (id, height, firstPart, firstTop, secondPart, secondTop) => {
    const example = priceExamples.find(x => x.node === `9:${id}`)!
    const screen = await render(<Price {...example.props} layout={id === '1333' ? 'stacked' : example.props.layout} />)
    const root = screen.container.querySelector('[data-ddmc-component="Price"]')!
    const rect = root.getBoundingClientRect()
    const part = (name: string) => root.querySelector(`[data-part="${name}"]`)!.getBoundingClientRect()
    expect(rect.height).toBe(height)
    expect(part(firstPart).top - rect.top).toBe(firstTop)
    expect(part(secondPart).top - rect.top).toBe(secondTop)
    if (id.startsWith('137') || id === '1388') {
      // macOS 27.2 苹方前导中文略宽（34.73px），允许 1px 字形排版容差
      expect(Math.abs((part('amount').left - rect.left) - 34)).toBeLessThanOrEqual(1)
    }
    if (id === '1358') expect(part('original').top).toBe(part('unit').top)
  })
  it('商详预估说明入口点击触发回调', async () => {
    const onEstimatePress = vi.fn()
    const screen = await render(<Price size="detail" value="38.76" estimate="预估到手" regularPrice="40.76" onEstimatePress={onEstimatePress} />)
    await screen.getByRole('button', { name: '查看预估价格说明' }).click()
    expect(onEstimatePress).toHaveBeenCalledTimes(1)
  })
  it.each([
    ['card', false, 12.2834, 11],
    ['compact', false, 10.0002, 8],
    ['cart', false, 12, 10],
    ['detail', true, 12.4111, 11.1084],
  ] as const)('%s 会员素材保留原生尺寸（预估 %s）', async (size, estimate, width, height) => {
    const screen = await render(<Price size={size} value="36.76" tone="member" estimate={estimate ? '预估到手' : undefined} />)
    const img = screen.container.querySelector('img')!
    if (!img.complete) await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error('会员素材未加载')); })
    expect(img.naturalWidth).toBeGreaterThan(0)
    expect(img.getBoundingClientRect().width).toBeCloseTo(width, 1)
    expect(img.getBoundingClientRect().height).toBeCloseTo(height, 1)
  })
})
