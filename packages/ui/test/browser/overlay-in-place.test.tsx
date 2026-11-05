// 浮层就地展示（@ddmc-ds/ui/overlay-in-place，只给文档画布用；设计负责人 2026-10-14：「弹窗组件画布内的设备和透明遮罩去掉，仅保留弹窗本身即可」，
// 同日追加「其他浮层组件也一起改」）。上下文里：
// - DeviceProvider 按内容定高（同 size="content"），不传 size、传 size="screen" 都一样；
// - Dialog、Sheet、Toast、Menu 把组件自己画的东西（弹窗卡片、半屏面板、提示气泡、菜单卡片与三角箭头）就地渲染在自己所在的位置：
//   不 portal、不画遮罩、不锁滚动、不抢焦点、不登记 Escape（Menu 也不监听点外部关闭，Toast 也不自动消失）；画出来的东西与真实浮层相同（逐字或逐项比计算样式）。
// ImageViewer 本身是整屏组件（黑底是它自己的界面），不读这个上下文（主会话裁定），这里不测。
// 不在上下文里的真实浮层行为由 overlays.test.tsx 守着（照旧通过）；这里另加一条 Dialog 的对照：同样的写法不套上下文时仍 portal 到设备容器、有遮罩、设备容器整屏。
//
// 断言的是几何事实与 DOM 事实（组件在哪个元素里、焦点在哪、body 的样式、计算样式），不是类名。
import type { ReactNode } from 'react'
import { useState } from 'react'
import { values } from '@ddmc-ds/tokens'
import { describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { DeviceProvider, useDeviceScrollLocked } from '../../src/device/index.js'
import { OverlayInPlace } from '../../src/device/overlay-in-place.js'
import { Dialog } from '../../src/dialog/Dialog.js'
import { dialogDemos } from '../../src/dialog/index.js'
import { Menu } from '../../src/menu/Menu.js'
import { menuDemos } from '../../src/menu/index.js'
import { Sheet } from '../../src/sheet/Sheet.js'
import { sheetDemos } from '../../src/sheet/index.js'
import { Toast } from '../../src/toast/Toast.js'
import { toastDemos } from '../../src/toast/index.js'

// 参考机型（layout.screen，D-7 起 390×844）：尺寸一律从设计变量取，不写死数字（守卫：tools/structure/test/device-viewport.test.ts）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }
const DIALOG_WIDTH = Number.parseFloat(values.dialog.width)

const CONFIRM_ACTIONS = [
  { key: 'cancel', text: '取消', tone: 'secondary' as const },
  { key: 'confirm', text: '确认删除', tone: 'danger' as const },
]
const MENU_ITEMS = [
  { key: 'share', label: '分享' },
  { key: 'rule', label: '规则' },
]

const cardIn = (root: ParentNode) => root.querySelector<HTMLElement>('[data-ddmc-component="Dialog"]')
const sheetIn = (root: ParentNode) => root.querySelector<HTMLElement>('[data-ddmc-component="Sheet"]')
const menuIn = (root: ParentNode) => root.querySelector<HTMLElement>('[data-ddmc-component="Menu"]')
const bubbleIn = (root: ParentNode) => root.querySelector<HTMLElement>('.adm-toast-main')
const rectOf = (el: Element) => {
  const r = el.getBoundingClientRect()
  return { width: r.width, height: r.height }
}

/** 等几帧再读：真实浮层的焦点移入、滚动锁都在提交后的 effect 里（Sheet 还要等 antd Popup 的一帧），等过这一轮才能说「没有发生」 */
async function settle(): Promise<void> {
  for (let i = 0; i < 3; i++) await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  await new Promise((resolve) => setTimeout(resolve, 50))
}

/** body 上浮层会改的几项内联样式（Dialog 锁滚动改的就是这几项） */
const bodyStyle = () => ({ overflow: document.body.style.overflow, position: document.body.style.position, top: document.body.style.top, width: document.body.style.width })

function ScrollLockProbe() {
  return <span>{useDeviceScrollLocked() ? '容器已锁定' : '容器未锁定'}</span>
}

/**
 * 上下文里的公共检查：打开前聚焦的按钮在浮层出现后仍是焦点（不抢焦点）；body 样式不变、设备容器的滚动锁定信号不置位（不锁滚动）；
 * 按 Escape 不触发 onClose（不登记 Escape）。overlay(open, onClose) 返回要放进设备容器的浮层，ready 判断它画出来了
 */
async function expectNoOverlayBehavior(overlay: (open: boolean, onClose: () => void) => ReactNode, ready: (root: ParentNode) => Element | null): Promise<void> {
  const onClose = vi.fn()
  function Host() {
    const [open, setOpen] = useState(false)
    return (
      <OverlayInPlace>
        <DeviceProvider>
          <ScrollLockProbe />
          <button onClick={() => setOpen(true)}>打开</button>
          {overlay(open, onClose)}
        </DeviceProvider>
      </OverlayInPlace>
    )
  }
  const before = bodyStyle()
  const screen = await render(<Host />)
  const trigger = screen.getByRole('button', { name: '打开' })
  await trigger.click()
  await expect.poll(() => ready(screen.container)).not.toBeNull()
  await settle()
  expect(document.activeElement, '焦点还在打开前聚焦的按钮上，没有移进浮层').toBe(trigger.element())
  await expect.element(page.getByText('容器未锁定')).toBeInTheDocument()
  expect(bodyStyle(), 'body 的 overflow/position/top/width 都没被改').toEqual(before)
  await userEvent.keyboard('{Escape}')
  await settle()
  expect(onClose, '按 Escape 不触发 onClose').not.toHaveBeenCalled()
  await screen.unmount()
}

describe('设备容器在「浮层就地展示」里按内容定高', () => {
  it('不传 size、size="screen" 都按内容定高：宽 layout.screen.width，高 = 内容高', async () => {
    const screen = await render(
      <OverlayInPlace>
        <DeviceProvider>
          <div style={{ height: 120 }} />
        </DeviceProvider>
        <DeviceProvider size="screen">
          <div style={{ height: 120 }} />
        </DeviceProvider>
      </OverlayInPlace>,
    )
    const rects = [...screen.container.querySelectorAll('[data-ddmc-device]')].map((el) => el.getBoundingClientRect())
    expect(rects.map((r) => [r.width, r.height])).toEqual([
      [DEVICE.width, 120],
      [DEVICE.width, 120],
    ])
  })
})

describe('Dialog 就地展示：只画弹窗卡片', () => {
  it('卡片就地渲染在 Dialog 自己所在的元素里，不 portal 到设备容器；没有遮罩', async () => {
    const screen = await render(
      <OverlayInPlace>
        <DeviceProvider>
          <div data-testid="host">
            <Dialog visible title="确认删除" description="删除后无法恢复" actions={CONFIRM_ACTIONS} onSelect={() => {}} onClose={() => {}} />
          </div>
        </DeviceProvider>
      </OverlayInPlace>,
    )
    const host = screen.container.querySelector('[data-testid="host"]')!
    const card = cardIn(screen.container)
    expect(card, '卡片画出来了').not.toBeNull()
    expect(host.contains(card), '卡片在 Dialog 的父元素里（就地），不是被 portal 到设备容器的直接子节点上').toBe(true)
    expect(document.querySelector('[data-ddmc-dialog-mask]'), '没有遮罩').toBeNull()
  })

  it('对照：同样的写法不套上下文时，卡片仍 portal 到设备容器、外面是遮罩，设备容器整屏', async () => {
    const screen = await render(
      <DeviceProvider>
        <div data-testid="host">
          <Dialog visible title="确认删除" description="删除后无法恢复" actions={CONFIRM_ACTIONS} onSelect={() => {}} onClose={() => {}} />
        </div>
      </DeviceProvider>,
    )
    const device = screen.container.querySelector<HTMLElement>('[data-ddmc-device]')!
    const host = screen.container.querySelector('[data-testid="host"]')!
    const card = cardIn(screen.container)!
    const mask = document.querySelector('[data-ddmc-dialog-mask]')
    expect(host.contains(card), '真实弹窗不在 Dialog 的父元素里').toBe(false)
    expect(mask?.parentElement, '遮罩是设备容器的直接子节点').toBe(device)
    expect(mask!.contains(card), '卡片在遮罩里').toBe(true)
    const rect = device.getBoundingClientRect()
    expect([rect.width, rect.height], '设备容器整屏').toEqual([DEVICE.width, DEVICE.height])
  })

  it('不抢焦点、不锁滚动、不登记 Escape', async () => {
    await expectNoOverlayBehavior(
      (open, onClose) => <Dialog visible={open} title="确认删除" actions={CONFIRM_ACTIONS} onSelect={() => {}} onClose={onClose} />,
      cardIn,
    )
  })

  it('输入类示例：输入框不被聚焦', async () => {
    const inputDemo = dialogDemos.find((demo) => demo.name === 'input')!
    const screen = await render(<OverlayInPlace>{inputDemo.render()}</OverlayInPlace>)
    await expect.poll(() => cardIn(screen.container)).not.toBeNull()
    await settle()
    const input = document.querySelector('#ddmc-dialog-demo-input')
    expect(input, '输入框画出来了').not.toBeNull()
    expect(document.activeElement, '输入框没有被聚焦').not.toBe(input)
    expect(cardIn(screen.container)!.contains(document.activeElement), '焦点不在卡片里').toBe(false)
  })

  it('卡片与真实弹窗逐字相同（结构、样式、观测标记、role="dialog"、aria-modal、tabindex）：outerHTML 只差 useId 生成的 id 取值', async () => {
    const normalize = (html: string) => html.replace(/(\bid|aria-labelledby|aria-describedby)="[^"]*"/g, '$1="…"')
    const tree = () => <Dialog visible title="确认删除" description="删除后无法恢复" actions={CONFIRM_ACTIONS} onSelect={() => {}} onClose={() => {}} />
    const real = await render(<DeviceProvider>{tree()}</DeviceProvider>)
    const realHtml = normalize(cardIn(real.container)!.outerHTML)
    await real.unmount()
    const inPlace = await render(
      <OverlayInPlace>
        <DeviceProvider>{tree()}</DeviceProvider>
      </OverlayInPlace>,
    )
    const card = cardIn(inPlace.container)!
    expect(normalize(card.outerHTML)).toBe(realHtml)
    // 就地展示的卡片 aria 关联照样指向自己的标题、正文
    expect(document.getElementById(card.getAttribute('aria-labelledby')!)?.textContent).toBe('确认删除')
    expect(document.getElementById(card.getAttribute('aria-describedby')!)?.textContent).toBe('删除后无法恢复')
  })

  it('设备容器高 = 卡片高；卡片宽 dialog.width，在设备容器里水平居中', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(
      <OverlayInPlace>
        <DeviceProvider>
          <Dialog visible title="确认删除" description="删除后无法恢复" actions={CONFIRM_ACTIONS} onSelect={() => {}} onClose={() => {}} />
        </DeviceProvider>
      </OverlayInPlace>,
    )
    const device = screen.container.querySelector<HTMLElement>('[data-ddmc-device]')!.getBoundingClientRect()
    const card = cardIn(screen.container)!.getBoundingClientRect()
    expect(device.width, '宽度仍是设备宽度').toBe(DEVICE.width)
    expect(device.height, '高度就是卡片高，不是整屏').toBe(card.height)
    expect(card.width, '卡片宽度不变（dialog.width）').toBe(DIALOG_WIDTH)
    expect(card.left - device.left, '卡片左右留白相等（水平居中）').toBeCloseTo(device.right - card.right, 5)
  })
})

