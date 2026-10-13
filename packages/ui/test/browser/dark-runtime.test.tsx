// 组件暗黑模式 D3（docs/superpowers/plans/2026-10-09-dark-mode.md；主会话补充说明 .superpowers/sdd/dark-mode/D3-notes.md 裁定 1、2、4、6）：
// 运行时在真实浏览器里的表现——
// - 只在暗黑模式下显示的图层（ddmc-dark-only）：开关是一个 CSS 变量，与 tokens.css 用同一套主题选择器（深色、跟随系统、显式浅色），
//   所以「就近的 data-theme 说了算」、系统深色、显式浅色压住系统深色都与颜色变量一致，不读 JS；
// - DeviceProvider 的 theme：写到设备容器（页面根节点）的 data-theme，不写就跟随系统；
// - 整屏 16% 黑蒙层（NightDim）：页面骨架请求、设备容器统一画一层，盖在最上层（半屏面板、轻提示之上），不挡点击、不进无障碍树、浅色下不渲染；
// - 背景图 60% 黑（ImageDim、withImageDim）；
// - 状态栏、横条在暗黑模式下的颜色；Icon 的 currentColor。
// 不在整页上模拟系统深色（会影响同页并行的截图测试）：「跟随系统」在独立 iframe 里把媒体条件换成 all 来模拟，与 dark-mode-tokens.test.tsx 同一做法。
import { values, vars } from '@ddmc-ds/tokens'
import tokensCss from '@ddmc-ds/tokens/tokens.css?raw'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import darkOnlyCss from '../../src/device/dark-only.css?raw'
import { DeviceProvider, HomeIndicator, Icon, ImageDim, NightDim, Pressable, Sheet, StatusBar, TabBar, withImageDim } from '../../src/index.js'

type Theme = 'light' | 'dark'

const frames: HTMLIFrameElement[] = []
afterEach(() => {
  for (const f of frames.splice(0)) f.remove()
})

/** 独立 iframe：只加载给定的 CSS，根节点按需写 data-theme；nested 依次嵌套几层 <div data-theme>，最里层放探针 .ddmc-dark-only#probe */
async function frameWith(css: string, theme?: Theme, nested: Theme[] = []): Promise<Document> {
  const iframe = document.createElement('iframe')
  frames.push(iframe)
  const loaded = new Promise((resolve) => iframe.addEventListener('load', resolve, { once: true }))
  const open = nested.map((t) => `<div data-theme="${t}">`).join('')
  const close = nested.map(() => '</div>').join('')
  iframe.srcdoc = `<!doctype html><html${theme ? ` data-theme="${theme}"` : ''}><head><style>${css}</style></head><body>${open}<div id="probe" class="ddmc-dark-only"></div>${close}</body></html>`
  document.body.append(iframe)
  await loaded
  return iframe.contentDocument!
}
const probeDisplay = (doc: Document) => doc.defaultView!.getComputedStyle(doc.getElementById('probe')!).display
/** 模拟系统深色：把跟随系统的媒体条件换成 all */
const systemDark = () => darkOnlyCss.replace(/@media \(prefers-color-scheme: dark\)/, '@media all')

