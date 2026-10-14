// 接手 T2（设计负责人 2026-09-30 决定 D-7）：设计系统的参考机型由 375×812 改为 390×844，与 Figma DDMC APP UI Kits 的帧一致。
// 浏览器测试的视口一律从 layout.screen 取（DEVICE），不写死数字（守卫 tools/structure/test/device-viewport.test.ts）。但下面这些
// 断言按接手计划写了字面值 390/844——正因为是字面值，改设计变量之前它们能先失败（RED）。参考机型再变时，除了设计变量本身
// （packages/tokens/src/semantic/layout.json 的 screen.width/height），要一起改的就是这些断言（行号以接手 T2 修复轮 1 为准）：
//   - 本文件：「layout.screen 是 390×844」「DeviceProvider 的手机框按 layout.screen 渲染成 390×844」两条；
//   - packages/blocks/test/browser/blocks.test.tsx:130、:144：一级页、二级页骨架根节点整屏；
//   - apps/docs/test/browser/pages-overview.test.tsx:135：页面总览缩略图 iframe 缩放前的尺寸；
//   - apps/export/test/export.test.ts:122、:129、:132-133：查看器默认屏宽 390 与「390」按钮（「375」对照档不随参考机型变）；
//   - apps/docs/test/browser/component-page.test.tsx:239-258（文档站分支的文件）：用 390×844 覆盖 layout.screen，D-7 之后等于
//     默认值，要换成与默认值不同的尺寸才测得出「跟随」（T2 评审 M-4，转给文档站分支）。
// 各浏览器测试 DEVICE 常量上方注释里的「D-7 起为 390×844」只是说明，换机型时顺手改；守卫规则用例里的 375/390 只是举例，不用改。
import { describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { values } from '@ddmc-ds/tokens'
import { DeviceProvider, useDeviceContainer } from '../../src/index.js'

const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

describe('参考机型（设计负责人 2026-09-30 决定 D-7）', () => {
  it('layout.screen 是 390×844', () => {
    expect(DEVICE).toEqual({ width: 390, height: 844 })
  })

  it('DeviceProvider 的手机框按 layout.screen 渲染成 390×844', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(
      <DeviceProvider>
        <div />
      </DeviceProvider>,
    )
    const rect = screen.container.querySelector('[data-ddmc-device]')!.getBoundingClientRect()
    expect([rect.width, rect.height]).toEqual([390, 844])
  })
})

// 设计负责人 2026-10-14：「去掉组件画布内的设备外壳，否则会产生滚动条」。文档站的组件示例预览是一个 iframe，高度取示例内容的实测高度；
// 设备容器固定 844 高的话，iframe 里的文档比 iframe 高出一大截，滚轮一滚就把组件滚走、右边出现滚动条。`size="content"` 让容器高度跟着内容走；
// 默认值不变（截图测试、页面预览、导出都靠整屏 390×844），所以这里两头都钉：默认还是整屏、content 才跟着内容。
// 这几条测的是 size，不是参考机型：宽高都取 DEVICE（layout.screen），不钉 D-7 的字面值，参考机型再变时不用跟着改（上面清单里只有前两条字面值断言要改）。
describe('DeviceProvider 的 size（2026-10-14）', () => {
  /** 内容高度取一个与整屏高差得远的值，且不是 0——容器被写成固定高度时读到的是整屏高，不会碰巧相等 */
  const CONTENT_HEIGHT = 120

  it('不传 size 与 size="screen" 一样，都是整屏（layout.screen 的宽 × 高）', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(
      <>
        <DeviceProvider>
          <div style={{ height: CONTENT_HEIGHT }} />
        </DeviceProvider>
        <DeviceProvider size="screen">
          <div style={{ height: CONTENT_HEIGHT }} />
        </DeviceProvider>
      </>,
    )
    const rects = [...screen.container.querySelectorAll('[data-ddmc-device]')].map((el) => el.getBoundingClientRect())
    expect(rects).toHaveLength(2)
    expect(rects.map((rect) => [rect.width, rect.height])).toEqual([
      [DEVICE.width, DEVICE.height],
      [DEVICE.width, DEVICE.height],
    ])
  })

  it('size="content"：宽度仍是 layout.screen.width，高度等于内容高度，不固定成整屏高', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(
      <DeviceProvider size="content">
        <div style={{ height: CONTENT_HEIGHT }} />
      </DeviceProvider>,
    )
    const rect = screen.container.querySelector('[data-ddmc-device]')!.getBoundingClientRect()
    expect([rect.width, rect.height]).toEqual([DEVICE.width, CONTENT_HEIGHT])
  })

  it('size="content"：内容比一屏还高时容器跟着变高，不被夹在整屏高', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const tall = DEVICE.height + CONTENT_HEIGHT
    const screen = await render(
      <DeviceProvider size="content">
        <div style={{ height: tall }} />
      </DeviceProvider>,
    )
    const rect = screen.container.querySelector('[data-ddmc-device]')!.getBoundingClientRect()
    expect([rect.width, rect.height]).toEqual([DEVICE.width, tall])
  })

  it('size="content"：relative + overflow hidden、data-ddmc-device、data-theme 照旧，浮层照样挂在这个容器里', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    let mounted: HTMLElement | undefined
    function Probe() {
      mounted = useDeviceContainer()
      return null
    }
    const screen = await render(
      <DeviceProvider size="content" theme="dark">
        <div style={{ height: CONTENT_HEIGHT }} />
        <Probe />
      </DeviceProvider>,
    )
    const device = screen.container.querySelector<HTMLElement>('[data-ddmc-device]')!
    expect(getComputedStyle(device).position).toBe('relative')
    expect(getComputedStyle(device).overflow).toBe('hidden')
    expect(device.getAttribute('data-theme')).toBe('dark')
    await vi.waitFor(() => expect(mounted).toBe(device))
  })
})
