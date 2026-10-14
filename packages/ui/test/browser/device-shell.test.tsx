// 手机外壳 DeviceShell（设计负责人 2026-10-13：App 页面预览加手机外壳，组件预览不加；2026-10-14：「页面的设备外壳用iPhone 16pro的，且去掉顶部的灵动岛」）。
// 纯 CSS 绘制的展示层：iPhone 16 Pro 外观——黑色机身（黑边 + 深灰边缘、外圆角）、圆角屏幕（裁切内容）、顶部什么都不画（16 Pro 没有刘海，灵动岛按要求不画），
// 左侧操作按钮与两个音量键、右侧侧边按钮（凸出机身）与相机控制（与机身边缘齐平）；尺寸与颜色是 app 层的 device-shell.* 设计变量。
// 外壳加在屏幕外面：屏幕里的内容保持自己的尺寸（参考机型 layout.screen，390×844），不缩小页面。
// 页面状态栏 StatusBar 自己画的灵动岛胶囊：在外壳的屏幕里隐藏、保留占位（时间与图标位置不变）；外壳外面照旧显示。
// 文档站页面详情、页面总览卡片、导出查看器三处接入的测试在 apps/docs/test/browser/device-shell.test.tsx 与 apps/export/test/export.test.ts。
// 视口取外壳自己的外框尺寸（由设计变量算出，不写死数字，守卫 tools/structure/test/device-viewport.test.ts），截图像素比例 1:1。
import { values } from '@ddmc-ds/tokens'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { DeviceShell, InDeviceShell } from '../../src/device/DeviceShell.js'
import { DeviceProvider, StatusBar } from '../../src/index.js'

const px = (value: string): number => Number.parseFloat(value)
const shell = values.deviceShell
const DEVICE = { width: px(values.layout.screen.width), height: px(values.layout.screen.height) }
/** 屏幕边缘到机身外沿：黑边 + 机身边缘 */
const FRAME = px(shell.bezelWidth) + px(shell.edgeWidth)
/** 外壳外框（含两侧凸出的侧键） */
const OUTER = { width: DEVICE.width + 2 * FRAME + 2 * px(shell.buttonWidth), height: DEVICE.height + 2 * FRAME }

const CONTENT_COLOR = 'rgb(255, 0, 0)'
const BLACK = 'rgb(0, 0, 0)'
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

/** 页面顶部的状态栏（按参考机型排版），垫一层内容色的底：胶囊隐藏以后露出来的是这层底，不是机身的黑 */
function StatusBarPage() {
  return (
    <DeviceProvider>
      <div style={{ backgroundColor: CONTENT_COLOR }}>
        <StatusBar theme="dark" />
      </div>
    </DeviceProvider>
  )
}

const part = (root: ParentNode, name: string) => root.querySelector<HTMLElement>(`[data-part="${name}"]`)!
const rectOf = (element: Element) => element.getBoundingClientRect()

/** 状态栏里各部分相对状态栏左上角的位置与大小：灵动岛胶囊（data-part="dynamic-island"）、时间、三个图标 */
function statusBarLayout(bar: Element) {
  const base = rectOf(bar)
  const box = (element: Element) => {
    const r = rectOf(element)
    return [r.left - base.left, r.top - base.top, r.width, r.height]
  }
  return { island: box(bar.querySelector('[data-part="dynamic-island"]')!), time: box(bar.querySelector('span')!), icons: [...bar.querySelectorAll('svg')].map(box) }
}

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

/** 侧键：名称 → [哪一侧, 上沿位置（从机身上沿量，含边缘）, 长度] */
const BUTTONS = {
  action: ['left', shell.actionButtonTop, shell.actionButtonHeight],
  'volume-up': ['left', shell.volumeUpTop, shell.volumeButtonHeight],
  'volume-down': ['left', shell.volumeDownTop, shell.volumeButtonHeight],
  power: ['right', shell.powerButtonTop, shell.powerButtonHeight],
  'camera-control': ['right', shell.cameraControlTop, shell.cameraControlHeight],
} as const

