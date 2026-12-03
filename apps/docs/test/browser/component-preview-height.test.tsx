// 设计负责人 2026-10-14：「去掉组件画布内的设备外壳，否则会产生滚动条」。
//
// 原因：组件示例预览的 iframe 高度取示例内容的实测高度（按钮页「用法」预览 78），而 PreviewComponent 把示例包在 DeviceProvider 里，
// 设备容器固定 844 高，iframe 里的文档因此是 844，比 iframe 高出一大截——滚轮一滚，容器下面的空白被滚上来，组件被滚走一截，右边出现滚动条。
// 修法：非骨架的示例（含「未找到示例」）用 `<DeviceProvider size="content">`，容器宽度仍是设备宽度，高度跟着内容走；骨架整屏布局，保持整屏。
// 弹窗类示例（Dialog、Sheet、Toast、Menu、ImageViewer）自己在里面又包了一层整屏的 DeviceProvider（遮罩要铺满一整屏才有意义），
// 那一层不动，外层跟着内容（含那一层）走。骨架 SheetTemplate 里面也有一层整屏的 DeviceProvider，但它是骨架，走整屏分支：外层也是整屏，不跟着内容走。
//
// 设计负责人 2026-10-14「弹窗示例的白边也修一下」：测量盒子的直接子元素是整屏设备容器时不加预览内边距（24），这层整屏容器占满 390 宽，
// iframe 高度就是 844（原来是 342 宽的 flex 子项、iframe 高 892，遮罩四周露出一圈白边）；普通组件示例仍有 24 的内边距。见下面「弹窗类示例：整屏容器占满预览」。
//
// 设计负责人 2026-10-14「弹窗组件画布内的设备和透明遮罩去掉，仅保留弹窗本身即可」，同日「其他浮层组件也一起改」：Dialog、Sheet、Toast、Menu 的示例套上
// 「浮层就地展示」（@ddmc-ds/ui/overlay-in-place），画布里只有组件自己画的东西——没有遮罩、没有整屏容器，四周是普通组件那样的预览内边距 24
// （半屏面板左右不留，宽度仍是设备宽），iframe 高度跟着组件走。ImageViewer 本身是整屏组件，照旧整屏。见下面「浮层示例：画布里只有组件本身」。
//
// 这里用真实的 ExamplePreview（真实 iframe + 真实的 postMessage 高度上报），和文档站里用户看到的一样；断言的是 iframe 里文档的滚动事实，
// 不是某个类名。scrollTop 设成 100 再读回：能滚的文档读回 100，滚不动的读回 0。
import { values } from '@ddmc-ds/tokens'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from 'vitest-browser-react'
import { PREVIEW_HEIGHT_MESSAGE } from '../../src/preview/message.js'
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

afterEach(async () => {
  for (const frame of document.querySelectorAll('iframe')) frame.src = 'about:blank'
  await cleanup()
})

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

