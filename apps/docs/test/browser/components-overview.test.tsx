// 组件总览（方案 §5.1）：四个分组、卡片缩略图来自第一个示例的截图基准图、本页目录列出分组。
// 设计负责人 2026-10-09 的要求：缩略图里的组件在缩略区里水平、垂直居中（参照 HeroUI 文档站的组件总览卡片），整屏类（浮层、骨架）居中后不能被裁掉。
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { allContracts } from '../../src/data/contracts.js'
import { THEME_STORAGE_KEY } from '../../src/theme/theme.js'
import { resetThemeStoreForTests } from '../../src/theme/theme-store.js'
import { LAZY_WAIT } from './lazy-wait.js'

// 浏览器模式的默认视口只有 414 宽（窄屏：没有左侧目录与本页目录，本页目录要 ≥ 1280）；与 shell.test.tsx 一样先设成桌面宽度
beforeEach(async () => {
  await page.viewport(1280, 960)
})

// 有用例会改视口（看网格减列）、切深浅色，改完还原
afterEach(async () => {
  await page.viewport(1280, 960)
  window.localStorage.removeItem(THEME_STORAGE_KEY)
  delete document.documentElement.dataset.theme
  resetThemeStoreForTests()
})

function renderOverview() {
  return render(
    <MemoryRouter initialEntries={['/components']}>
      <App />
    </MemoryRouter>,
  )
}

const overviewCards = () => [...document.querySelectorAll<HTMLAnchorElement>('[data-docs-article] a.docs-overview-card')]

