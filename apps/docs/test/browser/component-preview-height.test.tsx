// 设计负责人 2026-10-14：「去掉组件画布内的设备外壳，否则会产生滚动条」。
//
// 原因：组件示例预览的 iframe 高度取示例内容的实测高度（按钮页「用法」预览 78），而 PreviewComponent 把示例包在 DeviceProvider 里，
// 设备容器固定 844 高，iframe 里的文档因此是 844，比 iframe 高出一大截——滚轮一滚，容器下面的空白被滚上来，组件被滚走一截，右边出现滚动条。
// 修法：非骨架的示例（含「未找到示例」）用 `<DeviceProvider size="content">`，容器宽度仍是设备宽度，高度跟着内容走；骨架整屏布局，保持整屏。
// 弹窗类示例（Dialog、Sheet、Toast、Menu、ImageViewer、骨架 SheetTemplate）自己在里面又包了一层整屏的 DeviceProvider（遮罩要铺满一整屏才有意义），
// 那一层不动，外层跟着内容（含那一层）走。
//
// 这里用真实的 ExamplePreview（真实 iframe + 真实的 postMessage 高度上报），和文档站里用户看到的一样；断言的是 iframe 里文档的滚动事实，
// 不是某个类名。scrollTop 设成 100 再读回：能滚的文档读回 100，滚不动的读回 0。
import { values } from '@ddmc-ds/tokens'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { PreviewComponent } from '../../src/preview/PreviewComponent.js'
import { ExamplePreview } from '../../src/pages/components/ExampleCard.js'

/** 参考机型（layout.screen，D-7 起 390×844）：尺寸一律从设计变量取，不写死 */
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

interface MountedPreview {
  frame: HTMLIFrameElement
  doc: Document
}

/** 挂一个示例预览，等 iframe 里的示例画出来；非骨架还要等 iframe 的高度换成示例上报的内容高度（上报之前是最小高度，那时的读数不算数） */
async function mountPreview(contractName: string, demoName: string, isTemplate: boolean, marker: string): Promise<MountedPreview> {
  const screen = await render(<ExamplePreview contractName={contractName} demoName={demoName} isTemplate={isTemplate} title="预览" />)
  await vi.waitFor(() => expect(screen.container.querySelector('iframe')).not.toBeNull(), { timeout: 10_000, interval: 50 })
  const frame = screen.container.querySelector('iframe')!
  const doc = await vi.waitFor(
    () => {
      const d = frame.contentDocument
      if (!d?.querySelector(marker)) throw new Error(`iframe 内容还没加载出 ${marker}`)
      return d
    },
    { timeout: 15_000, interval: 50 },
  )
  if (!isTemplate) await vi.waitFor(() => expect(frame.style.height, '示例上报内容高度之后 iframe 才是内容高度').toMatch(/^[\d.]+px$/), { timeout: 10_000, interval: 50 })
  return { frame, doc }
}

/** iframe 里的文档滚不动：文档不比 iframe 高；把 scrollTop 设成 100 之后读回仍是 0 */
function expectNotScrollable({ frame, doc }: MountedPreview): void {
  const scroller = doc.scrollingElement!
  expect(scroller.scrollHeight, `文档高 ${scroller.scrollHeight} 不能比 iframe 高 ${frame.clientHeight}`).toBeLessThanOrEqual(frame.clientHeight)
  scroller.scrollTop = 100
  expect(scroller.scrollTop, '滚轮一滚也滚不动').toBe(0)
}

const devicesIn = (doc: Document) => [...doc.querySelectorAll<HTMLElement>('[data-ddmc-device]')]

describe('组件示例预览：不能被滚动（设计负责人 2026-10-14）', () => {
  it.each([
    ['ui', 'Button', 'default', '[data-ddmc-component="Button"]'],
    ['biz', 'ProductCard', 'default', '[data-ddmc-component="ProductCard"]'],
    ['blocks（非骨架）', 'ProductGallery', 'default', '[data-ddmc-block="ProductGallery"]'],
    // 楼层根节点带 mt-page-gutter（9）：外边距穿过楼层层的测量盒子（外边距折叠）算到它外面，量到的高度少 9，iframe 就比文档矮 9、又能滚，楼层底部 9 也被裁掉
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
    '弹窗类示例（Dialog 的 confirm）：自己那一层整屏容器仍是 844 高，外层跟着内容走，iframe 里照样滚不动',
    async () => {
      const mounted = await mountPreview('Dialog', 'confirm', false, '[data-ddmc-component="Dialog"]')
      expectNotScrollable(mounted)
      const devices = devicesIn(mounted.doc)
      expect(devices, '外层（预览入口包的）一层 + 示例自己的整屏一层').toHaveLength(2)
      const [outer, inner] = devices
      // 只钉高度：弹窗示例里那层容器是预览内边距（p-24）撑出来的 flex 子项，宽度会被压到 342，这是原来就有的样子，这次不动它
      expect(inner!.getBoundingClientRect().height, '示例自己包的整屏容器仍是整屏高').toBe(DEVICE.height)
      expect(outer!.getBoundingClientRect().height, '外层跟着内容走，内容就是里面那个整屏容器加上预览内边距').toBeGreaterThanOrEqual(DEVICE.height)
      expect(outer!.getBoundingClientRect().height, 'iframe 高度等于内容高度').toBeCloseTo(mounted.frame.getBoundingClientRect().height, 0)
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
