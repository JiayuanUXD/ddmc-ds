import { expect, it } from 'vitest'
import { renderRealPage } from './real-page.js'

it.each([
  ['organic', 53, 179, 328, 'ql-milk'],
  ['all', 9, 179, 372, 'ql-coconut'],
] as const)('品质之爱 %s 使用原稿主图位置和真实素材', async (state, x, y, width, firstId) => {
  const screen = await renderRealPage('quality-love', state, { theme: 'light' })
  const root = screen.container.querySelector<HTMLElement>('[data-ddmc-device]')!
  await Promise.all([...root.querySelectorAll('img')].map(image => image.decode()))
  const product = root.querySelector<HTMLElement>('[data-product-id]')!
  const photo = product.querySelector<HTMLElement>('.quality-product-photo')!
  const viewport = root.getBoundingClientRect()
  const box = photo.getBoundingClientRect()
  expect(product.dataset.productId).toBe(firstId)
  expect([Math.round(box.x - viewport.x), Math.round(box.y - viewport.y), Math.round(box.width)]).toEqual([x, y, width])
  expect([...root.querySelectorAll('img')].every(image => image.naturalWidth > 0)).toBe(true)
  expect(root.querySelectorAll('[data-ddmc-component="HomeIndicator"]')).toHaveLength(1)
})

it('一级、二级主题联动；空分类、加购与上滑折叠均可操作', async () => {
  const screen = await renderRealPage('quality-love', 'organic')
  const root = screen.container
  await screen.getByRole('button', { name: '夏日必买', exact: true }).click()
  expect(root.querySelector('.quality-topic[data-active="true"]')?.textContent).toBe('夏日必买')
  expect(root.querySelector('[data-product-id]')?.getAttribute('data-product-id')).toBe('ql-coconut')
  await screen.getByRole('button', { name: /夏日\s*蔬果/ }).click()
  expect(root.querySelectorAll('[data-product-id]')).toHaveLength(1)
  expect(root.querySelector('[data-product-id]')?.getAttribute('data-product-id')).toBe('ql-grapes')
  await screen.getByRole('button', { name: '立即加购', exact: true }).click()
  expect(root.querySelector('.quality-cart-count')?.textContent).toBe('2')
  expect(root.querySelector('[data-part="quality-cart-action"] [data-ddmc-component="Badge"]')?.textContent).toBe('1')
  await screen.getByRole('button', { name: /轻食\s*沙拉/ }).click()
  expect(root.querySelectorAll('[data-product-id]')).toHaveLength(0)
  expect(root.textContent).toContain('暂无商品')
  await screen.getByRole('button', { name: '有机汇', exact: true }).click()
  const scroller = root.querySelector<HTMLElement>('[data-part="secondary-scroll-content"]')!
  scroller.scrollTop = 200
  await expect.poll(() => root.querySelector('.quality-header')?.getAttribute('data-collapsed')).toBe('true')
  scroller.scrollTop = 0
  await expect.poll(() => root.querySelector('.quality-header')?.getAttribute('data-collapsed')).toBe('false')
})

it('原稿没有暗黑模式，业务楼层在深色宿主保持浅色变量', async () => {
  const screen = await renderRealPage('quality-love', 'organic', { theme: 'dark' })
  for (const selector of ['.quality-feed', '.quality-header']) {
    const element = screen.container.querySelector<HTMLElement>(selector)!
    expect(element.dataset.theme).toBe('light')
    expect(element.dataset.ddmcThemeSupport).toBe('light-only')
  }
  const product = screen.container.querySelector<HTMLElement>('[data-part="quality-product-body"]')!
  expect(getComputedStyle(product).backgroundColor).toBe('rgb(255, 255, 255)')
})

it.each(['organic', 'all'])('页面 %s 同时展示无推荐理由、缺货和已加购商卡', async state => {
  const screen = await renderRealPage('quality-love', state)
  const root = screen.container
  const coconut = root.querySelector<HTMLElement>('[data-product-id="ql-coconut"]')!
  const milk = root.querySelector<HTMLElement>('[data-product-id="ql-milk"]')!
  const oyster = root.querySelector<HTMLElement>('[data-product-id="ql-oyster"]')!
  expect(coconut.querySelector('.quality-reason')).toBeNull()
  expect(milk.querySelector('[data-ddmc-component="Badge"]')?.textContent).toBe('1')
  const soldOut = oyster.querySelector<HTMLButtonElement>('[aria-label="立即加购"]')!
  expect(soldOut.getAttribute('aria-disabled')).toBe('true')
  expect(getComputedStyle(soldOut).backgroundColor).toBe('rgb(204, 204, 204)')
  soldOut.click()
  await expect.poll(() => document.body.textContent).toContain('商品已被抢光了')
  expect(oyster.querySelector('[data-ddmc-component="Badge"]')).toBeNull()
  expect(root.querySelector('.quality-cart-count')?.textContent).toBe('1')
  const add = coconut.querySelector<HTMLButtonElement>('[data-part="quality-cart-action"] button')!
  add.click()
  await expect.poll(() => coconut.querySelector('[data-ddmc-component="Badge"]')?.textContent).toBe('1')
  expect(root.querySelector('.quality-cart-count')?.textContent).toBe('2')
})

