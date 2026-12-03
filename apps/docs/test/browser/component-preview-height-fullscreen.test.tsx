// 设计负责人 2026-10-14「弹窗示例的白边也修一下」：测量盒子的直接子元素是整屏设备容器（[data-ddmc-device]）时不加内边距：
// 整屏容器占满 iframe（390×844，左上角在 0,0），iframe 高度就是 844。
// 同日 Dialog、Sheet、Toast、Menu 改成就地展示（见 component-preview-height-{dialogs,overlays}.test.tsx），
// 仍是整屏的只剩 ImageViewer（本身就是整屏组件，黑底是它自己的界面）。
import { values } from '@ddmc-ds/tokens'
import { describe, expect, it, vi } from 'vitest'
import { DEVICE, devicesIn, expectNotScrollable, mountPreview } from './preview-height-helpers.js'

describe('整屏组件示例（ImageViewer）：整屏容器占满预览，四周没有白边（设计负责人 2026-10-14）', () => {
  it.each([
    ['ImageViewer', 'single'],
    ['ImageViewer', 'multi'],
  ])(
    '%s（%s）：整屏容器宽 = iframe 宽、左上角在 (0,0)、高 844；iframe 高 844；文档滚不动；外层容器没有可滚的内容',
    async (name, demo) => {
      const mounted = await mountPreview(name, demo, false, '[data-ddmc-device] [data-ddmc-device]')
      const devices = devicesIn(mounted.doc)
      expect(devices, '外层（预览入口包的）一层 + 示例自己的整屏一层').toHaveLength(2)
      const [outer, inner] = devices
      const frameRect = mounted.frame.getBoundingClientRect()
      const rect = inner!.getBoundingClientRect()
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

// 评审（2026-10-14）：弹窗示例打开后焦点移进浮层（「关闭」按钮）。外层跟着内容走之后，外层与内容一样高，没有东西可滚
describe('弹窗示例：外层设备容器不会被焦点滚动', () => {
  it('ImageViewer 的 single：焦点进了浮层之后，外层设备容器 scrollHeight 不大于 clientHeight、scrollTop 为 0', async () => {
    const mounted = await mountPreview('ImageViewer', 'single', false, '[data-ddmc-component="ImageViewer"]')
    const [outer] = devicesIn(mounted.doc)
    await vi.waitFor(() => expect(outer!.contains(mounted.doc.activeElement) && mounted.doc.activeElement !== outer, '焦点已经移进浮层').toBe(true), { timeout: 10_000, interval: 50 })
    await new Promise((resolve) => setTimeout(resolve, 300))
    expect(outer!.scrollHeight, '外层设备容器没有可滚的内容').toBeLessThanOrEqual(outer!.clientHeight)
    expect(outer!.scrollTop, '外层设备容器没有被焦点滚动').toBe(0)
  }, 30_000)
})
