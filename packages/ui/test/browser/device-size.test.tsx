// 接手 T2（设计负责人 2026-09-30 决定 D-7）：设计系统的参考机型由 375×812 改为 390×844，与 Figma DDMC APP UI Kits
// 的帧一致。这是全仓库唯一写着 390×844 这两个数的测试：其余浏览器测试的视口一律从 layout.screen 取（DEVICE），
// 参考机型再变时只改设计变量和这里（tools/structure/test/device-viewport.test.ts 拦截写死的视口）。
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { values } from '@ddmc-ds/tokens'
import { DeviceProvider } from '../../src/index.js'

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
