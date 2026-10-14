// fix round 1 item 2：几何回归测试，渲染真正的预览路由组件（PreviewComponent/PreviewPage），
// 加载真实的 docs.css（vitest.config.ts 的浏览器 project setupFiles 现在指向 `./src/docs.css`，
// 不再是 `@ddmc-ds/ui/styles.css`——否则测试绕开了 docs.css 自己的 @source 配置，测不出这类 bug）。
// 断言的都是只有 CSS 管线工作正常才会成立的计算几何事实，而不是"元素存在"这种弱断言。
//
// fix round 1 item 3：HeroUI 风格的组件预览——ui/biz 示例按内容高度自适应并水平居中，楼层示例保持
// 设备宽度（layout.screen.width）按内容高度自适应，骨架示例保持完整的设备高度（layout.screen.height）。这几个用例渲染完整 `App`（走真实
// `/components/:name` 路由 + 真实 iframe + postMessage 高度上报），不是直接渲染 PreviewComponent，
// 因为要验证的正是 ComponentPage 与 iframe 之间的高度通信。
//
// 阶段 2 任务 7：`/components/:name` 现在懒加载 ComponentPage（需求 5），`render()` 之后先渐染
// Suspense 占位，「组件预览」iframe 要等懒加载 chunk 下载/解析完成才出现——`.element()` 前先
// `await expect.element(...).toBeInTheDocument()` 等到它确实出现。
//
// 阶段 2 任务 7：PreviewComponent/PreviewPage 改从查询参数（`?name=`/`?demo=`/`?id=`）读取，
// 不再是 `/preview/component/:name/:demo`/`/preview/page/:id` 路径参数——两者独立到 preview.html
// 构建入口（见 src/preview/PreviewComponent.tsx 顶部注释），直接渲染时也不再需要包一层
// `<Routes><Route path="..." /></Routes>` 来提供路径参数，`initialEntries` 直接给查询串即可。
import { values } from '@ddmc-ds/tokens'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { PreviewComponent } from '../../src/preview/PreviewComponent.js'
import { PreviewPage } from '../../src/preview/PreviewPage.js'

const OLD_FIXED_HEIGHT = 420
/** 参考机型（layout.screen；接手 T2：设计负责人 2026-09-30 决定 D-7 起为 390×844）：设备尺寸一律从设计变量取，不写死 375/812 */
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

async function waitForIframeReady(iframe: HTMLIFrameElement, markerSelector: string, timeout = 5000): Promise<Document> {
  return vi.waitFor(
    () => {
      const doc = iframe.contentDocument
      const marker = doc?.querySelector(markerSelector)
      if (!doc || !marker) throw new Error(`iframe 内容还没加载出 ${markerSelector}`)
      return doc
    },
    { timeout, interval: 50 },
  )
}

describe('楼层预览：ProductGallery 的正方形主图与绝对定位锚点条', () => {
  it('主图区宽高相等（aspect-square），锚点条 position:absolute 且贴住主图底部', async () => {
    await render(
      <MemoryRouter initialEntries={['/?kind=component&name=ProductGallery&demo=default']}>
        <PreviewComponent />
      </MemoryRouter>,
    )

    const gallery = document.querySelector('[data-ddmc-block="ProductGallery"] .aspect-square') as HTMLElement | null
    expect(gallery, '应该渲染出 ProductGallery 楼层的正方形主图容器').not.toBeNull()
    // 主图容器自身必须是 position:relative，锚点条（absolute）才会以它为定位基准，而不是掉到
    // 更外层（甚至初始包含块）去——这条直接断言不依赖任何巧合的布局对齐。
    expect(getComputedStyle(gallery!).position).toBe('relative')
    const galleryRect = gallery!.getBoundingClientRect()
    expect(galleryRect.width).toBeGreaterThan(0)
    expect(Math.abs(galleryRect.height - galleryRect.width)).toBeLessThanOrEqual(2)

    const anchorBar = gallery!.querySelector('.right-9.bottom-6') as HTMLElement | null
    expect(anchorBar, '应该找到锚点条（right-9 bottom-6）').not.toBeNull()
    expect(getComputedStyle(anchorBar!).position).toBe('absolute')
    const anchorRect = anchorBar!.getBoundingClientRect()
    expect(Math.abs(anchorRect.bottom - galleryRect.bottom)).toBeLessThanOrEqual(8)
  })
})

