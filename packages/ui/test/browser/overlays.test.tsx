import { describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { DeviceProvider, useDeviceContainer } from '../../src/device/index.js'
import { Sheet } from '../../src/sheet/Sheet.js'
import { sheetContract, sheetDemos } from '../../src/sheet/index.js'
import { showToast } from '../../src/toast/index.js'

describe('useDeviceContainer', () => {
  it('没有 DeviceProvider 时返回 document.body', async () => {
    function Probe() {
      const container = useDeviceContainer()
      return <span>{container === document.body ? '命中 body' : '其他容器'}</span>
    }
    const screen = await render(<Probe />)
    await expect.element(screen.getByText('命中 body')).toBeInTheDocument()
  })
})

describe('Sheet（半屏面板）', () => {
  it('打开时面板元素是设备容器的后代（带观测标记）', async () => {
    const onClose = vi.fn()
    await render(
      <DeviceProvider>
        <Sheet visible title="优惠明细" onClose={onClose}>
          <div>面板内容</div>
        </Sheet>
      </DeviceProvider>,
    )

    const device = document.querySelector('[data-ddmc-device]')
    expect(device).not.toBeNull()

    const panel = device!.querySelector(`[data-ddmc-component="${sheetContract.name}"]`)
    expect(panel).not.toBeNull()
    expect(panel!.getAttribute('data-ddmc-version')).toBe(sheetContract.version)
  })

  it('点遮罩触发 onClose', async () => {
    const onClose = vi.fn()
    await render(
      <DeviceProvider>
        <Sheet visible title="优惠明细" onClose={onClose}>
          <div>面板内容</div>
        </Sheet>
      </DeviceProvider>,
    )

    const mask = document.querySelector('.adm-mask')
    expect(mask).not.toBeNull()
    ;(mask as HTMLElement).click()

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('点关闭图标触发 onClose', async () => {
    const onClose = vi.fn()
    const screen = await render(
      <DeviceProvider>
        <Sheet visible title="优惠明细" onClose={onClose}>
          <div>面板内容</div>
        </Sheet>
      </DeviceProvider>,
    )

    await screen.getByRole('button', { name: '关闭' }).click()

    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('showToast', () => {
  it('挂载到当前设备容器；duration 后消失', async () => {
    await render(
      <DeviceProvider>
        <div>宿主页面</div>
      </DeviceProvider>,
    )
    const device = document.querySelector('[data-ddmc-device]')
    expect(device).not.toBeNull()

    showToast('已加入购物车', { duration: 80 })

    await expect.element(page.getByText('已加入购物车')).toBeInTheDocument()
    expect(device!.querySelector('.adm-toast-mask')).not.toBeNull()

    await expect.element(page.getByText('已加入购物车')).not.toBeInTheDocument()
  })
})

describe('组件示例截图基准（375 宽视口）', () => {
  it('sheet：打开态（自适应高度）', async () => {
    await page.viewport(375, 812)
    const demo = sheetDemos[0]!
    const screen = await render(<>{demo.render()}</>)
    await expect.element(screen.locator).toMatchScreenshot('sheet-auto')
  })
})
