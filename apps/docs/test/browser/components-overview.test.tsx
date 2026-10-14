// 组件总览（方案 §5.1）：四个分组、卡片缩略图是每个契约第一个示例的渲染图、本页目录列出分组。
// 设计负责人 2026-10-09 的要求：缩略图里的组件在缩略区里水平、垂直居中（参照 HeroUI 文档站的组件总览卡片），整屏类（浮层、骨架）居中后不能被裁掉。
// 同日第二次调整：卡片上的组件要清晰（2 倍屏上不放大像素），去掉组件外围的白色背景——缩略图不再直接用各包 1 倍像素的截图基准图，
// 改由 pnpm docs:thumbnails 按设计变量 docs.overview-thumbnail-density 的像素密度、透明背景渲染第一个示例，裁到组件本身（apps/docs/src/thumbnails/）。
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { allContracts } from '../../src/data/contracts.js'
import { IN_PLACE_OVERLAYS } from '../../src/preview/in-place-overlays.js'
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
    expect(img.getAttribute('src')).toMatch(/\/thumbnails\/Button\.webp/)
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

  it('每张卡片都有缩略图（地址非空、指向这个契约生成的缩略图）；缩略图是装饰图，alt 为空（名称就在旁边）', async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    const cards = overviewCards()
    expect(cards.length).toBeGreaterThan(0)
    for (const card of cards) {
      const name = card.getAttribute('href')
      const img = card.querySelector('img')
      expect(img, `${name} 没有缩略图`).not.toBeNull()
      expect(img!.getAttribute('src'), `${name} 的缩略图地址是空的`).toBeTruthy()
      expect(img!.getAttribute('src'), `${name} 的缩略图不是它自己生成的那张`).toMatch(new RegExp(`/thumbnails/${name!.slice('/components/'.length)}\\.webp`))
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

// 设计负责人 2026-09-30 看过深色外壳之后的决定：深色外壳里缩略图框原来是一片片白色，现在是深色的预览舞台（docs.color.preview-stage）。
// 2026-10-09 第一次调整：缩略图本身原来的 1px 边框去掉，组件按内容裁出来、垫在一块无描边、带 --radius-8 圆角的浅色画布上（深色下是舞台上的一块白板）。
// 同日第二次调整去掉组件外围的白色背景：缩略图是透明背景，组件直接落在缩略框（舞台色）上，缩略图与缩略框之间没有任何带底色的层，缩略图本身也没有底色、描边；
// 组件自己的底色（按钮的绿、卡片的白）在图里，不受影响。
// 设计负责人 2026-10-14 决定浮层画布用页面底色：就地展示的四个浮层（Dialog、Sheet、Toast、Menu，清单 in-place-overlays.ts）的缩略框改用组件的页面底色
// color.bg.page（浅色 #F5F5F5、深色 #0C0C0C，docs.color.preview-stage-overlay），其余卡片仍是预览舞台色（overlay-stage.test.tsx 另有逐张核对）。
describe.each([
  ['light', 'rgb(255, 255, 255)', 'rgb(245, 245, 245)'],
  ['dark', 'rgb(26, 26, 26)', 'rgb(12, 12, 12)'],
] as const)('组件总览：%s 主题下的缩略图框', (theme, stageColor, overlayColor) => {
  it('缩略图框是预览舞台色（四个浮层是页面底色）；组件外围没有白色画布：每张卡片的缩略图到缩略框之间没有带底色的层，缩略图本身没有底色、描边', async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    await screen.getByRole('radio', { name: theme === 'dark' ? '深色' : '浅色' }).click()
    const cards = overviewCards()
    expect(cards.length, '前提：卡片数等于契约数').toBe(allContracts.length)
    for (const card of cards) {
      const name = card.getAttribute('href')
      const box = card.querySelector<HTMLElement>('.docs-overview-thumb')!
      const img = box.querySelector('img')!
      const overlay = name !== null && Object.hasOwn(IN_PLACE_OVERLAYS, name.slice('/components/'.length))
      expect(getComputedStyle(box).backgroundColor, `${name} 的缩略图框`).toBe(overlay ? overlayColor : stageColor)
      for (let element: HTMLElement = img; element !== box; element = element.parentElement!) {
        const s = getComputedStyle(element)
        const what = element === img ? `${name} 的缩略图` : `${name} 缩略图外面的 .${element.className.split(' ')[0]}`
        expect(s.backgroundColor, `${what}不该有底色`).toBe('rgba(0, 0, 0, 0)')
        expect(s.backgroundImage, `${what}不该有底图`).toBe('none')
        expect([s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth], `${what}不该有描边`).toEqual(['0px', '0px', '0px', '0px'])
      }
    }
  })
})

// ── 缩略图里组件居中（设计负责人 2026-10-09）────────────────────────────────────────────────
// 「组件内容」由测试自己量：把卡片用的那张缩略图画进 canvas，不透明度不为 0 的像素围成的矩形就是组件内容的包围盒（原图像素坐标）。
// 缩略图是透明背景（同日第二次调整），组件以外的像素完全透明；组件自己的白底、淡阴影都不透明或半透明，算内容。原来缩略图是白底的截图基准图，
// 按与浅色画布色（--docs-color-stage）不同的像素量。不读文档站提交的缩略图清单，独立核对；再按 img 元素在页面上的位置与缩放换算到屏幕上，与缩略区（.docs-overview-thumb）的中心比。

interface ContentBox {
  x: number
  y: number
  width: number
  height: number
  naturalWidth: number
  naturalHeight: number
}

/** 一张图的像素（RGBA，没有铺任何底色） */
async function pixelsOf(src: string): Promise<{ data: Uint8ClampedArray; width: number; height: number }> {
  const image = new Image()
  image.src = src
  await image.decode()
  const { naturalWidth: width, naturalHeight: height } = image
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  context.drawImage(image, 0, 0)
  return { data: context.getImageData(0, 0, width, height).data, width, height }
}

/** 图里组件内容的包围盒（原图像素坐标）：整张图都透明时退回整张图 */
async function contentBoxOf(src: string): Promise<ContentBox> {
  const { data, width: w, height: h } = await pixelsOf(src)
  let [x0, y0, x1, y1] = [w, h, -1, -1]
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] === 0) continue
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

  // 实测的几类（设计负责人 2026-10-09 要求先实测基础组件、楼层、骨架、浮层；括号里是原来用截图基准图时的情形，现在缩略图只裁出组件本身）：
  // - Button：小组件（截图是设备宽度的一条，按钮在最左边）；
  // - SoulRecipe（灵魂食谱）：楼层（内容整体偏左上，右边留白比左边多）；
  // - Menu：浮层（原来菜单在整屏截图的右上角；设计负责人 2026-10-14 起取景页就地展示，只剩箭头 + 菜单卡片）；
  // - Sheet：浮层（原来带整屏遮罩、整屏显示；2026-10-14 起只剩半屏面板，宽仍是设备宽）；
  // - ImageViewer：整屏组件（黑底是它自己的界面），整屏都要完整显示；
  // - PrimaryTemplate：骨架，整屏。
  it.each([
    ['Button', '小组件'],
    ['SoulRecipe', '楼层'],
    ['Menu', '浮层（只剩菜单）'],
    ['Sheet', '浮层（只剩半屏面板）'],
    ['ImageViewer', '整屏组件'],
    ['PrimaryTemplate', '骨架'],
  ] as const)('%s（%s）：组件内容在缩略区里水平、垂直居中（±2px），没有被裁掉', async (name, _kind) => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    const card = overviewCard(name)
    expect(card, `${name} 的卡片`).not.toBeNull()
    await waitForThumbnail(card)
    await checkCard(card)
  })

  // 缩略图按设计变量 docs.overview-thumbnail-density 的像素密度出图（同日第二次调整；原来是 1 倍像素的截图基准图，截图 1 像素 = 1 个 CSS 像素）
  it('小组件按真实尺寸显示（缩略图每 docs.overview-thumbnail-density 个像素 = 1 个 CSS 像素，不放大也不缩小）；放不下的（整屏的浮层、骨架）等比缩小到放得下', async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    const root = getComputedStyle(document.documentElement)
    const density = parseFloat(root.getPropertyValue('--docs-overview-thumbnail-density'))
    expect(density, '缩略图像素密度（设计变量 docs.overview-thumbnail-density）').toBeGreaterThan(0)
    for (const name of ['Button', 'Menu']) {
      const card = overviewCard(name)
      await waitForThumbnail(card)
      await checkCard(card)
      const img = card.querySelector('img')!
      expect(img.getBoundingClientRect().width * density, `${name} 按真实尺寸显示：显示宽 × 密度 = 自然像素宽`).toBeCloseTo(img.naturalWidth, 0)
    }
    // 整屏类的真实尺寸是整个设备框（layout.screen）
    const screenHeight = parseFloat(root.getPropertyValue('--layout-screen-height'))
    expect(screenHeight, '设备框高度（layout.screen.height）').toBeGreaterThan(0)
    for (const name of ['ImageViewer', 'PrimaryTemplate']) {
      const card = overviewCard(name)
      await waitForThumbnail(card)
      await checkCard(card)
      expect(card.querySelector('img')!.getBoundingClientRect().height, `${name} 比缩略区高，要缩小`).toBeLessThan(screenHeight)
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

// ── 留白只在需要时加（评审 Minor 5，2026-10-09；同日第二次调整去掉浅色画布后改为量组件本身）─────────────────
// 原来组件垫在一块浅色画布上：画布四周留 16 的留白（内容已占满设备框的不留），画布与缩略区内沿之间再留 8 的空隙。第二次调整去掉了画布，两段距离照旧留着，
// 组件的大小与去掉画布前一样：内容已占满设备框的（ImageViewer、骨架：本身就是一块屏幕；浮层 2026-10-14 起只剩组件本身，不再是整屏）与缩略区内沿只留空隙 --thumb-gap；
// 别的（裁出来的小组件、浮层、楼层）四周再多留 --thumb-padding。不管哪一类，组件都不顶到缩略区的内沿。
describe('组件总览：整屏类不加留白，组件不顶到缩略区内沿', () => {
  beforeEach(async () => {
    await page.viewport(1440, 900)
  })

  /** 内容占满设备框的：ImageViewer（整屏组件）、三个骨架 */
  const FILLS_SCREEN = ['ImageViewer', 'PrimaryTemplate', 'SecondaryTemplate', 'SheetTemplate']
  /** 照旧有留白的：小组件、通栏组件、浮层、楼层——浮层的缩略图只剩组件本身（设计负责人 2026-10-14，取景页套上「浮层就地展示」），Dialog、Sheet 原来是整屏，现在也在这一类 */
  const PADDED = ['Button', 'NavBar', 'Menu', 'Toast', 'Dialog', 'Sheet', 'SoulRecipe', 'HomeHeader']

  /** 缩略区声明的两段距离：组件与内沿之间的空隙、非整屏组件四周再多留的留白 */
  const insetsOf = (thumb: HTMLElement) => {
    const s = getComputedStyle(thumb)
    return { gap: parseFloat(s.getPropertyValue('--thumb-gap')), padding: parseFloat(s.getPropertyValue('--thumb-padding')) }
  }
  /** 组件（缩略图）与缩略区内框四条边的距离 */
  const gapsOf = (card: HTMLAnchorElement) => {
    const thumb = card.querySelector<HTMLElement>('.docs-overview-thumb')!
    const inner = paddingBox(thumb)
    const rect = thumb.querySelector('img')!.getBoundingClientRect()
    return {
      thumb,
      gaps: { 上: rect.top - inner.top, 右: inner.left + inner.width - rect.right, 下: inner.top + inner.height - rect.bottom, 左: rect.left - inner.left },
    }
  }

  it('内容占满设备框的（整屏浮层、骨架）不加留白、上下只留空隙；别的四周照旧留出空隙加留白', async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    for (const name of FILLS_SCREEN) {
      const { thumb, gaps } = gapsOf(overviewCard(name))
      const { gap } = insetsOf(thumb)
      expect(gaps.上, `${name} 与缩略区上沿只留空隙`).toBeCloseTo(gap, 0)
      expect(gaps.下, `${name} 与缩略区下沿只留空隙`).toBeCloseTo(gap, 0)
    }
    for (const name of PADDED) {
      const { thumb, gaps } = gapsOf(overviewCard(name))
      const { gap, padding } = insetsOf(thumb)
      expect(padding, '缩略区声明了组件四周的留白').toBeGreaterThan(0)
      for (const [side, value] of Object.entries(gaps)) expect(value, `${name} 与缩略区${side}沿至少留出空隙加留白`).toBeGreaterThanOrEqual(gap + padding - CLIP_TOLERANCE)
    }
  })

  it('每张卡片的组件都不顶到缩略区内沿：四边至少留出缩略区声明的空隙（--thumb-gap），不是整屏的再加留白（--thumb-padding）', async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    const cards = overviewCards()
    expect(cards.length, '前提：卡片数等于契约数').toBe(allContracts.length)
    const measured = cards.map((card) => ({ name: card.getAttribute('href')!.slice('/components/'.length), ...gapsOf(card) }))
    // 先看有没有顶到（空隙不到 1px），再看空隙是不是缩略区声明的那么大
    for (const { name, gaps } of measured) {
      for (const [side, gap] of Object.entries(gaps)) expect(gap, `${name} 顶到了缩略区${side}沿（空隙 ${gap.toFixed(2)}px）`).toBeGreaterThanOrEqual(CLIP_TOLERANCE)
    }
    for (const { name, thumb, gaps } of measured) {
      const { gap, padding } = insetsOf(thumb)
      expect(gap, '缩略区声明了组件与内沿之间的空隙').toBeGreaterThan(0)
      const least = FILLS_SCREEN.includes(name) ? gap : gap + padding
      for (const [side, value] of Object.entries(gaps)) expect(value, `${name} 与缩略区${side}沿的距离`).toBeGreaterThanOrEqual(least - CLIP_TOLERANCE)
    }
  })

  it('整屏类按缩略区内框高度扣掉上下空隙放到最大（不扣留白）', async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    for (const name of FILLS_SCREEN) {
      const card = overviewCard(name)
      await waitForThumbnail(card)
      await checkCard(card)
      const thumb = card.querySelector<HTMLElement>('.docs-overview-thumb')!
      const { gap } = insetsOf(thumb)
      const shown = card.querySelector('img')!.getBoundingClientRect().height
      expect(shown, `${name} 整屏显示的高度`).toBeCloseTo(thumb.clientHeight - 2 * gap, 0)
    }
  })
})

