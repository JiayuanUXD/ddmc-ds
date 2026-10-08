// 接手 T8（复验收重要-8：首页没有状态栏；§3 C2：首页渐变 #00B740→#00924C 是编造的，home-header/rules.md 标「一致」）：
// 按 ddds src/dev/pages/首页.tsx 还原首页头部——
//   :411-414 hero-bg.png 头图（absolute、宽 100%、高 290、object-fit: cover、object-position: center top、在内容之下、随内容滚动）
//   :415-418 黑色渐变遮罩 linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.12) 28%, rgba(0,0,0,0) 55%)，同样高 290
//   :420-421 白色图标的状态栏（<状态栏 />），随内容滚动
// 头图与遮罩由 PrimaryTemplate 的 heroImage 承接（可滚动内容区最上层之下），状态栏由 HomeHeader 自己渲染（StatusBar theme="light"），
// HomeHeader 自身不再有背景（透明，透出头图）。
import { values } from '@ddmc-ds/tokens'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { blocks, demoBlockContext, templates } from '../../src/index.js'

// 参考机型（layout.screen；设计负责人 2026-09-30 决定 D-7 起为 390×844）：视口一律从设计变量取，不写死数字（守卫：tools/structure/test/device-viewport.test.ts）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

// 1×1 的 PNG：只用来让 <img> 有一个能加载的地址（真实页面里是 content/assets/home/hero-bg.png，见 packages/page 的真实页面测试）
const HERO_SRC =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

const HEADER_PROPS = { address: '张建创业工坊', site: '唐镇站', hotword: '有机鸡蛋', showAi: true }

function homeHeader() {
  const props = blocks.HomeHeader!.props.parse(HEADER_PROPS)
  return blocks.HomeHeader!.render(props, demoBlockContext('home-header-test'))
}

describe('HomeHeader：自带浅色状态栏、自身透明（ddds 首页.tsx:420-421）', () => {
  it('内部渲染 StatusBar，时间文字为白色（浅色主题）', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(<>{homeHeader()}</>)
    const root = screen.container.querySelector('[data-ddmc-block="HomeHeader"]')
    const statusBar = root?.querySelector('[data-ddmc-component="StatusBar"]')
    expect(statusBar, 'HomeHeader 里没有 StatusBar').toBeTruthy()
    const time = [...statusBar!.querySelectorAll('span')].find((s) => s.textContent === '9:41')
    expect(time, '状态栏里没有时间文字').toBeTruthy()
    expect(getComputedStyle(time!).color).toBe('rgb(255, 255, 255)')
  })

  it('HomeHeader 根元素没有背景图（不再是编造的绿色渐变），背景色透明', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(<>{homeHeader()}</>)
    const root = screen.container.querySelector('[data-ddmc-block="HomeHeader"]')?.firstElementChild
    expect(root).toBeTruthy()
    const style = getComputedStyle(root!)
    expect(style.backgroundImage).toBe('none')
    expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0)')
  })
})

/** 骨架自己渲染的 img（不在楼层里、也不在 TabBar 等组件里）：只有头图 */
function heroImagesOf(root: Element): HTMLImageElement[] {
  return [...root.querySelectorAll('img')].filter((img) => !img.closest('[data-ddmc-block]') && !img.closest('[data-ddmc-component]'))
}

describe('PrimaryTemplate heroImage：首页头图与遮罩（ddds 首页.tsx:411-418）', () => {
  async function renderHome() {
    await page.viewport(DEVICE.width, DEVICE.height)
    const props = templates.primary!.props.parse({ activeTab: 'home', header: 'none', heroImage: HERO_SRC })
    const content = (
      <>
        {homeHeader()}
        <div style={{ height: DEVICE.height * 2 }} />
      </>
    )
    const screen = await render(<>{templates.primary!.render(props, { content }, demoBlockContext('primary-hero-test'))}</>)
    const root = screen.container.querySelector('[data-ddmc-template="primary"]')!
    return { screen, root, heroImages: heroImagesOf(root) }
  }

  it('有且只有一张头图 img：计算高度 290px、object-fit: cover', async () => {
    const { heroImages } = await renderHome()
    expect(heroImages.length).toBe(1)
    const style = getComputedStyle(heroImages[0]!)
    expect(style.height).toBe('290px')
    expect(style.objectFit).toBe('cover')
  })

  it('遮罩层与头图在同一层，background-image 含 rgba(0, 0, 0, 0.45)', async () => {
    const { heroImages } = await renderHome()
    const img = heroImages[0]!
    const mask = [...img.parentElement!.children].find((el) => el !== img)
    expect(mask, '头图旁边没有遮罩层').toBeTruthy()
    expect(getComputedStyle(mask!).backgroundImage).toContain('rgba(0, 0, 0, 0.45)')
  })

  it('在第一个楼层区域的中点，document.elementFromPoint 命中楼层内的元素而不是头图', async () => {
    const { root, heroImages } = await renderHome()
    const firstBlock = root.querySelector('[data-ddmc-block]')!
    const rect = firstBlock.getBoundingClientRect()
    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
    expect(hit, '中点没有命中任何元素').toBeTruthy()
    expect(firstBlock.contains(hit), `命中的是 <${hit?.tagName.toLowerCase()}>，不在第一个楼层里`).toBe(true)
    expect(heroImages[0]!.parentElement!.contains(hit)).toBe(false)
  })

  it('头图随内容滚动：内容区向下滚动后，头图与第一个楼层上移同样的距离', async () => {
    const { root, heroImages } = await renderHome()
    const img = heroImages[0]!
    const firstBlock = root.querySelector('[data-ddmc-block]')!
    let scroller: HTMLElement | null = img.parentElement
    while (scroller && getComputedStyle(scroller).overflowY !== 'auto') scroller = scroller.parentElement
    expect(scroller, '头图不在可滚动内容区里').toBeTruthy()
    const imgTop = img.getBoundingClientRect().top
    const blockTop = firstBlock.getBoundingClientRect().top
    const distance = DEVICE.height / 4
    scroller!.scrollTop = distance
    await expect.poll(() => imgTop - img.getBoundingClientRect().top).toBe(distance)
    expect(blockTop - firstBlock.getBoundingClientRect().top).toBe(distance)
  })

  it('不传 heroImage 时没有头图层（其它一级页不变）', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const props = templates.primary!.props.parse({ activeTab: 'cart', header: 'standard' })
    const screen = await render(<>{templates.primary!.render(props, { content: <div /> }, demoBlockContext('primary-no-hero'))}</>)
    expect(heroImagesOf(screen.container.querySelector('[data-ddmc-template="primary"]')!).length).toBe(0)
  })
})