describe('组件总览', () => {
  it('四个分组；Button 卡片带缩略图并链接到详情页；组件栏目标签指向总览', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/components']}>
        <App />
      </MemoryRouter>,
    )
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    const h2 = [...document.querySelectorAll('[data-docs-article] h2')].map((h) => h.textContent)
    expect(h2).toEqual(['基础组件', '业务组件', '楼层', '骨架'])

    // 按 href 在正文里定位卡片：左侧目录里也有指向 Button 的链接，按名称找会先命中目录
    const card = document.querySelector('[data-docs-article] a.docs-overview-card[href="/components/Button"]')!
    expect(card).not.toBeNull()
    const img = card.querySelector('img')!
    expect(img.getAttribute('src')).toMatch(/button-.+-chromium-darwin/)
    await expect.poll(() => img.complete && img.naturalWidth > 0, LAZY_WAIT).toBe(true)

    const tabs = screen.getByRole('navigation', { name: '栏目' })
    await expect.element(tabs.getByRole('link', { name: '组件' })).toHaveAttribute('href', '/components')
    await expect.element(screen.getByRole('navigation', { name: '本页目录' })).toBeInTheDocument()
  })

  it('每个契约恰好一张卡片：卡片数等于契约数，每个契约名各出现一次', async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    const hrefs = overviewCards().map((a) => a.getAttribute('href'))
    expect(hrefs.length, '卡片数应该等于契约数（分组漏了某个层的契约，它就会从「全部组件」里消失）').toBe(allContracts.length)
    for (const c of allContracts) expect(hrefs.filter((h) => h === `/components/${c.name}`), `${c.name} 应该恰好一张卡片`).toHaveLength(1)
  })

  it('每张卡片都有缩略图（地址非空、指向基准图）；缩略图是装饰图，alt 为空（名称就在旁边）', async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    const cards = overviewCards()
    expect(cards.length).toBeGreaterThan(0)
    for (const card of cards) {
      const name = card.getAttribute('href')
      const img = card.querySelector('img')
      expect(img, `${name} 没有缩略图`).not.toBeNull()
      expect(img!.getAttribute('src'), `${name} 的缩略图地址是空的`).toBeTruthy()
      expect(img!.getAttribute('src'), `${name} 的缩略图不是基准图`).toMatch(/-chromium-darwin/)
      expect(img!.getAttribute('alt'), `${name} 的缩略图 alt 应该为空：旁边就是名称，重复会让链接的可访问名称变成「按钮示例截图 按钮 Button」`).toBe('')
    }
  })

  it('草稿组件的卡片带「草稿」标记，其余的没有', async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    // 前提：数据里现在既有草稿也有稳定的组件（Button 等是草稿）；只有一边的话这条用例什么也没测。
    // 哪天草稿都转稳定了，这里会失败，到时候换一种方式造出草稿卡片
    expect(allContracts.some((c) => c.status === 'draft'), '契约数据里应该有草稿组件').toBe(true)
    expect(allContracts.some((c) => c.status !== 'draft'), '契约数据里应该有非草稿组件').toBe(true)
    const cards = new Map(overviewCards().map((a) => [a.getAttribute('href'), a]))
    for (const c of allContracts) {
      const badge = cards.get(`/components/${c.name}`)?.querySelector('.docs-badge')
      if (c.status === 'draft') expect(badge?.textContent, `${c.name} 是草稿，卡片上要有「草稿」标记`).toBe('草稿')
      else expect(badge, `${c.name} 不是草稿，卡片上不该有标记`).toBeNull()
    }
  })

  it('卡片网格随正文宽度减列：桌面宽度三列，窄屏少于三列', async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    // 网格就是卡片的容器；用列轨道数（计算样式里每条轨道一个取值）数列
    const grid = overviewCards()[0]!.parentElement!
    const columns = () => getComputedStyle(grid).gridTemplateColumns.split(' ').length

    await page.viewport(1440, 900) // 左侧目录与本页目录都在，正文最宽（816）
    await expect.poll(columns).toBe(3)
    // 最终评审 M1：1440 宽下的横向位置照方案 §14 的 HeroUI 实测——一级标题左边缘在 288、正文宽 816（容器 1400 宽，两侧各留 20
    // 在容器之外）。曾经是 308、804：内容容器的左右内边距算进了 1400 以内
    const h1 = screen.getByRole('heading', { level: 1, name: '全部组件' }).element()
    expect({ h1Left: h1.getBoundingClientRect().left, textWidth: grid.getBoundingClientRect().width }).toEqual({ h1Left: 288, textWidth: 816 })
    await page.viewport(500, 800) // 窄屏：正文只剩三百多像素
    await expect.poll(columns).toBeLessThan(3)
    expect(grid.classList.contains('docs-overview-grid'), '网格用共用的 docs-overview-grid 类（页面总览也要用它）').toBe(true)
  })

  it('左侧目录最上面是「总览 > 全部组件」，在总览页高亮', async () => {
    const screen = await renderOverview()
    const nav = screen.getByRole('navigation', { name: '组件目录' })
    const all = nav.getByRole('link', { name: '全部组件' })
    await expect.element(all).toHaveAttribute('href', '/components')
    await expect.element(all).toHaveAttribute('aria-current', 'page')
    expect(nav.element().querySelector('.docs-sidebar-group-title')!.textContent, '「总览」是第一个分组').toBe('总览')
  })

  // NavLink 要带 end：/components 是 /components/Button 的路径前缀，不带的话「全部组件」在每个详情页上都高亮
  it('「全部组件」只在总览页本身高亮，在组件详情页上不高亮', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/components/Button']}>
        <App />
      </MemoryRouter>,
    )
    const nav = screen.getByRole('navigation', { name: '组件目录' })
    const all = nav.getByRole('link', { name: '全部组件' })
    await expect.element(all).toHaveAttribute('href', '/components')
    // 前提：目录确实在按当前路径高亮（详情页自己的条目是当前项），下面的「不高亮」不是空转
    expect(nav.element().querySelector('a[href="/components/Button"]')?.getAttribute('aria-current')).toBe('page')
    await expect.element(all).not.toHaveAttribute('aria-current')
  })

  it('本页目录列出四个分组，每一项都指向正文里对应的分组标题', async () => {
    const screen = await renderOverview()
    const toc = screen.getByRole('navigation', { name: '本页目录' })
    await expect.element(toc).toBeInTheDocument()
    const links = () => [...toc.element().querySelectorAll('a')]
    await expect.poll(() => links().map((a) => a.textContent), LAZY_WAIT).toEqual(['基础组件', '业务组件', '楼层', '骨架'])
    for (const a of links()) {
      const target = document.getElementById(a.getAttribute('href')!.slice(1))
      expect(target?.tagName, `${a.textContent} 的锚点`).toBe('H2')
      expect(target?.textContent).toBe(a.textContent)
    }
  })
})