/** 规则头（@media 写成「条件 选择器」），只取设置了某个自定义属性的规则；引号统一成双引号 */
function headsSetting(css: string, prop: string): string[] {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/'/g, '"')
  const heads: string[] = []
  for (const m of text.matchAll(/(@media[^{]+)\{\s*([^{}]+?)\s*\{([^{}]*)\}\s*\}|([^{}@]+?)\s*\{([^{}]*)\}/g)) {
    const [head, body] = m[1] ? [`${m[1].trim()} ${m[2]!.trim()}`, m[3]!] : [m[4]!.trim(), m[5]!]
    if (new RegExp(`${prop}\\s*:`).test(body)) heads.push(head)
  }
  return heads
}

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`

/**
 * 某一点上从上到下的全部元素（按实际绘制顺序，document.elementsFromPoint）。蒙层本身不接收指针，elementFromPoint 永远跳过它，
 * 拿来证明「谁画在上面」是空的（D3 评审 Minor 1）——这里临时让这一层接收指针、取完再还原。
 */
function stackAt(layer: HTMLElement, x: number, y: number): Element[] {
  const before = layer.style.pointerEvents
  layer.style.pointerEvents = 'auto'
  try {
    return document.elementsFromPoint(x, y)
  } finally {
    layer.style.pointerEvents = before
  }
}
/** 在 stack 里，layer 画在 target（或它的子孙）之上 */
function expectAbove(stack: Element[], layer: Element, target: Element, label: string) {
  const layerAt = stack.indexOf(layer)
  const targetAt = stack.findIndex((e) => e === target || target.contains(e))
  expect(layerAt, `${label}：这一点上没有这一层`).toBeGreaterThanOrEqual(0)
  expect(targetAt, `${label}：这一点上没有目标元素`).toBeGreaterThanOrEqual(0)
  expect(layerAt, `${label}：这一层应画在目标之上`).toBeLessThan(targetAt)
}

describe('只在暗黑模式下显示的图层（ddmc-dark-only）', () => {
  it('开关 --ddmc-dark-only-display 的三条规则与 tokens.css 的组件与语义深色块、跟随系统块、显式浅色块是同一组选择器', () => {
    const heads = headsSetting(darkOnlyCss, '--ddmc-dark-only-display')
    expect(heads).toEqual(['[data-theme="dark"]', '@media (prefers-color-scheme: dark) :root:not([data-theme="light"])', '[data-theme="light"]'])
    const tokenHeads = headsSetting(tokensCss, '--color-bg-page')
    for (const h of heads) expect(tokenHeads, h).toContain(h)
    // 反方向（D3 评审 Minor 4）：tokens.css 里切换颜色的主题块（去掉浅色默认的 :root）也必须都在开关里——构建脚本以后新增一种主题块，这里会失败
    expect([...new Set(tokenHeads.filter((h) => h !== ':root'))].sort()).toEqual([...heads].sort())
    // 类本身：开关没设（系统浅色、页面没写 data-theme）时不显示
    expect(darkOnlyCss.replace(/\s+/g, ' ')).toContain('.ddmc-dark-only { display: var(--ddmc-dark-only-display, none); }')
  })

  it('系统浅色、不写 data-theme：不显示', async () => {
    expect(probeDisplay(await frameWith(darkOnlyCss))).toBe('none')
  })

  it('系统深色、不写 data-theme：显示（跟随系统）', async () => {
    expect(probeDisplay(await frameWith(systemDark()))).toBe('block')
  })

  it('系统深色、显式 data-theme="light"：不显示（显式属性压住系统深色）', async () => {
    expect(probeDisplay(await frameWith(systemDark(), 'light'))).toBe('none')
  })

  it('系统浅色、显式 data-theme="dark"：显示', async () => {
    expect(probeDisplay(await frameWith(darkOnlyCss, 'dark'))).toBe('block')
  })

  describe('嵌套：就近的 data-theme 说了算（与颜色变量一致）', () => {
    it('系统深色、根节点不写、嵌套 light：不显示', async () => {
      expect(probeDisplay(await frameWith(systemDark(), undefined, ['light']))).toBe('none')
    })
    for (const [system, css] of [['浅色', () => darkOnlyCss], ['深色', systemDark]] as const) {
      it(`系统${system}、外层 light、嵌套 dark：显示`, async () => {
        expect(probeDisplay(await frameWith(css(), 'light', ['dark']))).toBe('block')
      })
      it(`系统${system}、外层 dark、嵌套 light：不显示`, async () => {
        expect(probeDisplay(await frameWith(css(), 'dark', ['light']))).toBe('none')
      })
      it(`系统${system}、外层 dark、嵌套 light、再嵌套 dark：显示`, async () => {
        expect(probeDisplay(await frameWith(css(), 'dark', ['light', 'dark']))).toBe('block')
      })
    }
  })
})

// D5 评审 Minor 4（D3 评审 Minor 6）：整屏蒙层的层级（z.night-dim，400）比宿主里大多数东西都高，设备容器不建层叠上下文时会压到设备框外面。
// 设备容器只在暗黑模式下自成层叠上下文（isolation: isolate）——浅色下没有蒙层，用不着；而且加在浅色上会改变渲染（D5 实测导出提单页「立即支付」按钮一带的
// 抗锯齿变了）。D5 第一轮在文档站预览、导出查看器各写了一份宿主规则，评审要求挪到这里与蒙层的显示开关同一处、同一组选择器，所有宿主共用，
// 带 DeviceProvider 的暗色截图基准顺带守住
describe('设备容器只在暗黑模式下自成层叠上下文（isolation: isolate）', () => {
  /** 独立 iframe：只加载给定的 CSS，最里层是一个设备容器探针 [data-ddmc-device]#probe（可以自己写 data-theme） */
  async function deviceFrame(css: string, theme?: Theme, nested: Theme[] = [], device?: Theme): Promise<string> {
    const iframe = document.createElement('iframe')
    frames.push(iframe)
    const loaded = new Promise((resolve) => iframe.addEventListener('load', resolve, { once: true }))
    const open = nested.map((t) => `<div data-theme="${t}">`).join('')
    const close = nested.map(() => '</div>').join('')
    iframe.srcdoc = `<!doctype html><html${theme ? ` data-theme="${theme}"` : ''}><head><style>${css}</style></head><body>${open}<div id="probe" data-ddmc-device${device ? ` data-theme="${device}"` : ''}></div>${close}</body></html>`
    document.body.append(iframe)
    await loaded
    const doc = iframe.contentDocument!
    return doc.defaultView!.getComputedStyle(doc.getElementById('probe')!).isolation
  }

  it('开关 --ddmc-dark-isolation 与显示开关是同一组规则（深色、跟随系统、显式浅色）；设备容器取这个开关，没设时是 auto', () => {
    expect(headsSetting(darkOnlyCss, '--ddmc-dark-isolation')).toEqual(headsSetting(darkOnlyCss, '--ddmc-dark-only-display'))
    expect(darkOnlyCss.replace(/\s+/g, ' ')).toContain('[data-ddmc-device] { isolation: var(--ddmc-dark-isolation, auto); }')
  })

  it('系统浅色：不写 auto、写 dark isolate、写 light auto；系统深色：不写 isolate、显式 light auto', async () => {
    expect(await deviceFrame(darkOnlyCss)).toBe('auto')
    expect(await deviceFrame(darkOnlyCss, 'dark')).toBe('isolate')
    expect(await deviceFrame(darkOnlyCss, 'light')).toBe('auto')
    expect(await deviceFrame(systemDark())).toBe('isolate')
    expect(await deviceFrame(systemDark(), 'light')).toBe('auto')
  })

  it('就近的 data-theme 说了算：外层 dark、设备写 light → auto；外层 light、设备写 dark → isolate；外层 dark、设备不写 → isolate', async () => {
    expect(await deviceFrame(darkOnlyCss, 'dark', [], 'light')).toBe('auto')
    expect(await deviceFrame(darkOnlyCss, 'light', [], 'dark')).toBe('isolate')
    expect(await deviceFrame(darkOnlyCss, undefined, ['dark'])).toBe('isolate')
  })

  it('DeviceProvider：theme="dark" 时设备容器 isolate；theme="light"、不传（测试浏览器是系统浅色）时 auto', async () => {
    for (const [theme, want] of [['dark', 'isolate'], ['light', 'auto'], [undefined, 'auto']] as const) {
      const screen = await render(<DeviceProvider theme={theme}><span>内容</span></DeviceProvider>)
      expect(getComputedStyle(screen.container.querySelector('[data-ddmc-device]')!).isolation, `theme=${theme}`).toBe(want)
      await screen.unmount()
    }
  })
})

describe('DeviceProvider 的 theme：写到设备容器（页面根节点）的 data-theme', () => {
  it('theme="dark"：设备容器写 data-theme="dark"，里面的语义颜色是夜间值（页面底 #0C0C0C）', async () => {
    const screen = await render(<DeviceProvider theme="dark"><div data-testid="inside" className="bg-page">内容</div></DeviceProvider>)
    const device = screen.container.querySelector('[data-ddmc-device]')!
    expect(device.getAttribute('data-theme')).toBe('dark')
    expect(getComputedStyle(screen.container.querySelector('[data-testid="inside"]')!).backgroundColor).toBe(rgb('#0C0C0C'))
  })

  it('theme="light"：写 data-theme="light"；不传：不写这个属性（跟随系统或宿主）', async () => {
    const light = await render(<DeviceProvider theme="light"><span>内容</span></DeviceProvider>)
    expect(light.container.querySelector('[data-ddmc-device]')!.getAttribute('data-theme')).toBe('light')
    await light.unmount()
    const none = await render(<DeviceProvider><span>内容</span></DeviceProvider>)
    expect(none.container.querySelector('[data-ddmc-device]')!.hasAttribute('data-theme')).toBe(false)
  })
})

describe('整屏夜间蒙层 NightDim（16% 黑）', () => {
  const dimsIn = (root: ParentNode) => [...root.querySelectorAll<HTMLElement>('[data-part="night-dim"]')]

  it('设备容器里有多个请求（页面骨架 + 半屏面板骨架）时只画一层，是设备容器的直接子节点、铺满整个设备（状态栏到横条）', async () => {
    const screen = await render(
      <DeviceProvider theme="dark">
        <div style={{ height: values.layout.screen.height }}>页面</div>
        <NightDim />
        <NightDim />
      </DeviceProvider>,
    )
    const device = screen.container.querySelector<HTMLElement>('[data-ddmc-device]')!
    await expect.poll(() => dimsIn(device).length).toBe(1)
    const dim = dimsIn(device)[0]!
    expect(dim.parentElement).toBe(device)
    const d = device.getBoundingClientRect()
    const r = dim.getBoundingClientRect()
    expect([r.left, r.top, r.width, r.height]).toEqual([d.left, d.top, d.width, d.height])
  })

  it('暗黑模式：显示，黑色 16%，层级是 z.night-dim（比轻提示 z.toast 还高），不接收指针，aria-hidden，没有内容', async () => {
    const screen = await render(<DeviceProvider theme="dark"><NightDim /></DeviceProvider>)
    await expect.poll(() => dimsIn(screen.container).length).toBe(1)
    const dim = dimsIn(screen.container)[0]!
    const style = getComputedStyle(dim)
    expect(style.display).toBe('block')
    expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0.16)')
    expect(style.zIndex).toBe(String(values.z.nightDim))
    expect(Number(style.zIndex)).toBeGreaterThan(Number(values.z.toast))
    expect(style.pointerEvents).toBe('none')
    expect(dim.getAttribute('aria-hidden')).toBe('true')
    expect(dim.childElementCount).toBe(0)
    expect(dim.textContent).toBe('')
    expect(dim.hasAttribute('tabindex')).toBe(false)
  })

  it('浅色：不渲染（display: none），设备容器里的其它节点不受影响', async () => {
    const screen = await render(<DeviceProvider theme="light"><NightDim /></DeviceProvider>)
    await expect.poll(() => dimsIn(screen.container).length).toBe(1)
    expect(getComputedStyle(dimsIn(screen.container)[0]!).display).toBe('none')
  })

  it('请求全部撤掉（骨架卸载）后，蒙层跟着去掉', async () => {
    function Toggle() {
      const [on, setOn] = useState(true)
      return (
        <DeviceProvider theme="dark">
          <button type="button" onClick={() => setOn(false)}>撤掉</button>
          {on && <NightDim />}
        </DeviceProvider>
      )
    }
    const screen = await render(<Toggle />)
    await expect.poll(() => dimsIn(screen.container).length).toBe(1)
    await page.getByRole('button', { name: '撤掉' }).click()
    await expect.poll(() => dimsIn(screen.container).length).toBe(0)
  })

  it('不在 DeviceProvider 里（骨架示例单独渲染）：就地画一层，铺满最近的定位祖先', async () => {
    const screen = await render(
      <div data-theme="dark" className="relative" style={{ width: values.layout.screen.width, height: values.layout.screen.height }} data-testid="host">
        <NightDim />
      </div>,
    )
    const host = screen.container.querySelector<HTMLElement>('[data-testid="host"]')!
    const dim = dimsIn(host)
    expect(dim).toHaveLength(1)
    expect(dim[0]!.parentElement).toBe(host)
    expect(getComputedStyle(dim[0]!).display).toBe('block')
    const h = host.getBoundingClientRect()
    const r = dim[0]!.getBoundingClientRect()
    expect([r.width, r.height]).toEqual([h.width, h.height])
  })

  it('不挡点击：蒙层盖住的按钮，elementFromPoint 命中的是按钮，真实点击也能触发', async () => {
    const onPress = vi.fn()
    const screen = await render(
      <DeviceProvider theme="dark">
        <Pressable onPress={onPress}>下面的按钮</Pressable>
        <NightDim />
      </DeviceProvider>,
    )
    await expect.poll(() => dimsIn(screen.container).length).toBe(1)
    const button = page.getByRole('button', { name: '下面的按钮' }).element() as HTMLElement
    const r = button.getBoundingClientRect()
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    expect(hit === button || button.contains(hit)).toBe(true)
    await page.getByRole('button', { name: '下面的按钮' }).click()
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('盖在半屏面板与它的遮罩之上（夜间稿里全局遮罩是屏帧最上面的图层），面板的关闭按钮照样点得到', async () => {
    const onClose = vi.fn()
    const screen = await render(
      <DeviceProvider theme="dark">
        <Sheet visible title="面板" onClose={onClose}>内容</Sheet>
        <NightDim />
      </DeviceProvider>,
    )
    await expect.poll(() => dimsIn(screen.container).length).toBe(1)
    const close = await vi.waitFor(() => {
      const el = document.querySelector<HTMLElement>('.ddmc-sheet-close')
      if (!el) throw new Error('面板还没渲染出来')
      return el
    })
    const dim = dimsIn(screen.container)[0]!
    const dimZ = Number(getComputedStyle(dim).zIndex)
    for (const sel of ['.ddmc-sheet', '.ddmc-sheet .adm-mask', '.ddmc-sheet-body']) {
      const z = Number(getComputedStyle(document.querySelector(sel)!).zIndex)
      expect(dimZ, sel).toBeGreaterThan(z)
    }
    // 实际绘制顺序（D3 评审 Minor 1：z-index 数字在不同的层叠上下文里没有可比性）：关闭按钮、面板正文、面板上方的遮罩，三处都在蒙层下面
    const r = close.getBoundingClientRect()
    const body = document.querySelector<HTMLElement>('.ddmc-sheet-body')!.getBoundingClientRect()
    const mask = document.querySelector<HTMLElement>('.ddmc-sheet .adm-mask')!
    const device = screen.container.querySelector<HTMLElement>('[data-ddmc-device]')!.getBoundingClientRect()
    expectAbove(stackAt(dim, r.left + r.width / 2, r.top + r.height / 2), dim, close, '关闭按钮')
    expectAbove(stackAt(dim, body.left + body.width / 2, body.top + body.height / 2), dim, document.querySelector('.ddmc-sheet-body')!, '面板正文')
    expectAbove(stackAt(dim, device.left + device.width / 2, device.top + 1), dim, mask, '面板上方的遮罩')
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    expect(hit === close || close.contains(hit)).toBe(true)
  })
})

describe('背景图压暗（60% 黑）', () => {
  it('ImageDim：暗黑模式显示、黑色 60%、不接收指针、aria-hidden；浅色不渲染', async () => {
    const screen = await render(
      <>
        <div data-theme="dark" className="relative" data-testid="dark"><ImageDim /></div>
        <div data-theme="light" className="relative" data-testid="light"><ImageDim /></div>
      </>,
    )
    const dark = screen.container.querySelector<HTMLElement>('[data-testid="dark"] [data-part="image-dim"]')!
    const light = screen.container.querySelector<HTMLElement>('[data-testid="light"] [data-part="image-dim"]')!
    expect(getComputedStyle(dark).display).toBe('block')
    expect(getComputedStyle(dark).backgroundColor).toBe('rgba(0, 0, 0, 0.6)')
    expect(getComputedStyle(dark).pointerEvents).toBe('none')
    expect(dark.getAttribute('aria-hidden')).toBe('true')
    expect(getComputedStyle(light).display).toBe('none')
  })

  it('withImageDim：渐变背景上叠一层压暗——暗黑模式黑色 60%，浅色全透明（原来的背景层不变）', async () => {
    const bg = vars.gradient.brand
    const screen = await render(
      <>
        <div data-theme="dark" data-testid="dark" style={{ height: values.size['44'], backgroundImage: withImageDim(bg) }} />
        <div data-theme="light" data-testid="light" style={{ height: values.size['44'], backgroundImage: withImageDim(bg) }} />
        <div data-theme="light" data-testid="plain" style={{ height: values.size['44'], backgroundImage: bg }} />
      </>,
    )
    const image = (id: string) => getComputedStyle(screen.container.querySelector(`[data-testid="${id}"]`)!).backgroundImage
    expect(image('dark')).toBe(`linear-gradient(rgba(0, 0, 0, 0.6), rgba(0, 0, 0, 0.6)), ${image('plain')}`)
    expect(image('light')).toBe(`linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0)), ${image('plain')}`)
  })
})

describe('状态栏、横条与图标在暗黑模式下的颜色', () => {
  /** 状态栏时间文字的颜色 */
  const timeColor = (root: ParentNode) => getComputedStyle(root.querySelector('[data-ddmc-component="StatusBar"] span')!).color

  it('StatusBar theme="dark"（浅色页面用的深色字）：浅色 #1A1A1A，暗黑模式变浅色字 #F9F9F9（夜间稿 2315:25787 状态栏的时间与图标）', async () => {
    const screen = await render(
      <>
        <div data-theme="light" data-testid="light"><StatusBar theme="dark" /></div>
        <div data-theme="dark" data-testid="dark"><StatusBar theme="dark" /></div>
      </>,
    )
    expect(timeColor(screen.container.querySelector('[data-testid="light"]')!)).toBe(rgb('#1A1A1A'))
    expect(timeColor(screen.container.querySelector('[data-testid="dark"]')!)).toBe(rgb('#F9F9F9'))
  })

  it('StatusBar theme="light" 与不传（深色、彩色背景上的白字，首页头部等强制浅色状态栏）：两种模式都是白色；灵动岛两种模式都是纯黑', async () => {
    const screen = await render(
      <>
        <div data-theme="light" data-testid="l1"><StatusBar theme="light" /></div>
        <div data-theme="dark" data-testid="d1"><StatusBar theme="light" /></div>
        <div data-theme="dark" data-testid="d2"><StatusBar /></div>
      </>,
    )
    for (const id of ['l1', 'd1', 'd2']) {
      const root = screen.container.querySelector(`[data-testid="${id}"]`)!
      expect(timeColor(root), id).toBe(rgb('#FFFFFF'))
      expect(getComputedStyle(root.querySelector('.rounded-full')!).backgroundColor, id).toBe(rgb('#000000'))
    }
  })

  /** 横条本身的颜色 */
  const barColor = (root: ParentNode) => getComputedStyle(root.querySelector('[data-ddmc-component="HomeIndicator"] > div')!).backgroundColor

  it('HomeIndicator 不传 mode：跟随页面主题——浅色黑条、暗黑模式白条（CSS 变量切换，不读 JS）', async () => {
    const screen = await render(
      <>
        <div data-theme="light" data-testid="light"><HomeIndicator /></div>
        <div data-theme="dark" data-testid="dark"><HomeIndicator /></div>
      </>,
    )
    expect(barColor(screen.container.querySelector('[data-testid="light"]')!)).toBe(rgb('#000000'))
    expect(barColor(screen.container.querySelector('[data-testid="dark"]')!)).toBe(rgb('#FFFFFF'))
  })

  it('HomeIndicator 显式传 mode（页面主动指定）：不随主题变——light 两种模式都是黑条，dark 两种模式都是白条', async () => {
    const screen = await render(
      <>
        <div data-theme="dark" data-testid="d-light"><HomeIndicator mode="light" /></div>
        <div data-theme="light" data-testid="l-dark"><HomeIndicator mode="dark" /></div>
      </>,
    )
    expect(barColor(screen.container.querySelector('[data-testid="d-light"]')!)).toBe(rgb('#000000'))
    expect(barColor(screen.container.querySelector('[data-testid="l-dark"]')!)).toBe(rgb('#FFFFFF'))
  })

  it('TabBar 自带的横条跟随页面主题：暗黑模式是白条', async () => {
    const screen = await render(
      <div data-theme="dark">
        <TabBar items={[{ key: 'home', label: '首页', iconAsset: 'home' }]} defaultValue="home" onChange={() => {}} />
      </div>,
    )
    expect(barColor(screen.container)).toBe(rgb('#FFFFFF'))
  })

  it('Icon（单色、currentColor）：icon-primary 浅色 #1A1A1A、暗黑模式 #F9F9F9（夜间稿 3210:6761 点赞图标描边）', async () => {
    const screen = await render(
      <>
        <span data-theme="light" data-testid="light"><Icon name="like" className="icon-primary" /></span>
        <span data-theme="dark" data-testid="dark"><Icon name="like" className="icon-primary" /></span>
      </>,
    )
    const stroke = (id: string) => getComputedStyle(screen.container.querySelector(`[data-testid="${id}"] svg [stroke]`)!).stroke
    expect(stroke('light')).toBe(rgb('#1A1A1A'))
    expect(stroke('dark')).toBe(rgb('#F9F9F9'))
  })
})
