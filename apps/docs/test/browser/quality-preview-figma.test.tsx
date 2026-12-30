import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { PreviewComponent } from '../../src/preview/PreviewComponent.js'

async function preview(name: string, demo: string, selector: string) {
  const screen = await render(
    <MemoryRouter initialEntries={[`/?kind=component&name=${name}&demo=${demo}`]}>
      <PreviewComponent />
    </MemoryRouter>,
  )
  const elements = screen.container.querySelectorAll<HTMLElement>(selector)
  expect(elements).toHaveLength(1)
  expect(screen.container.querySelectorAll('button')).toHaveLength(0)
  expect(screen.container.querySelector('.quality-header, .quality-feed')).toBeNull()
  await document.fonts.ready
  await Promise.all([...screen.container.querySelectorAll('img')].map(image => image.decode()))
  return elements[0]!
}

function size(element: HTMLElement) {
  const { width, height } = element.getBoundingClientRect()
  return [Math.round(width), Math.round(height)]
}

// 文字胶囊按内容自然撑宽，macOS 字体度量会产生 1px 的取整差异。
// 仅文案自适应宽度允许这一像素差；固定尺寸、高度、排版和截图仍分别严格校验。
function expectTextSized(element: HTMLElement, width: number, height: number) {
  const [actualWidth, actualHeight] = size(element)
  expect(Math.abs(actualWidth! - width)).toBeLessThanOrEqual(1)
  expect(actualHeight).toBe(height)
}

// Figma 品质之爱2026：1338:2128、1308:2057、15:407、15:409。
it.each([
  ['default', 66, 78, 'rgb(77, 77, 77)', '500'],
  ['unselected', 54, 60, 'rgb(77, 77, 77)', '500'],
  ['collapsed', 60, 30, 'rgb(0, 102, 0)', '500'],
  ['collapsed-unselected', 60, 30, 'rgb(255, 255, 255)', '400'],
] as const)('一级导航独立预览 %s', async (demo, width, height, color, weight) => {
  const tab = await preview('QualityChannelHeader', demo, '.quality-topic')
  if (demo.startsWith('collapsed')) expectTextSized(tab, width, height)
  else expect(size(tab)).toEqual([width, height])
  const backdrop = demo === 'collapsed-unselected' ? 'rgb(13, 82, 52)' : demo === 'collapsed' ? 'rgb(245, 245, 245)' : 'rgba(0, 0, 0, 0)'
  expect(getComputedStyle(tab.parentElement!).backgroundColor).toBe(backdrop)
  const label = getComputedStyle(tab.querySelector('.quality-topic-label')!)
  expect(label.color).toBe(color)
  expect(label.fontWeight).toBe(weight)
  expect(label.lineHeight).toBe('16px')
})

// Figma 品质之爱2026：1338:2213、1338:2214。
it.each([
  ['default', '叮咚\n必买', 'rgb(154, 255, 60)', '500', true],
  ['unselected', '夏日\n蔬果', 'rgb(255, 255, 255)', '400', false],
] as const)('二级分类独立预览 %s', async (demo, text, color, weight, selected) => {
  const tab = await preview('QualityChannelFeed', demo, '.quality-category')
  expect(tab.textContent).toBe(text)
  expect(getComputedStyle(tab.parentElement!).backgroundColor).toBe('rgb(13, 82, 52)')
  expect(size(tab)).toEqual([50, 48])
  const style = getComputedStyle(tab)
  expect(style.color).toBe(color)
  expect(style.fontSize).toBe('12px')
  expect(style.fontWeight).toBe(weight)
  expect(style.lineHeight).toBe('14px')
  expect(style.backgroundColor).toBe(selected ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0)')
  const marker = getComputedStyle(tab, '::before')
  if (selected) {
    expect([marker.width, marker.height, marker.backgroundColor]).toEqual(['2px', '28px', color])
  } else {
    expect(marker.content).toBe('none')
  }
})

it.each([
  ['banner', '.quality-banner', 331, 64],
  ['depth', '.quality-depth', 44, 44],
] as const)('商品流独立预览 %s', async (demo, selector, width, height) => {
  const element = await preview('QualityChannelFeed', demo, selector)
  expect(size(element)).toEqual([width, height])
  expect(getComputedStyle(element.closest('.quality-feed-preview')!).backgroundColor).toBe('rgba(0, 0, 0, 0)')
  if (demo === 'depth') {
    expect(getComputedStyle(element).backgroundColor).toBe('rgba(255, 255, 255, 0.93)')
    const divider = element.querySelector<HTMLElement>('.quality-depth-divider')!
    expect(size(divider)).toEqual([24, 1])
    const top = element.getBoundingClientRect().top
    expect(Math.round(element.firstElementChild!.getBoundingClientRect().top - top)).toBe(6)
    expect(Math.round(element.lastElementChild!.getBoundingClientRect().top - top)).toBe(24)
  }
})

// 基础商卡预览只包括必选模块；推荐理由、口碑气泡与菜谱分别验证尺寸及样式。
it('基础商卡随父容器自然适配，无宽度配置控件', async () => {
  const card = await preview('QualityProductCard', 'default', '.quality-product-card')
  expect(document.querySelector('select')).toBeNull()
  const container = card.parentElement!
  expect(container.parentElement?.classList.contains('bg-page')).toBe(true)
  const photo = card.querySelector<HTMLElement>('.quality-product-photo')!
  const image = photo.querySelector('img')!
  const source = image.getAttribute('src')
  expect(size(card)).toEqual([372, 340])
  for (const [width, height, photoHeight] of [[328, 315, 185], [372, 340, 210]] as const) {
    container.style.width = `${width}px`
    expect(size(card)).toEqual([width, height])
    expect(size(photo)).toEqual([width, photoHeight])
    expect(image.getAttribute('src')).toBe(source)
    expect(document.querySelectorAll('.quality-product-card')).toHaveLength(1)
    expect(card.querySelector('.quality-reason')).not.toBeNull()
    expect(card.textContent).toContain('立即加购')
    expect(card.querySelector('.quality-review, .quality-recipe')).toBeNull()
  }
})