// 设计负责人 2026-09-30 看过深色外壳之后的决定：深色外壳里缩略图框原来是一片片白色，现在是深色的预览舞台（docs.color.preview-stage），缩略图（组件自己的浅色截图，
// 组件只有浅色）落在上面的一块浅色画布里。这块画布原来就是缩略图本身，带 1px 边框与 --radius-8 圆角；设计负责人 2026-10-09 要求去掉组件展示画布的描边、
// 组件居中，画布改成包住组件内容的一块（图片本身与画布都没有边框），浅色下与舞台同色、看不出边界，深色下仍是一块带 --radius-8 圆角的浅色画布。
describe.each([
  ['light', 'rgb(255, 255, 255)'],
  ['dark', 'rgb(26, 26, 26)'],
] as const)('组件总览：%s 主题下的缩略图框', (theme, stageColor) => {
  it('缩略图框是预览舞台色；组件落在一块没有描边、带 --radius-8 圆角的浅色画布上', async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    await screen.getByRole('radio', { name: theme === 'dark' ? '深色' : '浅色' }).click()
    const card = document.querySelector('[data-docs-article] a.docs-overview-card[href="/components/Button"]')!
    const box = card.querySelector<HTMLElement>('.docs-overview-thumb')!
    const img = box.querySelector('img')!
    const canvas = img.closest<HTMLElement>('.docs-overview-thumb-canvas')
    expect(canvas, '缩略图外面包着一块浅色画布').not.toBeNull()
    expect(box.contains(canvas), '画布在缩略图框里').toBe(true)
    expect(getComputedStyle(box).backgroundColor, '缩略图框').toBe(stageColor)
    expect(getComputedStyle(canvas!).backgroundColor, '组件的浅色画布').toBe('rgb(255, 255, 255)')
    expect(getComputedStyle(canvas!).borderTopLeftRadius, '画布的圆角是 --radius-8').toBe(getComputedStyle(document.documentElement).getPropertyValue('--radius-8').trim())
    for (const [name, element] of [['画布', canvas!], ['缩略图', img]] as const) {
      const s = getComputedStyle(element)
      expect([s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth], `${name}没有描边`).toEqual(['0px', '0px', '0px', '0px'])
    }
  })
})

// ── 缩略图里组件居中（设计负责人 2026-10-09）────────────────────────────────────────────────
// 「组件内容」由测试自己量：把卡片用的那张截图基准图铺在浅色画布色（--docs-color-stage；截图的白底来自测试页面的默认背景，与它同值）上画进 canvas，
// 与画布色不同的像素围成的矩形就是组件内容的包围盒（原图像素坐标）。不读文档站构建期算好的数据，独立核对；再按 img 元素在页面上的
// 位置与缩放换算到屏幕上，与缩略区（.docs-overview-thumb）的中心比。

type Rgb = readonly [number, number, number]

/** 浅色画布色（--docs-color-stage）计算出来的 [r, g, b] */
function stageRgb(): Rgb {
  const probe = document.createElement('div')
  probe.style.backgroundColor = 'var(--docs-color-stage)'
  document.body.append(probe)
  const css = getComputedStyle(probe).backgroundColor
  probe.remove()
  const match = css.match(/^rgb\((\d+), (\d+), (\d+)\)$/)
  if (!match) throw new Error(`认不出的浅色画布色：${css}`)
  return [Number(match[1]), Number(match[2]), Number(match[3])]
}

