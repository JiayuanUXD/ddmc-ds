import { values } from '@ddmc-ds/tokens'
import { createElement } from 'react'
import { expect, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { ExamplePreview } from '../../src/pages/components/ExampleCard.js'

/** 参考机型（layout.screen，D-7 起 390×844）：尺寸一律从设计变量取，不写死 */
export const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

export interface MountedPreview {
  frame: HTMLIFrameElement
  doc: Document
}

/** 挂一个示例预览，等 iframe 里的示例画出来；非骨架还要等 iframe 的高度换成示例上报的内容高度（上报之前是最小高度，那时的读数不算数） */
export async function mountPreview(contractName: string, demoName: string, isTemplate: boolean, marker: string): Promise<MountedPreview> {
  const screen = await render(createElement(ExamplePreview, { contractName, demoName, isTemplate, title: '预览' }))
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
export function expectNotScrollable({ frame, doc }: MountedPreview): void {
  const scroller = doc.scrollingElement!
  expect(scroller.scrollHeight, `文档高 ${scroller.scrollHeight} 不能比 iframe 高 ${frame.clientHeight}`).toBeLessThanOrEqual(frame.clientHeight)
  scroller.scrollTop = 100
  expect(scroller.scrollTop, '滚轮一滚也滚不动').toBe(0)
}

export const devicesIn = (doc: Document) => [...doc.querySelectorAll<HTMLElement>('[data-ddmc-device]')]

export type InPlaceCanvas = 'padded' | 'full-width'

/** 画布里看到的那一块：弹窗卡片、半屏面板（观测标记就在面板根节点上）、菜单（观测标记在卡片上，取它的父级——三角箭头 + 卡片）、提示气泡（观测标记是隐藏的占位 span，取气泡） */
const SHOWN_PART: Record<string, { marker: string; pick: (doc: Document) => HTMLElement }> = {
  Dialog: { marker: '[data-ddmc-component="Dialog"]', pick: (doc) => doc.querySelector<HTMLElement>('[data-ddmc-component="Dialog"]')! },
  Sheet: { marker: '[data-ddmc-component="Sheet"]', pick: (doc) => doc.querySelector<HTMLElement>('[data-ddmc-component="Sheet"]')! },
  Menu: { marker: '[data-ddmc-component="Menu"]', pick: (doc) => doc.querySelector<HTMLElement>('[data-ddmc-component="Menu"]')!.parentElement! },
  Toast: { marker: '.adm-toast-main', pick: (doc) => doc.querySelector<HTMLElement>('.adm-toast-main')! },
}

export async function assertInPlaceOverlayPreview(name: string, demo: string, canvas: InPlaceCanvas): Promise<void> {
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
}
