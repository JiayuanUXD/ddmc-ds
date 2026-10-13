// 手机外壳 DeviceShell（设计负责人 2026-10-13：App 页面预览加 iPhone 刘海屏真机外观的外壳，组件预览不加）。
// 纯 CSS 绘制的展示层：黑色机身（黑边 + 深灰边缘、外圆角）、圆角屏幕（裁切内容）、顶部刘海、左侧静音键与两个音量键、右侧电源键；
// 尺寸与颜色是 app 层的 device-shell.* 设计变量。外壳加在屏幕外面：屏幕里的内容保持自己的尺寸（参考机型 layout.screen，390×844），不缩小页面。
// 文档站页面详情、页面总览卡片、导出查看器三处接入的测试在 apps/docs/test/browser/device-shell.test.tsx 与 apps/export/test/export.test.ts。
// 视口取外壳自己的外框尺寸（由设计变量算出，不写死数字，守卫 tools/structure/test/device-viewport.test.ts），截图像素比例 1:1。
import { values } from '@ddmc-ds/tokens'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { DeviceShell } from '../../src/device/DeviceShell.js'
import { DeviceProvider, StatusBar } from '../../src/index.js'

const px = (value: string): number => Number.parseFloat(value)
const shell = values.deviceShell
const DEVICE = { width: px(values.layout.screen.width), height: px(values.layout.screen.height) }
/** 屏幕边缘到机身外沿：黑边 + 机身边缘 */
const FRAME = px(shell.bezelWidth) + px(shell.edgeWidth)
/** 外壳外框（含两侧凸出的侧键） */
const OUTER = { width: DEVICE.width + 2 * FRAME + 2 * px(shell.buttonWidth), height: DEVICE.height + 2 * FRAME }

const CONTENT_COLOR = 'rgb(255, 0, 0)'
/** 屏幕角上沿对角线往里多少像素取样：离屏幕圆角圆心「屏幕圆角 + 黑边一半」，落在圆角以外、机身黑边以内 */
const CORNER_INSET = Math.round(px(shell.screenRadius) - (px(shell.screenRadius) + px(shell.bezelWidth) / 2) / Math.SQRT2)

/** 铺满一种颜色、按给定尺寸的内容（默认参考机型 390×844） */
function Fill({ width = DEVICE.width, height = DEVICE.height, children }: { width?: number; height?: number; children?: ReactNode }) {
  return (
    <div data-testid="content" style={{ width, height, backgroundColor: CONTENT_COLOR, position: 'relative' }}>
      {children}
    </div>
  )
}

const part = (root: ParentNode, name: string) => root.querySelector<HTMLElement>(`[data-part="${name}"]`)!
const rectOf = (element: Element) => element.getBoundingClientRect()
const intersects = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

/** 截一张元素的图（base64 PNG，1:1），按 CSS 像素坐标（相对元素左上角）取色 */
async function pixelsOf(element: HTMLElement): Promise<(x: number, y: number) => string> {
  const base64 = await page.screenshot({ element, save: false })
  const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob())
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
  const context = canvas.getContext('2d')!
  context.drawImage(bitmap, 0, 0)
  return (x, y) => {
    const [r, g, b] = context.getImageData(Math.round(x), Math.round(y), 1, 1).data
    return `rgb(${r}, ${g}, ${b})`
  }
}

async function renderShell(children: ReactNode = <Fill />) {
  await page.viewport(OUTER.width, OUTER.height)
  const screen = await render(<DeviceShell>{children}</DeviceShell>)
  const root = screen.container.querySelector<HTMLElement>('[data-ddmc-device-shell]')
  expect(root, '外壳根节点带 data-ddmc-device-shell').not.toBeNull()
  return { screen, root: root! }
}