// 评审 Minor 3 的同类写法（2026-10-09）：查询参数 name 拿去查示例表（普通对象），name=constructor 会查到 Object 构造函数，
// 再调用它的 .find 直接抛错、预览应用崩掉；应与查不到的名字一样显示「未找到示例。」
describe('组件预览：查询参数里的组件名不是契约名', () => {
  it.each(['constructor', 'toString', 'NoSuchComponent'])('name=%s：显示「未找到示例。」，不崩', async (name) => {
    const screen = await render(
      <MemoryRouter initialEntries={[`/?kind=component&name=${name}&demo=default`]}>
        <PreviewComponent />
      </MemoryRouter>,
    )
    await expect.element(screen.getByText('未找到示例。')).toBeInTheDocument()
  })
})

describe('页面预览：product-detail 的沉浸式头部与 HomeIndicator', () => {
  it('沉浸式头部 position:absolute 贴顶，HomeIndicator 贴住设备框底部（设备框整屏高 = layout.screen.height）', async () => {
    await render(
      <MemoryRouter initialEntries={['/?kind=page&id=product-detail']}>
        <PreviewPage />
      </MemoryRouter>,
    )

    const device = document.querySelector('[data-ddmc-device]') as HTMLElement | null
    expect(device, '应该渲染出 DeviceProvider 的手机框容器').not.toBeNull()
    // 手机框容器自己必须是 position:relative，否则内部 absolute 定位的沉浸式头部会脱离它，
    // 落到初始包含块——之后的 top 对齐断言可能因为"设备框恰好也在页面顶部"而巧合通过，
    // 这条直接断言不依赖任何巧合。
    expect(getComputedStyle(device!).position).toBe('relative')
    const deviceRect = device!.getBoundingClientRect()
    expect(Math.abs(deviceRect.height - DEVICE.height)).toBeLessThanOrEqual(2)

    const templateRoot = document.querySelector('[data-ddmc-template="secondary"]') as HTMLElement | null
    expect(templateRoot, '应该渲染出 secondary 骨架的根节点').not.toBeNull()
    expect(getComputedStyle(templateRoot!).position).toBe('relative')

    const header = templateRoot!.querySelector('.absolute.top-0') as HTMLElement | null
    expect(header, '应该找到沉浸式头部包裹层（absolute inset-x-0 top-0）').not.toBeNull()
    expect(getComputedStyle(header!).position).toBe('absolute')
    const headerRect = header!.getBoundingClientRect()
    expect(Math.abs(headerRect.top - deviceRect.top)).toBeLessThanOrEqual(2)

    const homeIndicator = document.querySelector('[data-ddmc-component="HomeIndicator"]') as HTMLElement | null
    expect(homeIndicator, '应该渲染出 HomeIndicator').not.toBeNull()
    const homeRect = homeIndicator!.getBoundingClientRect()
    expect(Math.abs(homeRect.bottom - deviceRect.bottom)).toBeLessThanOrEqual(2)
  })
})

// 设计负责人 2026-10-14：页面预览的手机外壳改为 iPhone 16 Pro 外观、去掉顶部的灵动岛——页面状态栏 StatusBar 自己画的灵动岛胶囊在外壳里隐藏、保留占位。
// 文档站的外壳画在父文档（页面详情、页面总览卡片），页面在预览 iframe 里，父文档的样式与 React 上下文都进不了 iframe：外壳那两处给预览地址加 shell=1，
// 预览页按它把页面放进 InDeviceShell（@ddmc-ds/ui/device-shell）。不带 shell 的预览（单独打开、组件页的 StatusBar 示例）照旧显示胶囊。
describe('页面预览：地址带 shell=1（在手机外壳的屏幕里）时隐藏状态栏的灵动岛、保留占位', () => {
  /** 状态栏里各部分相对状态栏左上角的位置与大小：灵动岛胶囊、时间、三个图标 */
  function statusBarLayout(bar: Element) {
    const base = bar.getBoundingClientRect()
    const box = (element: Element) => {
      const r = element.getBoundingClientRect()
      return [r.left - base.left, r.top - base.top, r.width, r.height]
    }
    return { island: box(bar.querySelector('[data-part="dynamic-island"]')!), time: box(bar.querySelector('span')!), icons: [...bar.querySelectorAll('svg')].map(box) }
  }

  it('shell=1：胶囊不可见，胶囊、时间与图标的位置和不带 shell 时一样；不带 shell：照旧显示', async () => {
    const screen = await render(
      <>
        <div data-testid="shell">
          <MemoryRouter initialEntries={['/?kind=page&id=cart&shell=1']}>
            <PreviewPage />
          </MemoryRouter>
        </div>
        <div data-testid="plain">
          <MemoryRouter initialEntries={['/?kind=page&id=cart']}>
            <PreviewPage />
          </MemoryRouter>
        </div>
      </>,
    )
    const bar = (id: string) => screen.container.querySelector<HTMLElement>(`[data-testid="${id}"] [data-ddmc-component="StatusBar"]`)
    await vi.waitFor(() => {
      if (!bar('shell') || !bar('plain')) throw new Error('页面还没画出状态栏')
    })
    const island = (id: string) => bar(id)!.querySelector<HTMLElement>('[data-part="dynamic-island"]')
    expect(island('shell'), '胶囊带 data-part="dynamic-island"').not.toBeNull()
    expect(getComputedStyle(island('shell')!).visibility, 'shell=1：隐藏').toBe('hidden')
    expect(getComputedStyle(island('plain')!).visibility, '不带 shell：照旧显示').toBe('visible')
    expect(getComputedStyle(island('plain')!).backgroundColor, '不带 shell：照旧是黑色胶囊').toBe('rgb(0, 0, 0)')
    expect(statusBarLayout(bar('shell')!).icons).toHaveLength(3)
    expect(statusBarLayout(bar('shell')!), '占位不变').toEqual(statusBarLayout(bar('plain')!))
  })

  it('组件预览（StatusBar 的示例）不在外壳里：胶囊照旧显示', async () => {
    await render(
      <MemoryRouter initialEntries={['/?kind=component&name=StatusBar&demo=light']}>
        <PreviewComponent />
      </MemoryRouter>,
    )
    await vi.waitFor(() => {
      if (!document.querySelector('[data-ddmc-component="StatusBar"] [data-part="dynamic-island"]')) throw new Error('还没画出状态栏的胶囊')
    })
    expect(getComputedStyle(document.querySelector('[data-ddmc-component="StatusBar"] [data-part="dynamic-island"]')!).visibility).toBe('visible')
  })
})

