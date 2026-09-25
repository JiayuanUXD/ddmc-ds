import { useState } from 'react'
import { Toast as AntdToast } from 'antd-mobile'
import { values } from '@ddmc-ds/tokens'
import { describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { DeviceProvider, getDeviceContainer, useDeviceContainer } from '../../src/device/index.js'
import { Sheet } from '../../src/sheet/Sheet.js'
import { sheetContract, sheetDemos } from '../../src/sheet/index.js'
import { Toast } from '../../src/toast/Toast.js'
import { clearToast, showToast } from '../../src/toast/index.js'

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

  it('转发额外的 data-* 属性到 Popup 根节点，与 Sheet 自己的观测标记同一个元素', async () => {
    const onClose = vi.fn()
    await render(
      <DeviceProvider>
        <Sheet visible title="优惠明细" onClose={onClose} data-ddmc-template="sheet">
          <div>面板内容</div>
        </Sheet>
      </DeviceProvider>,
    )

    const device = document.querySelector('[data-ddmc-device]')
    const panel = device!.querySelector(`[data-ddmc-component="${sheetContract.name}"]`)
    expect(panel).not.toBeNull()
    // 转发的 data-* 属性与 Sheet 自己的 data-ddmc-component/data-ddmc-version 落在同一个元素上，
    // 不是隔壁一个新包出来的空壳（供骨架 defineTemplate 的 ctx.markers 使用）
    expect(panel!.getAttribute('data-ddmc-template')).toBe('sheet')
  })

  it('转发的 data-ddmc-version 与 Sheet 自己的组件版本冲突时，Sheet 自己的标记优先，不被覆盖', async () => {
    const onClose = vi.fn()
    await render(
      <DeviceProvider>
        <Sheet visible title="优惠明细" onClose={onClose} data-ddmc-version="不应该生效">
          <div>面板内容</div>
        </Sheet>
      </DeviceProvider>,
    )

    const device = document.querySelector('[data-ddmc-device]')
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

  it('键盘激活关闭按钮（聚焦后按 Enter）触发 onClose', async () => {
    const onClose = vi.fn()
    const screen = await render(
      <DeviceProvider>
        <Sheet visible title="优惠明细" onClose={onClose}>
          <div>面板内容</div>
        </Sheet>
      </DeviceProvider>,
    )

    ;(screen.getByRole('button', { name: '关闭' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{Enter}')

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('height="max85" 时面板高度约为设备容器高度的 85%', async () => {
    const onClose = vi.fn()
    await render(
      <DeviceProvider>
        <Sheet visible title="优惠券" height="max85" onClose={onClose}>
          <div>面板内容</div>
        </Sheet>
      </DeviceProvider>,
    )

    const body = document.querySelector('.adm-popup-body')
    expect(body).not.toBeNull()

    const expectedHeight = Number.parseFloat(values.layout.screen.height) * values.sheet.maxHeight
    const actualHeight = (body as HTMLElement).getBoundingClientRect().height
    expect(actualHeight).toBeGreaterThan(expectedHeight - 2)
    expect(actualHeight).toBeLessThan(expectedHeight + 2)
  })
})

describe('DeviceProvider 多实例挂载', () => {
  it('卸载最近挂载的容器后恢复为仍在挂载中的上一个容器；全部卸载后回退到 document.body', async () => {
    const a = await render(
      <DeviceProvider>
        <div>A</div>
      </DeviceProvider>,
    )
    const devicesAfterA = document.querySelectorAll('[data-ddmc-device]')
    const deviceA = devicesAfterA[devicesAfterA.length - 1] as HTMLElement
    expect(getDeviceContainer()).toBe(deviceA)

    const b = await render(
      <DeviceProvider>
        <div>B</div>
      </DeviceProvider>,
    )
    const devicesAfterB = document.querySelectorAll('[data-ddmc-device]')
    const deviceB = devicesAfterB[devicesAfterB.length - 1] as HTMLElement
    expect(deviceB).not.toBe(deviceA)
    expect(getDeviceContainer()).toBe(deviceB)

    await b.unmount()
    expect(getDeviceContainer()).toBe(deviceA)

    await a.unmount()
    expect(getDeviceContainer()).toBe(document.body)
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

describe('Toast（声明式组件）', () => {
  it('父组件无关重渲染不会重复调用 Toast.show；关闭时调用最新一次渲染传入的 onClose', async () => {
    const showSpy = vi.spyOn(AntdToast, 'show')
    const closedWithTick: number[] = []

    function Host() {
      const [tick, setTick] = useState(0)
      return (
        <DeviceProvider>
          <button onClick={() => setTick((t) => t + 1)}>tick</button>
          <Toast visible content="已收藏" duration={0} onClose={() => closedWithTick.push(tick)} />
        </DeviceProvider>
      )
    }

    const screen = await render(<Host />)
    await expect.element(page.getByText('已收藏')).toBeInTheDocument()
    // 挂载瞬间 DeviceProvider 的容器从 null（context 默认值）变成真实节点会让这个 effect 合理地
    // 多跑一次（container 本身在依赖数组里，这是正确行为，不是本次要修的 bug）；用"稳定后的次数"
    // 做基准，而不是断言死板的 1 次。
    const callsAfterMount = showSpy.mock.calls.length

    await screen.getByRole('button', { name: 'tick' }).click()
    await screen.getByRole('button', { name: 'tick' }).click()

    // 两次无关重渲染（onClose 每次都是新的函数身份）不应该重启 Toast——effect 的依赖不应该包含 onClose
    expect(showSpy).toHaveBeenCalledTimes(callsAfterMount)

    clearToast()
    await expect.element(page.getByText('已收藏')).not.toBeInTheDocument()

    // 关闭时调用的是最新一次渲染（tick=2）闭包住的 onClose，不是初次渲染（tick=0）时那个陈旧闭包。
    // 断言"最后一次"而不是数组长度：挂载瞬间 container 从 null 变成真实节点，antd-mobile 自己的
    // Toast.show 在"上一个还没渲染完就再显示一次"时会先关掉上一个（源码 methods.js 的
    // replace-vs-close 逻辑），这会带一次 tick=0 的合法 close，跟本次要修的 bug 无关。
    expect(closedWithTick.at(-1)).toBe(2)

    showSpy.mockRestore()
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