// 设计负责人 2026-10-14「弹窗示例的白边也修一下」：弹窗类示例自己在里面包了一层整屏 DeviceProvider（390×844，遮罩要铺满一整屏）。预览入口的测量盒子原来
// 对 ui/biz 层示例一律加 24 的内边距，这层整屏容器成了 342 宽的 flex 子项，iframe 高 892（844 + 48），遮罩四周露出一圈白边。
// 现在测量盒子的直接子元素是整屏设备容器（[data-ddmc-device]）时不加内边距：整屏容器占满 iframe（390×844，左上角在 0,0），iframe 高度就是 844。
// 同日 Dialog、Sheet、Toast、Menu 改成就地展示（见下一个 describe），仍是整屏的只剩 ImageViewer（本身就是整屏组件，黑底是它自己的界面）。
// 断言的是几何事实（整屏容器相对 iframe 视口的位置与尺寸、iframe 的高度、文档与外层容器的滚动），不是某个类名。
describe('整屏组件示例（ImageViewer）：整屏容器占满预览，四周没有白边（设计负责人 2026-10-14）', () => {
  it.each([
    ['ImageViewer', 'single'],
    ['ImageViewer', 'multi'],
  ])(
    '%s（%s）：整屏容器宽 = iframe 宽、左上角在 (0,0)、高 844；iframe 高 844；文档滚不动；外层容器没有可滚的内容',
    async (name, demo) => {
      // 等到里面那层整屏容器出现（嵌套的两层 [data-ddmc-device]）；Toast、Menu 的浮层 DOM 不带观测标记，不等浮层本身，容器几何与它无关
      const mounted = await mountPreview(name, demo, false, '[data-ddmc-device] [data-ddmc-device]')
      const devices = devicesIn(mounted.doc)
      expect(devices, '外层（预览入口包的）一层 + 示例自己的整屏一层').toHaveLength(2)
      const [outer, inner] = devices
      const frameRect = mounted.frame.getBoundingClientRect()
      const rect = inner!.getBoundingClientRect()
      // 一条断言列全：iframe 宽高、整屏容器相对 iframe 视口的位置与尺寸（改前是 iframe 892 高、整屏容器 (24,24) 342 宽，差别一眼看全）
      expect(
        { iframe: [frameRect.width, frameRect.height], device: [rect.left, rect.top, rect.width, rect.height] },
        '示例自己包的整屏容器占满 iframe：iframe 390×844（没有预览内边距的 2×24）；整屏容器左上角在 (0,0)，宽 = iframe 宽，高 = 整屏高',
      ).toEqual({ iframe: [DEVICE.width, DEVICE.height], device: [0, 0, DEVICE.width, DEVICE.height] })
      expect(outer!.getBoundingClientRect().height, '外层跟着内容走，内容就是里面那个整屏容器').toBe(DEVICE.height)
      expectNotScrollable(mounted)
      expect(outer!.scrollHeight, '外层设备容器没有可滚的内容').toBeLessThanOrEqual(outer!.clientHeight)
      expect(outer!.scrollTop, '外层设备容器没有被滚动').toBe(0)
    },
    30_000,
  )

  it(
    '普通组件示例（Button）仍有预览内边距 24：测量盒子四边内边距都是 24，示例上沿离 iframe 顶 24，iframe 高 = 示例高 + 2×24',
    async () => {
      const mounted = await mountPreview('Button', 'default', false, '[data-ddmc-component="Button"]')
      const padding = values.space['24']
      const box = devicesIn(mounted.doc)[0]!.firstElementChild!
      const style = mounted.doc.defaultView!.getComputedStyle(box)
      expect([style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft], '测量盒子四边内边距').toEqual([padding, padding, padding, padding])
      const button = mounted.doc.querySelector('[data-ddmc-component="Button"]')!.getBoundingClientRect()
      const gap = Number.parseFloat(padding)
      expect(button.top, '示例上沿离 iframe 顶是内边距').toBe(gap)
      expect(mounted.frame.getBoundingClientRect().height, 'iframe 高度 = 示例高度 + 上下内边距').toBeCloseTo(button.height + 2 * gap, 0)
      expectNotScrollable(mounted)
    },
    30_000,
  )

  it(
    'biz 层示例（ProductCard）也仍有预览内边距 24（只有直接子元素是整屏设备容器时才去掉）',
    async () => {
      const mounted = await mountPreview('ProductCard', 'default', false, '[data-ddmc-component="ProductCard"]')
      const box = devicesIn(mounted.doc)[0]!.firstElementChild!
      expect(mounted.doc.defaultView!.getComputedStyle(box).paddingLeft).toBe(values.space['24'])
      expect(mounted.doc.querySelector('[data-ddmc-component="ProductCard"]')!.getBoundingClientRect().top, '示例上沿离 iframe 顶是内边距').toBe(Number.parseFloat(values.space['24']))
    },
    30_000,
  )
})

