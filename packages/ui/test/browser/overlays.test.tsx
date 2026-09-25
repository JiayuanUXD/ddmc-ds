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
import { clearToast, showToast, toastDemos } from '../../src/toast/index.js'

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

/** "#RRGGBB" → 浏览器 getComputedStyle 归一化后的 "rgb(r, g, b)"，用于跟 values.color.* 比较颜色计算值 */
function hexToComputedRgb(hex: string): string {
  const matched = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex)
  if (!matched) throw new Error(`不是合法的 6 位十六进制颜色，无法转换：${hex}`)
  const [r, g, b] = matched.slice(1).map((part) => Number.parseInt(part, 16))
  return `rgb(${r}, ${g}, ${b})`
}

describe('Toast 视觉映射到设计变量（B1）', () => {
  it('气泡（.adm-toast-main）的背景/圆角/内边距/最小最大宽度/模糊/文字样式计算值全部等于 toast.* 组件设计变量', async () => {
    await render(
      <DeviceProvider>
        <div>宿主页面</div>
      </DeviceProvider>,
    )
    // duration: 0——不自动消失，测试自己控制何时 clearToast，避免和计算样式的读取发生时序竞争
    showToast('已收藏', { duration: 0 })
    await expect.element(page.getByText('已收藏')).toBeInTheDocument()

    const bubble = document.querySelector('.adm-toast-main')
    expect(bubble).not.toBeNull()
    const style = getComputedStyle(bubble as HTMLElement)

    expect(style.backgroundColor).toBe(values.toast.bg)
    expect(style.borderRadius).toBe(values.toast.radius)
    expect(style.paddingTop).toBe(values.toast.padding)
    expect(style.paddingRight).toBe(values.toast.padding)
    expect(style.paddingBottom).toBe(values.toast.padding)
    expect(style.paddingLeft).toBe(values.toast.padding)
    expect(style.minWidth).toBe(values.toast.minWidth)
    expect(style.maxWidth).toBe(values.toast.maxWidth)
    expect(style.backdropFilter).toBe(`blur(${values.toast.blur})`)
    expect(style.fontSize).toBe(values.toast.text.fontSize)
    expect(style.lineHeight).toBe(values.toast.text.lineHeight)
    expect(style.fontWeight).toBe(String(values.toast.text.fontWeight))
    // 文字颜色复用现有语义值 color.text.inverse（白色反白文字），toast.json 没有重复登记，见 rules.md
    expect(style.color).toBe(hexToComputedRgb(values.color.text.inverse))

    clearToast()
    await expect.element(page.getByText('已收藏')).not.toBeInTheDocument()
  })
})

describe('Toast（声明式组件）', () => {
  it('父组件无关重渲染不会重复调用 Toast.show；关闭时调用最新一次渲染传入的 onClose；重渲染/关闭过程不触发 React 19 的"同步 unmount"报错', async () => {
    const showSpy = vi.spyOn(AntdToast, 'show')
    // antd-mobile 的 Toast 关闭/替换逻辑经常在 React 自己的渲染/提交阶段中途触发
    // DeviceProvider 里 unstableSetRender 注册的卸载回调；卸载回调如果同步调用 root.unmount()，
    // 会撞上 React 19 的保护性报错（DeviceProvider.tsx 的 unstableSetRender 注释里有完整说明）。
    // 这里监听 console.error 而不是让它真的打印到终端，跑完后断言从未出现过这条报错文案。
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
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

    const syncUnmountErrors = errorSpy.mock.calls.filter((args) => String(args[0]).includes('synchronously unmount'))
    expect(syncUnmountErrors).toEqual([])

    showSpy.mockRestore()
    errorSpy.mockRestore()
  })
})

// final-fix E3（架构方案 §5.5「每个示例自动截图」）：遍历 Sheet/Toast 的每一个示例（都是"打开态"——
// Toast 只在 visible 时才渲染任何东西，Sheet 的示例同样都传 visible，见各自的 demos.tsx），
// 而不是像以前那样只截固定的第一个/唯一一个示例。
describe('组件示例截图基准（375 宽视口，每个契约的每个示例）', () => {
  for (const demo of sheetDemos) {
    it(`sheet：${demo.name}`, async () => {
      await page.viewport(375, 812)
      const screen = await render(<>{demo.render()}</>)
      await expect.element(screen.locator).toMatchScreenshot(`sheet-${demo.name}`)
    })
  }

  for (const demo of toastDemos) {
    it(`toast：${demo.name}`, async () => {
      await page.viewport(375, 812)
      const screen = await render(<>{demo.render()}</>)
      // Toast.show() 是 antd-mobile 的命令式调用，挂载到设备容器是在 React 提交之外发生的一步；
      // 等契约标记出现在 DOM 里再截图，避免偶发截到还没挂载完成的空白帧（Sheet 走 Popup 的常规
      // React 渲染路径，没有这个时序问题，不需要这一步）。用 expect.poll + 原生 querySelector
      // 而不是 page.locator（vitest/browser 的 `page` 没有这个方法，只有 getByXxx 系列）。
      await expect.poll(() => document.querySelector('[data-ddmc-component="Toast"]') !== null).toBe(true)
      await expect.element(screen.locator).toMatchScreenshot(`toast-${demo.name}`)
    })
  }
})