it.each(['organic', 'all'])('页面 %s 使用透明悬浮 Home Bar，计数器以可视区最下方商卡和当前列表总数计数', async state => {
  const screen = await renderRealPage('quality-love', state)
  const root = screen.container
  const bar = root.querySelector<HTMLElement>('[data-ddmc-component="HomeIndicator"]')!
  expect(getComputedStyle(bar).backgroundColor).toBe('rgba(0, 0, 0, 0)')
  expect(getComputedStyle(bar).position).toBe('absolute')
  const scroller = root.querySelector<HTMLElement>('[data-part="secondary-scroll-content"]')!
  const cards = [...root.querySelectorAll<HTMLElement>('[data-product-id]')]
  const expected = () => {
    const viewport = scroller.getBoundingClientRect()
    const pinned = root.querySelector<HTMLElement>('.quality-header-fixed')!
    const top = Math.max(viewport.top, pinned.getBoundingClientRect().bottom)
    return cards.findLastIndex(card => {
      const rect = card.getBoundingClientRect()
      return rect.top < viewport.bottom && rect.bottom > top
    }) + 1
  }
  const numerator = () => Number(root.querySelector('.quality-depth > span:first-child')?.textContent)
  expect(root.querySelector('.quality-depth > span:last-child')?.textContent).toBe(String(cards.length))
  await expect.poll(numerator).toBe(expected())
  scroller.scrollTop = scroller.scrollHeight
  await expect.poll(numerator).toBe(cards.length)
})

it('上滑后展示独立搜索入口的比例与样式', async () => {
  const screen = await renderRealPage('quality-love', 'organic')
  const root = screen.container
  const scroller = root.querySelector<HTMLElement>('[data-part="secondary-scroll-content"]')!
  scroller.scrollTop = 200
  await expect.poll(() => root.querySelector('.quality-header')?.getAttribute('data-collapsed')).toBe('true')
  const search = root.querySelector<HTMLElement>('.quality-compact-search')!
  expect(search.textContent).toContain('搜索品质好商品')
  expect(Math.round(search.getBoundingClientRect().width)).toBe(300)
  expect(Math.round(search.getBoundingClientRect().height)).toBe(32)
  const submit = search.querySelector<HTMLElement>('.quality-search-submit')!
  expect(getComputedStyle(submit).color).toBe('rgb(255, 255, 255)')
  expect(getComputedStyle(submit).backgroundColor).toBe('rgb(33, 143, 71)')
  expect(root.querySelector('.quality-title')).toBeNull()
  expect(search.tagName).toBe('SPAN')
})

it('首屏头图和品牌标题随页面上滑，一级Tab碰到状态栏底部时切换', async () => {
  const screen = await renderRealPage('quality-love', 'organic')
  const root = screen.container
  const scroller = root.querySelector<HTMLElement>('[data-part="secondary-scroll-content"]')!
  const initial = root.querySelector<HTMLElement>('.quality-header[data-collapsed="false"]')!
  const topics = initial.querySelector<HTMLElement>('.quality-topics')!
  const status = root.querySelector<HTMLElement>('.quality-header-fixed [data-ddmc-component="StatusBar"]')!
  const threshold = topics.getBoundingClientRect().top - status.getBoundingClientRect().bottom
  const titleTop = initial.querySelector('.quality-title')!.getBoundingClientRect().top
  const fixed = root.querySelector<HTMLElement>('.quality-header-fixed')!
  const actions = ['.quality-nav-action:first-child', '.quality-search', '.quality-nav-action:last-child'].map(selector => fixed.querySelector<HTMLElement>(selector)!)
  const positions = actions.map(action => action.getBoundingClientRect().top)
  scroller.scrollTop = threshold - 1
  scroller.dispatchEvent(new Event('scroll'))
  await expect.poll(() => initial.querySelector('.quality-title')!.getBoundingClientRect().top).toBeCloseTo(titleTop - threshold + 1)
  expect(root.querySelector('.quality-header')?.getAttribute('data-collapsed')).toBe('false')
  expect(actions.map(action => action.getBoundingClientRect().top)).toEqual(positions)
  scroller.scrollTop = threshold
  scroller.dispatchEvent(new Event('scroll'))
  await expect.poll(() => root.querySelector('.quality-header')?.getAttribute('data-collapsed')).toBe('true')
  expect(scroller.scrollTop).toBe(threshold)
  scroller.scrollTop = threshold - 1
  scroller.dispatchEvent(new Event('scroll'))
  await expect.poll(() => root.querySelector('.quality-header')?.getAttribute('data-collapsed')).toBe('false')
})