describe('Sheet 就地展示：只画半屏面板（宽度仍是设备宽，圆角顶边照旧）', () => {
  it('面板就地渲染在 Sheet 自己所在的元素里，不 portal 到设备容器；没有遮罩（.adm-mask）', async () => {
    const screen = await render(
      <OverlayInPlace>
        <DeviceProvider>
          <div data-testid="host">
            <Sheet visible title="优惠明细" onClose={() => {}}>
              <span>内容</span>
            </Sheet>
          </div>
        </DeviceProvider>
      </OverlayInPlace>,
    )
    await expect.poll(() => sheetIn(screen.container)).not.toBeNull()
    expect(screen.container.querySelector('[data-testid="host"]')!.contains(sheetIn(screen.container)), '面板在 Sheet 的父元素里（就地）').toBe(true)
    expect(document.querySelector('.adm-mask'), '没有遮罩').toBeNull()
  })

  it('不抢焦点、不锁滚动、不登记 Escape', async () => {
    await expectNoOverlayBehavior(
      (open, onClose) => (
        <Sheet visible={open} title="优惠明细" onClose={onClose}>
          <button>内容里的按钮</button>
        </Sheet>
      ),
      sheetIn,
    )
  })

  for (const demo of sheetDemos.filter((demo) => demo.name !== 'motion')) {
    it(`${demo.name}（${demo.label}）：面板（.ddmc-sheet-body）与真实面板逐字相同、一样大（宽 = 设备宽），圆角顶边照旧；设备容器高 = 面板高`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const real = await render(<>{demo.render()}</>)
      await expect.poll(() => document.querySelector('.ddmc-sheet-body')).not.toBeNull()
      await settle()
      const realBody = document.querySelector<HTMLElement>('.ddmc-sheet-body')!
      const realHtml = realBody.outerHTML
      const realRect = rectOf(realBody)
      const realRadius = getComputedStyle(realBody).borderTopLeftRadius
      await real.unmount()

      const screen = await render(<OverlayInPlace>{demo.render()}</OverlayInPlace>)
      await expect.poll(() => screen.container.querySelector('.ddmc-sheet-body')).not.toBeNull()
      const body = screen.container.querySelector<HTMLElement>('.ddmc-sheet-body')!
      expect(body.outerHTML, '面板 DOM 与真实面板逐字相同').toBe(realHtml)
      const rect = body.getBoundingClientRect()
      expect(rect.width, '面板宽度 = 设备宽').toBe(DEVICE.width)
      expect(rect.height, '面板高度与真实面板相同（max85 仍是整屏高的 85%）').toBeCloseTo(realRect.height, 1)
      expect(realRect.width).toBe(DEVICE.width)
      expect(getComputedStyle(body).borderTopLeftRadius, '圆角顶边照旧').toBe(realRadius)
      expect(realRadius, '真实面板本来就有圆角顶边').not.toBe('0px')
      const device = screen.container.querySelector('[data-ddmc-device]')!.getBoundingClientRect()
      expect(device.height, '设备容器高 = 面板高，不是整屏').toBeCloseTo(rect.height, 1)
      expect(rect.top - device.top, '面板从设备容器顶上开始').toBe(0)
    })
  }
})