// 设计负责人 2026-10-14「弹窗组件画布内的设备和透明遮罩去掉，仅保留弹窗本身即可」，同日「其他浮层组件也一起改」：Dialog、Sheet、Toast、Menu 的示例在预览入口里
// 套上「浮层就地展示」（@ddmc-ds/ui/overlay-in-place）。示例源码不变（还是 <DeviceProvider><Dialog visible … /></DeviceProvider> 这样），画布里：
// 没有遮罩（Dialog 的 data-ddmc-dialog-mask、antd 的 .adm-mask），没有 844 高的整屏容器（示例自己那层设备容器按内容定高），只有组件自己画的那一块——
// 弹窗卡片、提示气泡、菜单（三角箭头 + 卡片）、半屏面板；那一块上沿离 iframe 顶 24、下沿离 iframe 底 24，iframe 高度 = 那一块的高 + 2×24（上报前向上取整），文档滚不动；
// 焦点不移进去（外壳里的 iframe 抢焦点会把文档站页面滚到它那里）。左右：弹窗卡片、气泡、菜单与普通组件一样四边内边距 24、水平居中；
// 半屏面板左右不留内边距，宽度就是设备宽（设计负责人：「宽度仍是设备宽 390」），从 iframe 左边开始。Dialog 六个示例都量（「用法」预览就是第一个示例 feedback）。
type InPlaceCanvas = 'padded' | 'full-width'
/** 画布里看到的那一块：弹窗卡片、半屏面板（观测标记就在面板根节点上）、菜单（观测标记在卡片上，取它的父级——三角箭头 + 卡片）、提示气泡（观测标记是隐藏的占位 span，取气泡） */
const SHOWN_PART: Record<string, { marker: string; pick: (doc: Document) => HTMLElement }> = {
  Dialog: { marker: '[data-ddmc-component="Dialog"]', pick: (doc) => doc.querySelector<HTMLElement>('[data-ddmc-component="Dialog"]')! },
  Sheet: { marker: '[data-ddmc-component="Sheet"]', pick: (doc) => doc.querySelector<HTMLElement>('[data-ddmc-component="Sheet"]')! },
  Menu: { marker: '[data-ddmc-component="Menu"]', pick: (doc) => doc.querySelector<HTMLElement>('[data-ddmc-component="Menu"]')!.parentElement! },
  Toast: { marker: '.adm-toast-main', pick: (doc) => doc.querySelector<HTMLElement>('.adm-toast-main')! },
}