describe('手机外壳 DeviceShell（设计负责人 2026-10-13）', () => {
  it('各个部分都在：机身、屏幕、刘海，左侧静音键与两个音量键、右侧电源键；装饰部分对读屏隐藏，外壳自己没有文字', async () => {
    const { root } = await renderShell()
    for (const name of ['body', 'screen', 'notch']) expect(part(root, name), name).not.toBeNull()
    const buttons = [...root.querySelectorAll<HTMLElement>('[data-part="button"]')]
    expect(buttons.map((b) => [b.dataset.button, b.dataset.side])).toEqual([
      ['silent', 'left'],
      ['volume-up', 'left'],
      ['volume-down', 'left'],
      ['power', 'right'],
    ])
    for (const decorative of [part(root, 'notch'), ...buttons]) expect(decorative.getAttribute('aria-hidden'), decorative.dataset.part).toBe('true')
    expect(root.textContent).toBe('')
  })

  it('屏幕里的内容保持原尺寸（参考机型 390×844），外壳加在屏幕外面：机身 = 屏幕 + 两侧黑边与边缘，外框再加两侧凸出的侧键', async () => {
    const { root } = await renderShell()
    const content = rectOf(root.querySelector('[data-testid="content"]')!)
    const screenRect = rectOf(part(root, 'screen'))
    const body = rectOf(part(root, 'body'))
    expect([content.width, content.height], '内容没有被缩小').toEqual([DEVICE.width, DEVICE.height])
    expect([screenRect.width, screenRect.height], '屏幕就是内容的大小').toEqual([DEVICE.width, DEVICE.height])
    expect([body.width, body.height]).toEqual([DEVICE.width + 2 * FRAME, DEVICE.height + 2 * FRAME])
    expect([screenRect.left - body.left, screenRect.top - body.top], '屏幕在机身里居中').toEqual([FRAME, FRAME])
    expect([root.offsetWidth, root.offsetHeight], '外框把侧键算进自己的尺寸').toEqual([OUTER.width, OUTER.height])
  })

  it('机身：黑色、外圆角取 device-shell.body-radius，边缘是一圈深灰（device-shell.edge-*）；屏幕圆角取 device-shell.screen-radius', async () => {
    const { root } = await renderShell()
    const body = getComputedStyle(part(root, 'body'))
    expect(body.backgroundColor).toBe('rgb(0, 0, 0)')
    expect(body.borderTopLeftRadius).toBe(shell.bodyRadius)
    expect(body.borderTopWidth).toBe(shell.edgeWidth)
    expect(body.borderTopColor, '边缘是灰，不是机身的黑').not.toBe('rgb(0, 0, 0)')
    const screenStyle = getComputedStyle(part(root, 'screen'))
    expect(screenStyle.borderTopLeftRadius).toBe(shell.screenRadius)
    expect(screenStyle.overflow, '屏幕裁切内容').toBe('hidden')
  })

  // 取样点：屏幕四角沿对角线往里 CORNER_INSET 的地方——在屏幕圆角以外、机身黑边以内（离圆角圆心 屏幕圆角 + 黑边一半），是被裁掉的页面角落，应当露出机身的黑色。
  // 屏幕矩形最角上那一点离圆心比黑边还远，落在机身边缘（深灰）上，只要求它不是内容色
  it('屏幕圆角裁住内容：内容铺满红色时，屏幕四角被裁掉、露出机身的黑色（最角上是机身边缘），离开圆角的地方是内容色', async () => {
    const { root } = await renderShell()
    const pixel = await pixelsOf(root)
    const base = rectOf(root)
    const s = rectOf(part(root, 'screen'))
    const left = s.left - base.left
    const top = s.top - base.top
    const k = CORNER_INSET
    const corners = [
      [left + k, top + k, left + 1, top + 1],
      [left + s.width - 1 - k, top + k, left + s.width - 2, top + 1],
      [left + k, top + s.height - 1 - k, left + 1, top + s.height - 2],
      [left + s.width - 1 - k, top + s.height - 1 - k, left + s.width - 2, top + s.height - 2],
    ]
    for (const [x, y, edgeX, edgeY] of corners) {
      expect(pixel(x!, y!), `屏幕角 (${x}, ${y}) 被裁掉，露出机身黑边`).toBe('rgb(0, 0, 0)')
      expect(pixel(edgeX!, edgeY!), `屏幕矩形最角上 (${edgeX}, ${edgeY}) 也不是内容`).not.toBe(CONTENT_COLOR)
    }
    const radius = px(shell.screenRadius)
    expect(pixel(left + radius, top + s.height - radius), '左下圆角以内是内容').toBe(CONTENT_COLOR)
    expect(pixel(left + s.width / 2, top + s.height / 2), '屏幕中间是内容').toBe(CONTENT_COLOR)
  })

  it('刘海：贴屏幕上沿、水平居中，取 device-shell.notch-*；画在内容之上（内容里层级再高的东西也盖不过它）', async () => {
    const { root } = await renderShell(
      <Fill>
        <div style={{ position: 'absolute', inset: 0, zIndex: 2147483647, backgroundColor: CONTENT_COLOR }} />
      </Fill>,
    )
    const s = rectOf(part(root, 'screen'))
    const notch = rectOf(part(root, 'notch'))
    expect([notch.width, notch.height]).toEqual([px(shell.notchWidth), px(shell.notchHeight)])
    expect(notch.top, '贴屏幕上沿').toBe(s.top)
    expect(notch.left - s.left, '水平居中').toBeCloseTo(s.right - notch.right, 5)
    expect(getComputedStyle(part(root, 'notch')).backgroundColor).toBe('rgb(0, 0, 0)')
    const pixel = await pixelsOf(root)
    const base = rectOf(root)
    expect(pixel(notch.left - base.left + notch.width / 2, notch.top - base.top + notch.height / 2), '刘海正中是黑色').toBe('rgb(0, 0, 0)')
    expect(pixel(notch.left - base.left + notch.width / 2, notch.bottom - base.top + 2), '刘海下面是内容').toBe(CONTENT_COLOR)
  })

  it('刘海盖住页面状态栏自己画的灵动岛，不挡时间与信号、电池（StatusBar 放在 DeviceProvider 里，按参考机型排版）', async () => {
    const { root } = await renderShell(
      <DeviceProvider>
        <StatusBar theme="dark" />
      </DeviceProvider>,
    )
    const statusBar = root.querySelector<HTMLElement>('[data-ddmc-component="StatusBar"]')!
    const notch = rectOf(part(root, 'notch'))
    const pill = rectOf(statusBar.children[1]!.firstElementChild!)
    expect(pill.left >= notch.left && pill.right <= notch.right && pill.top >= notch.top && pill.bottom <= notch.bottom, '灵动岛整块在刘海里').toBe(true)
    const time = statusBar.querySelector('span')!
    expect(time.textContent).toBe('9:41')
    expect(intersects(rectOf(time), notch), '刘海不挡时间').toBe(false)
    const icons = [...statusBar.children[2]!.querySelectorAll('svg')]
    expect(icons).toHaveLength(3)
    for (const icon of icons) expect(intersects(rectOf(icon), notch), '刘海不挡信号、Wi-Fi、电池').toBe(false)
  })

  it('侧键：静音键、音量加、音量减贴在机身左外沿，电源键贴在右外沿；位置（从机身上沿量）、长度、凸出宽度取 device-shell.*', async () => {
    const { root } = await renderShell()
    const body = rectOf(part(root, 'body'))
    const button = (name: string) => rectOf(root.querySelector(`[data-button="${name}"]`)!)
    const expected = {
      silent: [shell.silentSwitchTop, shell.silentSwitchHeight],
      'volume-up': [shell.volumeUpTop, shell.volumeButtonHeight],
      'volume-down': [shell.volumeDownTop, shell.volumeButtonHeight],
      power: [shell.powerButtonTop, shell.powerButtonHeight],
    } as const
    for (const [name, [top, height]] of Object.entries(expected)) {
      const rect = button(name)
      expect([rect.top - body.top, rect.height], name).toEqual([px(top), px(height)])
      expect(rect.width, `${name} 凸出的宽度`).toBe(px(shell.buttonWidth))
      if (name === 'power') expect(rect.left, '电源键贴着机身右外沿').toBe(body.right)
      else expect(rect.right, `${name} 贴着机身左外沿`).toBe(body.left)
    }
    expect(getComputedStyle(root.querySelector('[data-button="power"]')!).backgroundColor, '侧键是灰，不是机身的黑').not.toBe('rgb(0, 0, 0)')
  })

  it('深浅两主题机身都是黑色：外层写 data-theme="dark" 或 "light"，机身、刘海是黑色，边缘与侧键的颜色两主题相同', async () => {
    await page.viewport(OUTER.width, OUTER.height)
    const colors = async (theme: 'light' | 'dark') => {
      const screen = await render(
        <div data-theme={theme}>
          <DeviceShell>
            <Fill />
          </DeviceShell>
        </div>,
      )
      const root = screen.container.querySelector<HTMLElement>('[data-ddmc-device-shell]')!
      const result = {
        body: getComputedStyle(part(root, 'body')).backgroundColor,
        notch: getComputedStyle(part(root, 'notch')).backgroundColor,
        edge: getComputedStyle(part(root, 'body')).borderTopColor,
        button: getComputedStyle(root.querySelector('[data-part="button"]')!).backgroundColor,
      }
      await screen.unmount()
      return result
    }
    const light = await colors('light')
    const dark = await colors('dark')
    expect([light.body, light.notch, dark.body, dark.notch]).toEqual(Array(4).fill('rgb(0, 0, 0)'))
    expect(dark, '深色与浅色一样').toEqual(light)
  })

  it('内容变窄（导出查看器的 375 对照屏宽）时外壳跟着变窄：屏幕就是内容的宽度，刘海仍居中', async () => {
    const narrow = px(values.viewer.screenWidth375)
    const { root } = await renderShell(<Fill width={narrow} />)
    const s = rectOf(part(root, 'screen'))
    const notch = rectOf(part(root, 'notch'))
    expect(s.width).toBe(narrow)
    expect(rectOf(part(root, 'body')).width).toBe(narrow + 2 * FRAME)
    expect(notch.left - s.left).toBeCloseTo(s.right - notch.right, 5)
  })
})