it('推荐理由在同一示例中列出三种主色', async () => {
  const panel = await preview('QualityProductCard', 'recommendation', '[data-ddmc-component="QualityProductCard"]')
  expect(panel.querySelector('select')).toBeNull()
  expect(panel.querySelectorAll('.quality-reason')).toHaveLength(3)
  const ctx = document.createElement('canvas').getContext('2d')!
  for (const [tone, main, color] of [
    ['green', '#9aff3c', [31, 51, 12]],
    ['cyan', '#44ffff', [14, 51, 51]],
    ['yellow', '#ffff67', [51, 51, 21]],
  ] as const) {
    const reason = panel.querySelector<HTMLElement>(`.quality-reason[data-main-color='${tone}']`)!
    expect(size(reason)).toEqual([310, 60])
    expect(reason.dataset.mainColor).toBe(tone)
    const style = getComputedStyle(reason)
    const highlight = getComputedStyle(reason.querySelector('.quality-highlight')!)
    expect(style.getPropertyValue('--quality-reason-main-color').trim().toLowerCase()).toBe(main)
    ctx.fillStyle = highlight.color
    ctx.fillRect(0, 0, 1, 1)
    expect(Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3)).toEqual(color)
    expect(style.backgroundColor).toBe('rgb(255, 255, 255)')
    expect(style.backgroundImage).toContain('/ 0.09')
    expect(style.backgroundImage).toContain('/ 0.03')
    ctx.fillStyle = main
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
    expect(highlight.backgroundImage).toContain(`rgb(${r}, ${g}, ${b})`)

  }
  expect(document.querySelector('.quality-product-card, .quality-review, .quality-recipe')).toBeNull()
})

// UI kit 842:1399：独立气泡展示其真实尺寸，页面负责与商品图组合。
it('独立口碑气泡一次列出七种样式，文案随限宽自然换行', async () => {
  const panel = await preview('QualityProductCard', 'bubble', '[data-ddmc-component="QualityProductCard"]')
  const bubbles = [...panel.querySelectorAll<HTMLElement>('.quality-review')]
  expect(panel.querySelector('select')).toBeNull()
  expect(panel.textContent).toContain('气泡最大宽度 188px')
  expect(bubbles).toHaveLength(7)
  const styles = [
    ['comment', false, 22],
    ['comment', true, 34],
    ['aiComment', false, 20],
    ['aiComment', true, 34],
    ['approval', false, 20],
    ['purchase', false, 20],
    ['trending', false, 20],
  ] as const
  for (const [index, [kind, wrapped, height]] of styles.entries()) {
    const bubble = bubbles[index]!
    expect(bubble.dataset.kind).toBe(kind)
    await expect.poll(() => bubble.dataset.wrapped).toBe(String(wrapped))
    const [width, actualHeight] = size(bubble)
    expect(actualHeight).toBe(height)
    if (wrapped) expect(width).toBe(188)
    else expect(width).toBeLessThan(188)
    const text = bubble.querySelector<HTMLElement>('.quality-review-text')!
    const copy = text.querySelector<HTMLElement>('[data-part="quality-review-copy"]')!
    expect(text.offsetHeight / parseFloat(getComputedStyle(text).lineHeight)).toBe(wrapped ? 2 : 1)
    expect(getComputedStyle(text).webkitLineClamp).toBe('none')
    expect(getComputedStyle(copy).textOverflow).toBe('clip')
    expect(getComputedStyle(text).overflowY).toBe('visible')
  }
  expect(panel.querySelector('.quality-product-card, .quality-reason, .quality-recipe')).toBeNull()
})

it('独立菜谱下挂随父容器自然适配，无宽度配置控件', async () => {
  const recipe = await preview('QualityProductCard', 'with-recipe', '.quality-recipe')
  expect(document.querySelector('select')).toBeNull()
  expect(size(recipe)).toEqual([372, 38])
  const container = recipe.parentElement!
  for (const width of [328, 372]) {
    container.style.width = `${width}px`
    expect(size(recipe)).toEqual([width, 38])
    expect(document.querySelectorAll('.quality-recipe')).toHaveLength(1)
  }
  expect(document.querySelector('.quality-product-card, .quality-reason, .quality-review')).toBeNull()
})

it.each([
  ['DingdongFeatures', 'default', 74, 85],
  ['DingdongFeatures', 'brand-title', 175, 26],
  ['DingdongFeatures', 'activity', 67, 18],
  ['HomeFeatures', 'default', 74, 85],
  ['HomeFeatures', 'brand-title', 175, 26],
  ['HomeFeatures', 'activity', 67, 18],
] as const)('首页特色专区 %s / %s', async (name, demo, width, height) => {
  const wrapper = await preview(name, demo, '[data-ddmc-component="DingdongFeatures"]')
  const part = wrapper.firstElementChild as HTMLElement
  expect(wrapper.children).toHaveLength(1)
  if (demo === 'activity') expectTextSized(part, width, height)
  else expect(size(part)).toEqual([width, height])
  if (demo === 'default') expect(getComputedStyle(part.firstElementChild!).fontWeight).toBe('900')
  if (demo === 'activity') expect(getComputedStyle(part.firstElementChild!).fontFamily).toContain('FZLanTingYuanS-M-GB')
})