describe('浮层示例：画布里只有组件本身，没有整屏容器与遮罩（设计负责人 2026-10-14）', () => {
  it.each<[string, string, InPlaceCanvas]>([
    ...(['feedback', 'confirm', 'input', 'stacked', 'multi-actions', 'scrollable'] as const).map((demo): [string, string, InPlaceCanvas] => ['Dialog', demo, 'padded']),
    ['Toast', 'basic', 'padded'],
    ['Menu', 'default', 'padded'],
    ['Sheet', 'auto', 'full-width'],
    ['Sheet', 'max85', 'full-width'],
  ])(
    '%s（%s）：没有遮罩、没有整屏容器；那一块上下各离 iframe 边 24，iframe 高 = 它的高 + 2×24；左右按 %s 排；文档滚不动；焦点不在里面',
    async (name, demo, canvas) => {
      const { marker, pick } = SHOWN_PART[name]!
      const mounted = await mountPreview(name, demo, false, marker)
      const { doc, frame } = mounted
      expect(doc.querySelector('[data-ddmc-dialog-mask]'), '没有 Dialog 的遮罩').toBeNull()
      expect(doc.querySelector('.adm-mask'), '没有 antd 的遮罩').toBeNull()
      const heights = devicesIn(doc).map((el) => el.getBoundingClientRect().height)
      expect(heights.length, '外层（预览入口包的）一层 + 示例自己的一层').toBe(2)
      for (const height of heights) expect(height, `设备容器都按内容定高，没有整屏高的（${heights.join('、')}）`).toBeLessThan(DEVICE.height)
      const padding = values.space['24']
      const gap = Number.parseFloat(padding)
      const box = devicesIn(doc)[0]!.firstElementChild!
      const style = doc.defaultView!.getComputedStyle(box)
      const side = canvas === 'padded' ? padding : '0px'
      expect([style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft], '测量盒子的内边距：上下 24；左右普通组件那样 24，半屏面板 0').toEqual([padding, side, padding, side])
      const part = pick(doc).getBoundingClientRect()
      const frameRect = frame.getBoundingClientRect()
      expect(part.top, '上沿离 iframe 顶是预览内边距').toBe(gap)
      expect(frameRect.height, 'iframe 高 = 它的高 + 上下内边距（上报前向上取整）').toBe(Math.ceil(part.height + 2 * gap))
      expect(frameRect.height - part.bottom, '下沿离 iframe 底是预览内边距（取整多出的不到 1px 除外）').toBeGreaterThanOrEqual(gap)
      expect(frameRect.height - part.bottom).toBeLessThan(gap + 1)
      if (canvas === 'padded') {
        expect(part.left, '水平居中').toBeCloseTo(frameRect.width - part.right, 5)
      } else {
        expect([part.left, part.width], '半屏面板从 iframe 左边开始，宽度是设备宽').toEqual([0, DEVICE.width])
      }
      expectNotScrollable(mounted)
      expect(pick(doc).contains(doc.activeElement), '焦点没有移进去').toBe(false)
      // 设计负责人 2026-10-14「画布改用页面底色」：页面底色画在父文档的预览舞台与设备框上（见 component-stage.test.tsx），iframe 里面保持透明，
      // 不在 iframe 里另涂一块 390 宽的底
      const transparent = 'rgba(0, 0, 0, 0)'
      const view = doc.defaultView!
      expect(
        [doc.documentElement, doc.body, ...devicesIn(doc), box].map((el) => view.getComputedStyle(el).backgroundColor),
        'iframe 里的 html、body、两层设备容器、测量盒子都没有底色',
      ).toEqual(Array(5).fill(transparent))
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

// 评审（2026-10-14）：弹窗示例打开后焦点移进浮层（「关闭」按钮）。原来外层设备容器固定 844 高、内容 892 高（里面整屏容器 844 + 预览内边距 48），
// 浏览器把 overflow: hidden 的外层容器滚动了 12px——内容上移、关闭按钮被裁。外层跟着内容走之后，外层与内容一样高，没有东西可滚；
// 弹窗类示例不再加预览内边距之后，外层与内容都是 844（里面那层整屏容器），这条仍然成立。
describe('弹窗示例：外层设备容器不会被焦点滚动', () => {
  it('ImageViewer 的 single：焦点进了浮层之后，外层设备容器 scrollHeight 不大于 clientHeight、scrollTop 为 0', async () => {
    const mounted = await mountPreview('ImageViewer', 'single', false, '[data-ddmc-component="ImageViewer"]')
    const [outer] = devicesIn(mounted.doc)
    // 焦点移进浮层之后才有可能被滚动：等焦点落到外层设备容器里面的元素上，再读（没等的话，改前的代码也会读到 0，守不住）
    await vi.waitFor(() => expect(outer!.contains(mounted.doc.activeElement) && mounted.doc.activeElement !== outer, '焦点已经移进浮层').toBe(true), { timeout: 10_000, interval: 50 })
    await new Promise((resolve) => setTimeout(resolve, 300))
    expect(outer!.scrollHeight, '外层设备容器没有可滚的内容').toBeLessThanOrEqual(outer!.clientHeight)
    expect(outer!.scrollTop, '外层设备容器没有被焦点滚动').toBe(0)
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