describe('手机外壳 DeviceShell（设计负责人 2026-10-13；2026-10-14 改为 iPhone 16 Pro 外观、去掉灵动岛）', () => {
  it('各个部分都在：机身、屏幕，左侧操作按钮与两个音量键、右侧侧边按钮与相机控制；没有刘海；装饰部分对读屏隐藏，外壳自己没有文字', async () => {
    const { root } = await renderShell()
    for (const name of ['body', 'screen']) expect(part(root, name), name).not.toBeNull()
    expect(root.querySelector('[data-part="notch"]'), 'iPhone 16 Pro 没有刘海，外壳顶部不画东西').toBeNull()
    const buttons = [...root.querySelectorAll<HTMLElement>('[data-part="button"]')]
    expect(buttons.map((b) => [b.dataset.button, b.dataset.side])).toEqual(Object.entries(BUTTONS).map(([name, [side]]) => [name, side]))
    for (const decorative of buttons) expect(decorative.getAttribute('aria-hidden'), decorative.dataset.button).toBe('true')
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

  // 取值见 packages/tokens/src/app/device-shell.json：iPhone 16 Pro 屏幕边缘到机身外沿约 14.8 pt，按屏幕宽度比 390/402 缩放 ≈ 14，分成黑边 10、边缘 4
  // （评审修复：原来 7/7，深灰一圈比实拍显眼）；屏幕圆角约 62 pt × 0.970 ≈ 60；机身外圆角与屏幕同心 74
  it('机身：黑色、黑边 10、外圆角 74，边缘是一圈 4 宽的深灰；屏幕圆角 60（iPhone 16 Pro 外观，按 390/402 缩放）', async () => {
    const { root } = await renderShell()
    const body = getComputedStyle(part(root, 'body'))
    expect(body.backgroundColor).toBe(BLACK)
    expect(body.paddingTop, '黑边').toBe('10px')
    expect(body.borderTopWidth, '机身边缘').toBe('4px')
    expect(body.borderTopLeftRadius, '机身外圆角').toBe('74px')
    expect(body.borderTopColor, '边缘是灰，不是机身的黑').not.toBe(BLACK)
    const screenStyle = getComputedStyle(part(root, 'screen'))
    expect(screenStyle.borderTopLeftRadius, '屏幕圆角').toBe('60px')
    expect(screenStyle.overflow, '屏幕裁切内容').toBe('hidden')
  })

  // 取样点：屏幕四角沿对角线往里 CORNER_INSET 的地方——在屏幕圆角以外、机身黑边以内（离圆角圆心 屏幕圆角 + 黑边一半），是被裁掉的页面角落，应当露出机身的黑色。
  // 屏幕矩形最角上那一点离圆心比黑边还远（落在机身边缘或机身以外），只要求它不是内容色
  it('屏幕圆角裁住内容：内容铺满红色时，屏幕四角被裁掉、露出机身的黑色，离开圆角的地方是内容色', async () => {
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
      expect(pixel(x!, y!), `屏幕角 (${x}, ${y}) 被裁掉，露出机身黑边`).toBe(BLACK)
      expect(pixel(edgeX!, edgeY!), `屏幕矩形最角上 (${edgeX}, ${edgeY}) 也不是内容`).not.toBe(CONTENT_COLOR)
    }
    const radius = px(shell.screenRadius)
    expect(pixel(left + radius, top + s.height - radius), '左下圆角以内是内容').toBe(CONTENT_COLOR)
    expect(pixel(left + s.width / 2, top + s.height / 2), '屏幕中间是内容').toBe(CONTENT_COLOR)
  })

  it('屏幕顶部不画任何东西（没有刘海、没有灵动岛）：屏幕里只有内容，屏幕上沿正中一带是内容色', async () => {
    const { root } = await renderShell()
    const screenElement = part(root, 'screen')
    expect([...screenElement.children].map((child) => (child as HTMLElement).dataset.part), '屏幕里只有内容这一层').toEqual(['content'])
    const pixel = await pixelsOf(root)
    const base = rectOf(root)
    const s = rectOf(screenElement)
    for (const y of [1, 10, 30, 50]) expect(pixel(s.left - base.left + s.width / 2, s.top - base.top + y), `屏幕上沿往下 ${y}`).toBe(CONTENT_COLOR)
  })

  it('页面状态栏 StatusBar 自己画的灵动岛：在外壳里隐藏、保留占位（胶囊、时间、三个图标的位置与大小和外壳外一样）；外壳外照旧显示', async () => {
    await page.viewport(OUTER.width, OUTER.height)
    const screen = await render(
      <>
        <div data-testid="in-shell">
          <DeviceShell>
            <StatusBarPage />
          </DeviceShell>
        </div>
        <div data-testid="no-shell">
          <StatusBarPage />
        </div>
      </>,
    )
    const bar = (id: string) => screen.container.querySelector<HTMLElement>(`[data-testid="${id}"] [data-ddmc-component="StatusBar"]`)!
    const island = (id: string) => bar(id).querySelector<HTMLElement>('[data-part="dynamic-island"]')!
    expect(island('in-shell'), '胶囊带 data-part="dynamic-island"').not.toBeNull()
    expect(getComputedStyle(island('in-shell')).visibility, '外壳里：隐藏').toBe('hidden')
    expect(getComputedStyle(island('no-shell')).visibility, '外壳外：照旧显示').toBe('visible')
    expect(bar('in-shell').querySelector('span')!.textContent).toBe('9:41')
    expect(statusBarLayout(bar('in-shell')).icons).toHaveLength(3)
    expect(statusBarLayout(bar('in-shell')), '占位不变：胶囊、时间、图标的位置与大小和外壳外一样').toEqual(statusBarLayout(bar('no-shell')))
    expect(statusBarLayout(bar('in-shell')).island.slice(2), '胶囊仍占 status-bar.pill-* 那么大').toEqual([px(values.statusBar.pillWidth), px(values.statusBar.pillHeight)])

    // 真实像素：外壳里胶囊的位置露出的是页面的底（内容色），外壳外是胶囊的黑
    const center = (id: string) => {
      const r = rectOf(island(id))
      return [r.left + r.width / 2, r.top + r.height / 2] as const
    }
    const inShell = screen.container.querySelector<HTMLElement>('[data-testid="in-shell"] [data-ddmc-device-shell]')!
    const pixelIn = await pixelsOf(inShell)
    const [xIn, yIn] = center('in-shell')
    expect(pixelIn(xIn - rectOf(inShell).left, yIn - rectOf(inShell).top), '外壳里胶囊的位置是页面的底').toBe(CONTENT_COLOR)
    const noShell = screen.container.querySelector<HTMLElement>('[data-testid="no-shell"]')!
    const pixelOut = await pixelsOf(noShell)
    const [xOut, yOut] = center('no-shell')
    expect(pixelOut(xOut - rectOf(noShell).left, yOut - rectOf(noShell).top), '外壳外胶囊照旧是黑色').toBe(BLACK)
  })

  // 文档站的页面预览在 iframe 里：外壳画在父文档，屏幕里的页面在另一份文档，靠 InDeviceShell 告诉页面「在外壳的屏幕里」（预览地址带 shell=1 时套上）
  it('InDeviceShell：外壳画在别处（文档站外壳在父文档、页面在预览 iframe 里）时，套上它同样隐藏胶囊、保留占位', async () => {
    await page.viewport(OUTER.width, OUTER.height)
    const screen = await render(
      <>
        <div data-testid="in-shell">
          <InDeviceShell>
            <StatusBarPage />
          </InDeviceShell>
        </div>
        <div data-testid="no-shell">
          <StatusBarPage />
        </div>
      </>,
    )
    const bar = (id: string) => screen.container.querySelector<HTMLElement>(`[data-testid="${id}"] [data-ddmc-component="StatusBar"]`)!
    expect(screen.container.querySelector('[data-ddmc-device-shell]'), 'InDeviceShell 自己不画外壳').toBeNull()
    expect(getComputedStyle(bar('in-shell').querySelector('[data-part="dynamic-island"]')!).visibility).toBe('hidden')
    expect(getComputedStyle(bar('no-shell').querySelector('[data-part="dynamic-island"]')!).visibility).toBe('visible')
    expect(statusBarLayout(bar('in-shell'))).toEqual(statusBarLayout(bar('no-shell')))
  })

  it('侧键：操作按钮、音量加、音量减凸出在机身左外沿，侧边按钮凸出在右外沿；相机控制在右侧下半部、画在机身边缘上（齐平、不凸出）；位置与长度取 device-shell.*', async () => {
    const { root } = await renderShell()
    const body = rectOf(part(root, 'body'))
    for (const [name, [side, top, height]] of Object.entries(BUTTONS)) {
      const rect = rectOf(root.querySelector(`[data-button="${name}"]`)!)
      expect([rect.top - body.top, rect.height], name).toEqual([px(top), px(height)])
      if (name === 'camera-control') {
        expect(rect.right, '相机控制贴着机身右外沿、在机身以内').toBe(body.right)
        expect(rect.width, '相机控制就是机身边缘那么宽（齐平，不凸出）').toBe(px(shell.edgeWidth))
        expect(rect.top - body.top, '相机控制在右侧下半部').toBeGreaterThan(body.height / 2)
      } else if (side === 'right') {
        expect(rect.left, `${name} 贴着机身右外沿往外凸出`).toBe(body.right)
        expect(rect.width, `${name} 凸出的宽度`).toBe(px(shell.buttonWidth))
      } else {
        expect(rect.right, `${name} 贴着机身左外沿往外凸出`).toBe(body.left)
        expect(rect.width, `${name} 凸出的宽度`).toBe(px(shell.buttonWidth))
      }
    }
    const color = (name: string) => getComputedStyle(root.querySelector(`[data-button="${name}"]`)!).backgroundColor
    expect(color('power'), '侧键是灰，不是机身的黑').not.toBe(BLACK)
    expect(color('camera-control'), '相机控制不是机身的黑').not.toBe(BLACK)
    expect(color('camera-control'), '相机控制与机身边缘颜色不同').not.toBe(getComputedStyle(part(root, 'body')).borderTopColor)

    // 真实像素：相机控制正中是它自己的颜色（画在边缘上面），它上面一段边缘是边缘色
    const pixel = await pixelsOf(root)
    const base = rectOf(root)
    const camera = rectOf(root.querySelector('[data-button="camera-control"]')!)
    expect(pixel(camera.left - base.left + camera.width / 2, camera.top - base.top + camera.height / 2)).toBe(color('camera-control'))
    expect(pixel(camera.left - base.left + camera.width / 2, camera.top - base.top - 10)).toBe(getComputedStyle(part(root, 'body')).borderTopColor)
  })

  it('深浅两主题机身都是黑色：外层写 data-theme="dark" 或 "light"，机身是黑色，边缘、侧键与相机控制的颜色两主题相同', async () => {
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
        edge: getComputedStyle(part(root, 'body')).borderTopColor,
        button: getComputedStyle(root.querySelector('[data-button="power"]')!).backgroundColor,
        camera: getComputedStyle(root.querySelector('[data-button="camera-control"]')!).backgroundColor,
      }
      await screen.unmount()
      return result
    }
    const light = await colors('light')
    const dark = await colors('dark')
    expect([light.body, dark.body]).toEqual([BLACK, BLACK])
    expect(dark, '深色与浅色一样').toEqual(light)
  })

  it('内容变窄（导出查看器的 375 对照屏宽）时外壳跟着变窄：屏幕就是内容的宽度，右侧侧键仍贴着机身右沿', async () => {
    const narrow = px(values.viewer.screenWidth375)
    const { root } = await renderShell(<Fill width={narrow} />)
    const s = rectOf(part(root, 'screen'))
    const body = rectOf(part(root, 'body'))
    expect(s.width).toBe(narrow)
    expect(body.width).toBe(narrow + 2 * FRAME)
    expect(rectOf(root.querySelector('[data-button="power"]')!).left).toBe(body.right)
    expect(rectOf(root.querySelector('[data-button="camera-control"]')!).right).toBe(body.right)
  })
})
