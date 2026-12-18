// 设计负责人 2026-10-14：「去掉组件画布内的设备外壳，否则会产生滚动条」。
//
// 原因：组件示例预览的 iframe 高度取示例内容的实测高度（按钮页「用法」预览 78），而 PreviewComponent 把示例包在 DeviceProvider 里，
// 设备容器固定 844 高，iframe 里的文档因此是 844，比 iframe 高出一大截——滚轮一滚，容器下面的空白被滚上来，组件被滚走一截，右边出现滚动条。
// 修法：非骨架的示例（含「未找到示例」）用 `<DeviceProvider size="content">`，容器宽度仍是设备宽度，高度跟着内容走；骨架整屏布局，保持整屏。
//
// 这里用真实的 ExamplePreview（真实 iframe + 真实的 postMessage 高度上报），和文档站里用户看到的一样；断言的是 iframe 里文档的滚动事实，
// 不是某个类名。scrollTop 设成 100 再读回：能滚的文档读回 100，滚不动的读回 0。
// （其余拆分见 component-preview-height-{fullscreen,dialogs,overlays}.test.tsx，避免单文件连续挂载过多预览 iframe。）
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { PREVIEW_HEIGHT_MESSAGE } from '../../src/preview/message.js'
import { PreviewComponent } from '../../src/preview/PreviewComponent.js'
import { DEVICE, devicesIn, expectNotScrollable, mountPreview } from './preview-height-helpers.js'

describe('组件示例预览：不能被滚动（设计负责人 2026-10-14）', () => {
  it.each([
    ['ui', 'Button', 'default', '[data-ddmc-component="Button"]'],
    ['biz', 'ProductCard', 'default', '[data-ddmc-component="ProductCard"]'],
    ['blocks（非骨架）', 'ProductGallery', 'default', '[data-ddmc-block="ProductGallery"]'],
    // 楼层根节点带 mt-9（9）：外边距穿过楼层层的测量盒子（外边距折叠）算到它外面，量到的高度少 9，iframe 就比文档矮 9、又能滚，楼层底部 9 也被裁掉
    ['blocks（楼层自带页边距）', 'PromoBar', 'default', '[data-ddmc-block="PromoBar"]'],
  ])(
    '%s（%s）：文档不比 iframe 高，scrollTop 设成 100 读回 0；设备容器宽度还是设备宽度、高度是内容高度，不是整屏',
    async (_layer, name, demo, marker) => {
      const mounted = await mountPreview(name, demo, false, marker)
      expectNotScrollable(mounted)
      expect(mounted.doc.querySelector(marker)!.getBoundingClientRect().bottom, '示例的底边在 iframe 里，没被裁掉').toBeLessThanOrEqual(mounted.frame.clientHeight)
      const [device] = devicesIn(mounted.doc)
      const rect = device!.getBoundingClientRect()
      expect(rect.width, '设备容器宽度仍是 layout.screen.width').toBe(DEVICE.width)
      expect(rect.height, '设备容器高度是内容高度，小于整屏').toBeLessThan(DEVICE.height)
      expect(rect.height, '设备容器高度就是 iframe 的高度（示例上报的内容高度）').toBeCloseTo(mounted.frame.getBoundingClientRect().height, 0)
    },
    30_000,
  )

  it(
    '骨架示例（SecondaryTemplate）：仍是整屏——iframe 与设备容器都是 844 高，不跟着内容走',
    async () => {
      const mounted = await mountPreview('SecondaryTemplate', 'default', true, '[data-ddmc-template="secondary"]')
      const [device] = devicesIn(mounted.doc)
      expect(device!.getBoundingClientRect().height).toBe(DEVICE.height)
      expect(mounted.frame.getBoundingClientRect().height).toBe(DEVICE.height)
      expectNotScrollable(mounted)
    },
    30_000,
  )
})

// 评审（2026-10-14）：上报的内容高度原样当 iframe 高度，内容高度是小数时（ProductCard 的 single-col 是 236.375）iframe 的视口按整数取，
// WebKit 向下取整就会比文档矮 1px、又出现滚动条。上报前向上取整：上报的是整数，且不小于内容实际高度。
describe('组件示例预览：上报的内容高度向上取整', () => {
  it('小数高度的示例：上报的是整数、不小于内容实际高度，iframe 高度就是它', async () => {
    const reported: number[] = []
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; height?: number } | null
      if (data?.type === PREVIEW_HEIGHT_MESSAGE && typeof data.height === 'number') reported.push(data.height)
    }
    window.addEventListener('message', onMessage)
    try {
      const mounted = await mountPreview('ProductCard', 'single-col', false, '[data-ddmc-component="ProductCard"]')
      const content = mounted.doc.querySelector('[data-ddmc-device]')!.firstElementChild!.getBoundingClientRect().height
      expect(Number.isInteger(content), `前提：这个示例的内容高度本来就是小数（${content}），否则这条用例证明不了取整`).toBe(false)
      expect(reported.length, '示例上报过高度').toBeGreaterThan(0)
      const last = reported.at(-1)!
      expect(Number.isInteger(last), `上报的高度 ${last} 是整数`).toBe(true)
      expect(last, `上报的高度 ${last} 不小于内容实际高度 ${content}`).toBeGreaterThanOrEqual(content)
      expect(mounted.frame.style.height, 'iframe 高度就是上报的整数').toBe(`${last}px`)
      expectNotScrollable(mounted)
    } finally {
      window.removeEventListener('message', onMessage)
    }
  }, 30_000)
})

describe('未找到示例：设备容器也跟着内容走', () => {
  it('name 查不到：设备容器宽度是设备宽度，高度只是那一行提示的高度，不是整屏', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/?kind=component&name=NoSuchComponent&demo=default']}>
        <PreviewComponent />
      </MemoryRouter>,
    )
    await expect.element(screen.getByText('未找到示例。')).toBeInTheDocument()
    const rect = screen.container.querySelector('[data-ddmc-device]')!.getBoundingClientRect()
    expect(rect.width).toBe(DEVICE.width)
    expect(rect.height, '只有一行提示的高度').toBeLessThan(DEVICE.height / 4)
  })
})