interface ContentBox {
  x: number
  y: number
  width: number
  height: number
  naturalWidth: number
  naturalHeight: number
}

/** 截图里组件内容的包围盒（原图像素坐标）：整张图都是画布色时退回整张图 */
async function contentBoxOf(src: string): Promise<ContentBox> {
  const image = new Image()
  image.src = src
  await image.decode()
  const { naturalWidth: w, naturalHeight: h } = image
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  const [r, g, b] = stageRgb()
  context.fillStyle = `rgb(${r}, ${g}, ${b})`
  context.fillRect(0, 0, w, h)
  context.drawImage(image, 0, 0)
  const data = context.getImageData(0, 0, w, h).data
  let [x0, y0, x1, y1] = [w, h, -1, -1]
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      if (data[i] === r && data[i + 1] === g && data[i + 2] === b) continue
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  }
  if (x1 < 0) return { x: 0, y: 0, width: w, height: h, naturalWidth: w, naturalHeight: h }
  return { x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1, naturalWidth: w, naturalHeight: h }
}

interface ScreenRect {
  left: number
  top: number
  width: number
  height: number
}

/** 组件内容在屏幕上的矩形与缩放：img 元素的内容框（去掉边框、内边距）就是整张原图画出来的位置 */
function contentOnScreen(img: HTMLImageElement, box: ContentBox): ScreenRect & { scale: number } {
  const rect = img.getBoundingClientRect()
  const s = getComputedStyle(img)
  const left = rect.left + parseFloat(s.borderLeftWidth) + parseFloat(s.paddingLeft)
  const top = rect.top + parseFloat(s.borderTopWidth) + parseFloat(s.paddingTop)
  const width = rect.width - parseFloat(s.borderLeftWidth) - parseFloat(s.paddingLeft) - parseFloat(s.borderRightWidth) - parseFloat(s.paddingRight)
  const scale = width / box.naturalWidth
  return { left: left + box.x * scale, top: top + box.y * scale, width: box.width * scale, height: box.height * scale, scale }
}

/** 一个元素的内边距框（裁切发生的范围） */
function paddingBox(element: HTMLElement): ScreenRect {
  const rect = element.getBoundingClientRect()
  return { left: rect.left + element.clientLeft, top: rect.top + element.clientTop, width: element.clientWidth, height: element.clientHeight }
}

/** 居中允许的误差（设计负责人 2026-10-09 的验收：±2px）与「没被裁掉」允许的取整误差 */
const CENTER_TOLERANCE = 2
const CLIP_TOLERANCE = 1

/** 核对一张卡片：组件内容的中心与缩略区中心对齐，内容整块都在缩略区里、没有被缩略区或它里面任何一层裁切的容器裁掉 */
async function checkCard(card: HTMLAnchorElement) {
  const name = card.getAttribute('href')
  const thumb = card.querySelector<HTMLElement>('.docs-overview-thumb')!
  const img = thumb.querySelector('img')!
  const box = await contentBoxOf(img.currentSrc || img.src)
  const content = contentOnScreen(img, box)
  const area = thumb.getBoundingClientRect()
  const dx = content.left + content.width / 2 - (area.left + area.width / 2)
  const dy = content.top + content.height / 2 - (area.top + area.height / 2)
  expect(Math.abs(dx), `${name}：组件内容的中心与缩略区中心横向差 ${dx.toFixed(2)}px`).toBeLessThanOrEqual(CENTER_TOLERANCE)
  expect(Math.abs(dy), `${name}：组件内容的中心与缩略区中心纵向差 ${dy.toFixed(2)}px`).toBeLessThanOrEqual(CENTER_TOLERANCE)
  for (let element: HTMLElement | null = img.parentElement; element; element = element === thumb ? null : element.parentElement) {
    const s = getComputedStyle(element)
    if (s.overflowX === 'visible' && s.overflowY === 'visible') continue
    const clip = paddingBox(element)
    const where = `${name}：组件内容被 .${element.className.split(' ')[0]} 裁掉了`
    expect(content.left, where).toBeGreaterThanOrEqual(clip.left - CLIP_TOLERANCE)
    expect(content.top, where).toBeGreaterThanOrEqual(clip.top - CLIP_TOLERANCE)
    expect(content.left + content.width, where).toBeLessThanOrEqual(clip.left + clip.width + CLIP_TOLERANCE)
    expect(content.top + content.height, where).toBeLessThanOrEqual(clip.top + clip.height + CLIP_TOLERANCE)
  }
  return { box, content }
}