// ── 缩略图清晰（设计负责人 2026-10-09 第二次调整：「卡片上的组件有些模糊」）──────────────────────────────
// 原来缩略图是 1 倍像素的截图基准图，按钮、标签这样的小组件按真实尺寸显示，2 倍屏上每个像素被放大成 2 × 2，看着发虚。
// 验收：2 倍屏上不放大像素——缩略图的自然像素宽、高至少是显示宽、高的 2 倍。这个倍数是验收标准本身，不是设计取值（出图用的像素密度是设计变量
// docs.overview-thumbnail-density）。
const MIN_PIXEL_DENSITY = 2

describe('组件总览：缩略图清晰（2 倍屏上不放大像素）', () => {
  // 1440 宽：正文最宽（816）、三列，与验收截图同一个宽度
  beforeEach(async () => {
    await page.viewport(1440, 900)
  })

  /** 缩略图的自然像素与显示尺寸之比不小于 MIN_PIXEL_DENSITY */
  function expectDense(name: string, img: HTMLImageElement) {
    const shown = img.getBoundingClientRect()
    expect(img.naturalWidth, `${name}：自然像素宽 ${img.naturalWidth}，显示宽 ${shown.width.toFixed(2)}`).toBeGreaterThanOrEqual(shown.width * MIN_PIXEL_DENSITY)
    expect(img.naturalHeight, `${name}：自然像素高 ${img.naturalHeight}，显示高 ${shown.height.toFixed(2)}`).toBeGreaterThanOrEqual(shown.height * MIN_PIXEL_DENSITY)
  }

  it.each([
    ['Button', '基础组件'],
    ['Tag', '基础组件'],
    ['PromoBar', '楼层'],
    ['PrimaryTemplate', '骨架'],
  ] as const)('%s（%s）：缩略图的自然像素宽、高至少是显示宽、高的 2 倍', async (name, _kind) => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    const card = overviewCard(name)
    expect(card, `${name} 的卡片`).not.toBeNull()
    await waitForThumbnail(card)
    expectDense(name, card.querySelector('img')!)
  })

  it('每张卡片的缩略图都至少是显示尺寸的 2 倍像素', { timeout: 120_000 }, async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    const cards = overviewCards()
    expect(cards.length, '前提：卡片数等于契约数').toBe(allContracts.length)
    for (const card of cards) {
      await waitForThumbnail(card)
      expectDense(card.getAttribute('href')!, card.querySelector('img')!)
    }
  })
})