describe('Toast 就地展示：只画提示气泡', () => {
  it('气泡就地渲染，没有 antd 的遮罩与整屏包层（.adm-mask、.adm-toast-wrap）；观测标记的占位 span 照旧', async () => {
    const screen = await render(
      <OverlayInPlace>
        <DeviceProvider>
          <div data-testid="host">
            <Toast visible content="已收藏" onClose={() => {}} />
          </div>
        </DeviceProvider>
      </OverlayInPlace>,
    )
    await expect.poll(() => bubbleIn(screen.container)).not.toBeNull()
    expect(screen.container.querySelector('[data-testid="host"]')!.contains(bubbleIn(screen.container)), '气泡在 Toast 的父元素里（就地）').toBe(true)
    await settle()
    expect(document.querySelector('.adm-mask'), '没有 antd 的遮罩').toBeNull()
    expect(document.querySelector('.adm-toast-wrap'), '没有整屏包层').toBeNull()
    expect(screen.container.querySelector('[data-ddmc-component="Toast"]'), '观测标记照旧').not.toBeNull()
  })

  it('不自动消失：过了 duration 气泡仍在，onClose 不触发', async () => {
    const onClose = vi.fn()
    const screen = await render(
      <OverlayInPlace>
        <DeviceProvider>
          <Toast visible content="已收藏" duration={50} onClose={onClose} />
        </DeviceProvider>
      </OverlayInPlace>,
    )
    await expect.poll(() => bubbleIn(screen.container)).not.toBeNull()
    await new Promise((resolve) => setTimeout(resolve, 300))
    expect(bubbleIn(screen.container), '气泡还在').not.toBeNull()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('气泡与真实气泡一样：DOM（去掉 style 属性）逐字相同，宽高与外观的计算值（底色、圆角、内边距、文字、背景模糊、最大最小宽度）相同；设备容器高 = 气泡高，气泡水平居中', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const demo = toastDemos[0]!
    const KEYS = ['backgroundColor', 'color', 'borderTopLeftRadius', 'borderBottomRightRadius', 'paddingTop', 'paddingLeft', 'font', 'backdropFilter', 'maxWidth', 'minWidth', 'textAlign'] as const
    const look = (el: HTMLElement) => {
      const s = getComputedStyle(el)
      return { ...rectOf(el), ...Object.fromEntries(KEYS.map((k) => [k, s[k]])) }
    }
    // 气泡这一段的 DOM（.adm-toast-main 连同里面的 AutoCenter）去掉 style 属性后的 outerHTML：真实气泡的 top 是 antd 写的行内样式，就地展示没有它，
    // 其余结构、类名、文字应当逐字相同——antd-mobile 升级改了气泡结构时这里直接失败（评审 Minor 3）
    const markup = (el: HTMLElement) => {
      const clone = el.cloneNode(true) as HTMLElement
      for (const node of [clone, ...clone.querySelectorAll('*')]) node.removeAttribute('style')
      return clone.outerHTML
    }
    const real = await render(<>{demo.render()}</>)
    await expect.poll(() => bubbleIn(document)).not.toBeNull()
    await settle()
    const realLook = look(bubbleIn(document)!)
    const realMarkup = markup(bubbleIn(document)!)
    await real.unmount()
    // 真实气泡是 antd 命令式渲染的，卸载在下一个宏任务里（DeviceProvider.tsx 的 unstableSetRender），等它没了再画就地展示的
    await expect.poll(() => bubbleIn(document)).toBeNull()

    const screen = await render(<OverlayInPlace>{demo.render()}</OverlayInPlace>)
    await expect.poll(() => bubbleIn(screen.container)).not.toBeNull()
    const bubble = bubbleIn(screen.container)!
    expect(markup(bubble), '气泡 DOM（去掉 style 属性）与真实气泡逐字相同').toBe(realMarkup)
    expect(look(bubble)).toEqual(realLook)
    const device = screen.container.querySelector('[data-ddmc-device]')!.getBoundingClientRect()
    const rect = bubble.getBoundingClientRect()
    expect(device.height, '设备容器高 = 气泡高').toBeCloseTo(rect.height, 1)
    expect(rect.left - device.left, '气泡水平居中').toBeCloseTo(device.right - rect.right, 1)
  })
})

describe('Menu 就地展示：只画菜单卡片（连同三角箭头），放在画布中间', () => {
  it('菜单就地渲染在 Menu 自己所在的元素里，不 portal、不绝对定位', async () => {
    const screen = await render(
      <OverlayInPlace>
        <DeviceProvider>
          <div data-testid="host">
            <Menu visible items={MENU_ITEMS} onSelect={() => {}} onClose={() => {}} />
          </div>
        </DeviceProvider>
      </OverlayInPlace>,
    )
    const menu = menuIn(screen.container)
    expect(menu, '菜单卡片画出来了').not.toBeNull()
    expect(screen.container.querySelector('[data-testid="host"]')!.contains(menu), '菜单在 Menu 的父元素里（就地）').toBe(true)
    expect(getComputedStyle(menu!.parentElement!).position, '菜单（箭头 + 卡片）这一层不绝对定位').toBe('static')
  })

  it('不抢焦点、不锁滚动、不登记 Escape；点菜单外面也不触发 onClose', async () => {
    await expectNoOverlayBehavior((open, onClose) => <Menu visible={open} items={MENU_ITEMS} onSelect={() => {}} onClose={onClose} />, menuIn)
    const onClose = vi.fn()
    const screen = await render(
      <OverlayInPlace>
        <DeviceProvider>
          <button>外面</button>
          <Menu visible items={MENU_ITEMS} onSelect={() => {}} onClose={onClose} />
        </DeviceProvider>
      </OverlayInPlace>,
    )
    await screen.getByRole('button', { name: '外面' }).click()
    await settle()
    expect(onClose, '点菜单外面不触发 onClose').not.toHaveBeenCalled()
  })

  it('三角箭头与菜单卡片（Menu 那一层的 innerHTML）与真实菜单逐字相同；设备容器高 = 箭头 + 卡片的高，菜单水平居中', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const demo = menuDemos[0]!
    const real = await render(<>{demo.render()}</>)
    const realHtml = menuIn(document)!.parentElement!.innerHTML
    const realSize = rectOf(menuIn(document)!.parentElement!)
    await real.unmount()

    const screen = await render(<OverlayInPlace>{demo.render()}</OverlayInPlace>)
    const wrapper = menuIn(screen.container)!.parentElement!
    expect(wrapper.innerHTML, '箭头 + 卡片逐字相同').toBe(realHtml)
    expect(rectOf(wrapper), '大小与真实菜单相同').toEqual(realSize)
    const device = screen.container.querySelector('[data-ddmc-device]')!.getBoundingClientRect()
    const rect = wrapper.getBoundingClientRect()
    expect(device.height, '设备容器高 = 箭头 + 卡片的高').toBeCloseTo(rect.height, 1)
    expect(rect.left - device.left, '菜单水平居中').toBeCloseTo(device.right - rect.right, 1)
  })
})