/** 等卡片的缩略图真的加载出来（img 是 loading="lazy"，滚到附近才请求） */
async function waitForThumbnail(card: HTMLAnchorElement) {
  card.scrollIntoView({ block: 'center' })
  const img = card.querySelector('img')!
  await expect.poll(() => img.complete && img.naturalWidth > 0, LAZY_WAIT).toBe(true)
}

const overviewCard = (name: string) => document.querySelector<HTMLAnchorElement>(`[data-docs-article] a.docs-overview-card[href="/components/${name}"]`)!

describe('组件总览：缩略图里组件居中', () => {
  // 1440 宽：正文最宽（816）、三列，与验收截图同一个宽度
  beforeEach(async () => {
    await page.viewport(1440, 900)
  })

  // 实测的几类（设计负责人 2026-10-09 要求先实测基础组件、楼层、骨架、浮层）：
  // - Button：小组件，截图是设备宽度的一条，按钮在最左边；
  // - SoulRecipe（灵魂食谱）：楼层，内容整体偏左上（右边留白比左边多）；
  // - Menu：不带遮罩的浮层，菜单在整屏截图的右上角；
  // - Sheet：带整屏遮罩的浮层，遮罩本身就是内容，整屏都要完整显示；
  // - PrimaryTemplate：骨架，整屏。
  it.each([
    ['Button', '小组件'],
    ['SoulRecipe', '楼层'],
    ['Menu', '浮层（无遮罩）'],
    ['Sheet', '浮层（整屏遮罩）'],
    ['PrimaryTemplate', '骨架'],
  ] as const)('%s（%s）：组件内容在缩略区里水平、垂直居中（±2px），没有被裁掉', async (name, _kind) => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    const card = overviewCard(name)
    expect(card, `${name} 的卡片`).not.toBeNull()
    await waitForThumbnail(card)
    await checkCard(card)
  })

  it('小组件按真实尺寸显示（截图 1 像素 = 1 个 CSS 像素，不放大也不缩小）；放不下的（整屏的浮层、骨架）等比缩小到放得下', async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    for (const name of ['Button', 'Menu']) {
      const card = overviewCard(name)
      await waitForThumbnail(card)
      const { content } = await checkCard(card)
      expect(content.scale, `${name} 的缩放`).toBeCloseTo(1, 2)
    }
    for (const name of ['Sheet', 'PrimaryTemplate']) {
      const card = overviewCard(name)
      await waitForThumbnail(card)
      const { content } = await checkCard(card)
      expect(content.scale, `${name} 比缩略区高，要缩小`).toBeLessThan(1)
    }
  })

  it('每张卡片都是：组件内容居中（±2px）、没有被裁掉', { timeout: 120_000 }, async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    const cards = overviewCards()
    expect(cards.length, '前提：卡片数等于契约数').toBe(allContracts.length)
    for (const card of cards) {
      await waitForThumbnail(card)
      await checkCard(card)
    }
  })
})