// ── 缩略图里只有组件本身（设计负责人 2026-10-09 第二次调整：「去掉组件的白色背景」）──────────────────────────
// 缩略图是透明背景：组件以外的像素完全透明，卡片上看到的组件外围就是缩略框自己的舞台色。按钮（胶囊）、标签（圆角）的四角在组件以外，必须是透明像素；
// 图里有不透明的像素（组件本身，正向对照：不是一张全透明的图）。
describe('组件总览：缩略图里只有组件本身，没有白底', () => {
  it.each(['Button', 'Tag'])('%s：缩略图四角是透明像素，图里有不透明的组件本身', async (name) => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    const card = overviewCard(name)
    await waitForThumbnail(card)
    const img = card.querySelector('img')!
    const { data, width, height } = await pixelsOf(img.currentSrc || img.src)
    const alpha = (x: number, y: number) => data[(y * width + x) * 4 + 3]
    expect([alpha(0, 0), alpha(width - 1, 0), alpha(0, height - 1), alpha(width - 1, height - 1)], `${name} 缩略图的四角（左上、右上、左下、右下）`).toEqual([0, 0, 0, 0])
    let opaque = 0
    for (let i = 3; i < data.length; i += 4) if (data[i] === 255) opaque++
    expect(opaque, `${name} 的缩略图里应该有不透明的像素（组件本身）`).toBeGreaterThan(0)
  })
})