describe('组件预览：HeroUI 风格——按层区分尺寸行为', () => {
  it(
    'ui 层（Button）：预览 iframe 比旧的 420px 固定高度矮，且按钮在 iframe 内水平居中',
    async () => {
      const screen = await render(
        <MemoryRouter initialEntries={['/components/Button']}>
          <App />
        </MemoryRouter>,
      )
      const iframeLocator = screen.getByTitle('组件预览')
      await expect.element(iframeLocator).toBeInTheDocument()
      const iframe = iframeLocator.element() as HTMLIFrameElement
      const doc = await waitForIframeReady(iframe, '[data-ddmc-component="Button"]', 10000)

      await vi.waitFor(() => {
        expect(iframe.getBoundingClientRect().height).toBeLessThan(OLD_FIXED_HEIGHT)
      })

      const button = doc.querySelector('[data-ddmc-component="Button"]') as HTMLElement
      const buttonRect = button.getBoundingClientRect()
      const innerWidth = doc.documentElement.clientWidth
      const buttonCenterX = buttonRect.left + buttonRect.width / 2
      expect(Math.abs(buttonCenterX - innerWidth / 2)).toBeLessThanOrEqual(2)
    },
    15000,
  )

  it(
    '楼层层（ProductGallery）：预览 iframe 保持设备宽度（layout.screen.width）、按内容高度自适应（不是固定 420）',
    async () => {
      const screen = await render(
        <MemoryRouter initialEntries={['/components/ProductGallery']}>
          <App />
        </MemoryRouter>,
      )
      const iframeLocator = screen.getByTitle('组件预览')
      await expect.element(iframeLocator).toBeInTheDocument()
      const iframe = iframeLocator.element() as HTMLIFrameElement
      await waitForIframeReady(iframe, '[data-ddmc-block="ProductGallery"]', 10000)

      await vi.waitFor(() => {
        const height = iframe.getBoundingClientRect().height
        // 默认示例的主图是正方形（边长≈设备宽度，现为 390），比旧的固定 420 矮，且明显不是「被夹到最小高度」。
        expect(height).toBeLessThan(OLD_FIXED_HEIGHT)
        expect(height).toBeGreaterThan(200)
      })
      expect(iframe.getBoundingClientRect().width).toBeCloseTo(DEVICE.width, 0)
    },
    15000,
  )

  it(
    '骨架层（SecondaryTemplate）：预览 iframe 保持完整的设备高度（layout.screen.height），不按内容裁剪',
    async () => {
      const screen = await render(
        <MemoryRouter initialEntries={['/components/SecondaryTemplate']}>
          <App />
        </MemoryRouter>,
      )
      const iframeLocator = screen.getByTitle('组件预览')
      await expect.element(iframeLocator).toBeInTheDocument()
      const iframe = iframeLocator.element() as HTMLIFrameElement
      await waitForIframeReady(iframe, '[data-ddmc-template="secondary"]', 10000)
      expect(iframe.getBoundingClientRect().height).toBeCloseTo(DEVICE.height, 0)
    },
    15000,
  )
})