// ── 留白只在需要时加（评审 Minor 5，2026-10-09）──────────────────────────────────────────────
// 内容已占满设备框的（整屏遮罩的浮层、ImageViewer、骨架：截图就是整个设备框，内容从顶上起铺满整个宽度）本身就是一块屏幕，浅色画布不再在四周加留白——
// 原来加了 16 的留白，浅色下白压白看不见，整屏缩略图白白小了约 15%；别的（裁出来的小组件、浮层、楼层）照旧有留白。
// 不管哪一类，浅色画布都不顶到缩略区的内沿：深色下画布是舞台上的一块白，原来按高度放不下的（整屏类、高的楼层）上下沿正好顶到缩略区内沿。
describe('组件总览：整屏类不加留白，画布不顶到缩略区内沿', () => {
  beforeEach(async () => {
    await page.viewport(1440, 900)
  })

  /** 内容占满设备框的：整屏遮罩的浮层、ImageViewer、三个骨架 */
  const FILLS_SCREEN = ['Sheet', 'Dialog', 'ImageViewer', 'PrimaryTemplate', 'SecondaryTemplate', 'SheetTemplate']
  /** 照旧有留白的：小组件、通栏组件、不带遮罩的浮层、楼层 */
  const PADDED = ['Button', 'NavBar', 'Menu', 'Toast', 'SoulRecipe', 'HomeHeader']

  const canvasOf = (card: HTMLAnchorElement) => card.querySelector<HTMLElement>('.docs-overview-thumb-canvas')!
  const paddings = (element: HTMLElement) => {
    const s = getComputedStyle(element)
    return [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(parseFloat)
  }

  it('内容占满设备框的（整屏浮层、骨架）浅色画布不加留白；别的照旧四周有留白', async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    for (const name of FILLS_SCREEN) expect(paddings(canvasOf(overviewCard(name))), `${name} 的画布留白`).toEqual([0, 0, 0, 0])
    for (const name of PADDED) {
      for (const value of paddings(canvasOf(overviewCard(name)))) expect(value, `${name} 的画布要有留白`).toBeGreaterThan(0)
    }
  })

  it('每张卡片的浅色画布都不顶到缩略区内沿：四边至少留出缩略区声明的空隙（--thumb-gap）', async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    const cards = overviewCards()
    expect(cards.length, '前提：卡片数等于契约数').toBe(allContracts.length)
    const measured = cards.map((card) => {
      const thumb = card.querySelector<HTMLElement>('.docs-overview-thumb')!
      const inner = paddingBox(thumb)
      const canvas = canvasOf(card).getBoundingClientRect()
      const gaps = {
        上: canvas.top - inner.top,
        右: inner.left + inner.width - canvas.right,
        下: inner.top + inner.height - canvas.bottom,
        左: canvas.left - inner.left,
      }
      return { name: card.getAttribute('href'), thumb, gaps }
    })
    // 先看有没有顶到（空隙不到 1px），再看空隙是不是缩略区声明的那么大
    for (const { name, gaps } of measured) {
      for (const [side, gap] of Object.entries(gaps)) expect(gap, `${name} 的浅色画布顶到了缩略区${side}沿（空隙 ${gap.toFixed(2)}px）`).toBeGreaterThanOrEqual(CLIP_TOLERANCE)
    }
    for (const { name, thumb, gaps } of measured) {
      const declared = parseFloat(getComputedStyle(thumb).getPropertyValue('--thumb-gap'))
      expect(declared, '缩略区声明了画布与内沿之间的空隙').toBeGreaterThan(0)
      for (const [side, gap] of Object.entries(gaps)) expect(gap, `${name} 的画布与缩略区${side}沿的空隙`).toBeGreaterThanOrEqual(declared - CLIP_TOLERANCE)
    }
  })

  it('整屏类按缩略区内框高度扣掉上下空隙放到最大（不再扣画布留白）', async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    for (const name of FILLS_SCREEN) {
      const card = overviewCard(name)
      await waitForThumbnail(card)
      const { box, content } = await checkCard(card)
      const thumb = card.querySelector<HTMLElement>('.docs-overview-thumb')!
      const gap = parseFloat(getComputedStyle(thumb).getPropertyValue('--thumb-gap')) || 0
      const shown = content.scale * box.naturalHeight
      expect(shown, `${name} 整屏显示的高度`).toBeCloseTo(thumb.clientHeight - 2 * gap, 0)
    }
  })
})