// ── 暗色缩略图（组件暗黑模式 D5，主会话补充说明 D5-notes.md 裁定 2）────────────────────────────────────────────
// 深色外壳里卡片换成暗色缩略图（pnpm docs:thumbnails 同一套生成：3 倍、透明、无损 WebP，取自同一个示例在 data-theme="dark" 下的渲染，放在 thumbnails/dark/）。
// 深浅两套按外壳当前的主题按需加载：只请求当前主题那一套，切换主题时才请求另一套，不会同时下载两套。
describe('组件总览：暗色缩略图按主题按需加载', () => {
  beforeEach(async () => {
    await page.viewport(1440, 900)
  })

  /** since（performance.now()）之后发起的缩略图请求（Resource Timing），按深浅两套分开。按发起时间筛，不靠 clearResourceTimings：
   * 上一个用例里已经发出、还没下载完的请求，会在清空之后才记进来（实测：上一个用例切回浅色时附近几张浅色缩略图的请求，落在了下一个用例里） */
  function requestedThumbnails(since: number): { light: string[]; dark: string[] } {
    const urls = performance
      .getEntriesByType('resource')
      .filter((entry) => entry.startTime >= since)
      .map((entry) => entry.name)
      .filter((url) => /\/thumbnails\/(?:dark\/)?[^/?]+\.webp/.test(url))
    return { light: urls.filter((url) => !url.includes('/thumbnails/dark/')), dark: urls.filter((url) => url.includes('/thumbnails/dark/')) }
  }

  /** 正文里全部卡片的缩略图地址，按深浅两套分开 */
  function thumbnailSrcs(): { light: string[]; dark: string[] } {
    const srcs = overviewCards().map((card) => card.querySelector('img')!.getAttribute('src')!)
    return { light: srcs.filter((src) => !src.includes('/thumbnails/dark/')), dark: srcs.filter((src) => src.includes('/thumbnails/dark/')) }
  }

  // 浏览器只请求 <img> 上的地址：所以主要看 DOM——当前主题那一套的地址在全部卡片上，另一套一个都没有；另外看 Resource Timing 里没有另一套的请求
  // （同一个测试文档里加载过的图会走内存缓存、不再出现在 Resource Timing 里，所以只断言「另一套没有」，不断言「这一套有多少」）
  it('浅色：全部卡片都是浅色缩略图的地址，暗色的一个都不请求；切到深色后全部换成暗色缩略图（thumbnails/dark/<名>.webp）、浅色的不再请求；切回浅色又是浅色', async () => {
    let since = performance.now()
    document.documentElement.dataset.theme = 'light'
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    await screen.getByRole('radio', { name: '浅色' }).click()
    expect(thumbnailSrcs().light, '浅色时每张卡片都是浅色缩略图').toHaveLength(allContracts.length)
    expect(thumbnailSrcs().dark).toEqual([])
    const button = overviewCard('Button')
    await waitForThumbnail(button)
    expect(requestedThumbnails(since).dark, '浅色时一张暗色缩略图都不请求').toEqual([])

    since = performance.now()
    await screen.getByRole('radio', { name: '深色' }).click()
    await expect.poll(() => thumbnailSrcs().dark.length).toBe(allContracts.length)
    expect(thumbnailSrcs().light, '深色时没有一张浅色缩略图的地址').toEqual([])
    expect(button.querySelector('img')!.getAttribute('src')).toMatch(/\/thumbnails\/dark\/Button\.webp/)
    await waitForThumbnail(button)
    expect(requestedThumbnails(since).light, '深色时不再请求浅色缩略图').toEqual([])

    await screen.getByRole('radio', { name: '浅色' }).click()
    await expect.poll(() => thumbnailSrcs().light.length).toBe(allContracts.length)
    expect(button.querySelector('img')!.getAttribute('src')).toMatch(/\/thumbnails\/Button\.webp/)
  })

  it('一打开就是深色：第一次渲染就是暗色缩略图的地址，一张浅色的都不请求', async () => {
    const since = performance.now()
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    document.documentElement.dataset.theme = 'dark'
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    expect(thumbnailSrcs().dark, '第一次渲染就是暗色缩略图').toHaveLength(allContracts.length)
    const button = overviewCard('Button')
    await waitForThumbnail(button)
    expect(requestedThumbnails(since).light, '深色时一张浅色缩略图都不请求').toEqual([])
  })

  it('深色：每张卡片都用自己的暗色缩略图，组件内容居中（±2px）、没有被裁掉，缩略图至少是显示尺寸的 2 倍像素', { timeout: 120_000 }, async () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    document.documentElement.dataset.theme = 'dark'
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    const cards = overviewCards()
    expect(cards.length, '前提：卡片数等于契约数').toBe(allContracts.length)
    for (const card of cards) {
      const name = card.getAttribute('href')!.slice('/components/'.length)
      const img = card.querySelector('img')!
      expect(img.getAttribute('src'), `${name} 用暗色缩略图`).toMatch(new RegExp(`/thumbnails/dark/${name}\\.webp`))
      await waitForThumbnail(card)
      await checkCard(card)
      const shown = img.getBoundingClientRect()
      expect(img.naturalWidth, `${name}：暗色缩略图的自然像素宽`).toBeGreaterThanOrEqual(shown.width * MIN_PIXEL_DENSITY)
      expect(img.naturalHeight, `${name}：暗色缩略图的自然像素高`).toBeGreaterThanOrEqual(shown.height * MIN_PIXEL_DENSITY)
    }
  })
})
