import type { ReactNode } from 'react'
import { useState } from 'react'
import { Toast as AntdToast } from 'antd-mobile'
import { values } from '@ddmc-ds/tokens'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { DeviceProvider, getDeviceContainer, useDeviceContainer, useDeviceScrollLocked } from '../../src/device/index.js'
import { Dialog } from '../../src/dialog/Dialog.js'
import { dialogContract, dialogDemos } from '../../src/dialog/index.js'
import { ImageViewer } from '../../src/image-viewer/ImageViewer.js'
import type { ImageViewerRef } from '../../src/image-viewer/ImageViewer.js'
import { imageViewerContract, imageViewerDemos } from '../../src/image-viewer/index.js'
import { Menu } from '../../src/menu/Menu.js'
import { menuContract, menuDemos } from '../../src/menu/index.js'
import { Sheet } from '../../src/sheet/Sheet.js'
import { sheetContract, sheetDemos } from '../../src/sheet/index.js'
import { Toast } from '../../src/toast/Toast.js'
import { clearToast, showToast, toastDemos } from '../../src/toast/index.js'
import { expectHitBoxHits, touchMinPx } from '../touch-target.js'

// 参考机型（layout.screen；设计负责人 2026-09-30 决定 D-7 起为 390×844）：视口一律从设计变量取，不写死数字（守卫：tools/structure/test/device-viewport.test.ts）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

/** 当前聚焦元素的文案，去掉全部空白——`<Icon>` 用 dangerouslySetInnerHTML 内联渲染原始 SVG，
 * 源文件里的缩进换行本身是 SVG 内的文本节点，会被父元素的 `textContent` 一并读出来（穿插在图标和
 * 文案之间），直接用原始 `textContent` 断言在带图标的按钮/菜单项上会带一堆看不见的空白，这里统一
 * 去空白后再比较。 */
function activeElementText(): string | undefined {
  return document.activeElement?.textContent?.replace(/\s+/g, '')
}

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

  it('Track C：Escape 触发 onClose', async () => {
    const onClose = vi.fn()
    await render(
      <DeviceProvider>
        <Sheet visible title="优惠明细" onClose={onClose}>
          <div>面板内容</div>
        </Sheet>
      </DeviceProvider>,
    )

    await userEvent.keyboard('{Escape}')

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('打开时焦点移入：有标题时聚焦标题（tabIndex=-1、无焦点环——原型截图/导出页面的打开态不出现焦点环，也不在真机上自动弹出键盘）', async () => {
    const onClose = vi.fn()
    const screen = await render(
      <DeviceProvider>
        <Sheet visible title="优惠明细" onClose={onClose}>
          <div>面板内容</div>
        </Sheet>
      </DeviceProvider>,
    )

    const title = screen.getByText('优惠明细')
    await expect.element(title).toHaveFocus()
    expect(getComputedStyle(title.element()).outlineStyle).toBe('none')
  })

  it('打开时焦点移入：没有标题时，children 里有可聚焦元素则聚焦第一个', async () => {
    const onClose = vi.fn()
    const screen = await render(
      <DeviceProvider>
        <Sheet visible onClose={onClose}>
          <input aria-label="备注" />
        </Sheet>
      </DeviceProvider>,
    )

    await expect.element(screen.getByRole('textbox', { name: '备注' })).toHaveFocus()
  })

  it('打开时焦点移入：没有标题、children 也没有可聚焦元素时聚焦关闭按钮', async () => {
    const onClose = vi.fn()
    const screen = await render(
      <DeviceProvider>
        <Sheet visible onClose={onClose}>
          <div>面板内容</div>
        </Sheet>
      </DeviceProvider>,
    )

    await expect.element(screen.getByRole('button', { name: '关闭' })).toHaveFocus()
  })

  it('关闭后焦点恢复到打开前聚焦的元素', async () => {
    function Host() {
      const [open, setOpen] = useState(false)
      return (
        <DeviceProvider>
          <button onClick={() => setOpen(true)}>触发</button>
          <Sheet visible={open} title="优惠明细" onClose={() => setOpen(false)}>
            <div>面板内容</div>
          </Sheet>
        </DeviceProvider>
      )
    }
    const screen = await render(<Host />)
    const trigger = screen.getByRole('button', { name: '触发' })

    await trigger.click()
    await expect.element(screen.getByText('优惠明细')).toHaveFocus()

    await userEvent.keyboard('{Escape}')
    await expect.poll(() => document.activeElement).toBe(trigger.element())
  })

  it('焦点陷阱：从标题出发 Tab 在关闭按钮与内容可聚焦元素之间循环，不跑到面板外', async () => {
    const onClose = vi.fn()
    const screen = await render(
      <DeviceProvider>
        <Sheet visible title="填写备注" onClose={onClose}>
          <input aria-label="备注" />
        </Sheet>
      </DeviceProvider>,
    )

    await expect.element(screen.getByText('填写备注')).toHaveFocus()

    await userEvent.tab()
    await expect.element(screen.getByRole('button', { name: '关闭' })).toHaveFocus()

    await userEvent.tab()
    await expect.element(screen.getByRole('textbox', { name: '备注' })).toHaveFocus()

    await userEvent.tab()
    await expect.element(screen.getByRole('button', { name: '关闭' })).toHaveFocus()

    await userEvent.tab({ shift: true })
    await expect.element(screen.getByRole('textbox', { name: '备注' })).toHaveFocus()
  })

  it('closeLabel 覆盖关闭按钮的无障碍名称（CONVENTIONS.md 第 5 节）', async () => {
    const onClose = vi.fn()
    const screen = await render(
      <DeviceProvider>
        <Sheet visible title="优惠券" closeLabel="关闭优惠券面板" onClose={onClose}>
          <div>面板内容</div>
        </Sheet>
      </DeviceProvider>,
    )

    await expect.element(screen.getByRole('button', { name: '关闭优惠券面板' })).toBeInTheDocument()
  })

  it('关闭按钮为 54×54，图标 24px，可见区域可点击且标题避让', async () => {
    const onClose = vi.fn()
    const screen = await render(
      <DeviceProvider>
        <Sheet visible title="优惠明细" onClose={onClose}>
          <div>面板内容</div>
        </Sheet>
      </DeviceProvider>,
    )

    const closeEl = screen.getByRole('button', { name: '关闭' }).element()
    const box = closeEl.getBoundingClientRect()
    expect(box.width).toBe(54)
    expect(box.height).toBe(54)
    // 顶角遵循面板 18px 圆角裁切；在圆角以下验证横向完整点击区域。
    expectHitBoxHits(closeEl, { left: box.left, right: box.right, top: box.top + 18, bottom: box.bottom })
    expect(closeEl.querySelector('svg')!.getBoundingClientRect().width).toBe(24)
    expect(screen.getByText('优惠明细').element().getBoundingClientRect().right).toBeLessThanOrEqual(box.left)
    await screen.getByRole('button', { name: '关闭' }).click()
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('默认自适应模式内容少时保持屏幕高度的 25%', async () => {
    await render(
      <DeviceProvider>
        <Sheet visible title="优惠明细" onClose={() => {}}><div>优惠内容</div></Sheet>
      </DeviceProvider>,
    )
    const panel = document.querySelector('.ddmc-sheet-body')!
    const expected = Number.parseFloat(values.layout.screen.height) * values.sheet.minHeight
    await expect.poll(() => panel.getBoundingClientRect().height).toBeCloseTo(expected, 0)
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

describe('Dialog（弹窗）', () => {
  const CONFIRM_ACTIONS = [
    { key: 'cancel', text: '取消', tone: 'secondary' as const },
    { key: 'confirm', text: '确认删除', tone: 'danger' as const },
  ]

  function ConfirmHost({ onSelect, onClose }: { onSelect?: (payload: { key: string }) => void; onClose: () => void }) {
    return (
      <DeviceProvider>
        <Dialog visible title="确认删除" description="删除后无法恢复" actions={CONFIRM_ACTIONS} onSelect={onSelect} onClose={onClose} />
      </DeviceProvider>
    )
  }

  it('打开时面板元素是设备容器的后代（带观测标记），标题与正文都渲染出来', async () => {
    const onClose = vi.fn()
    await render(<ConfirmHost onClose={onClose} />)

    const device = document.querySelector('[data-ddmc-device]')
    expect(device).not.toBeNull()

    const panel = device!.querySelector(`[data-ddmc-component="${dialogContract.name}"]`)
    expect(panel).not.toBeNull()
    expect(panel!.getAttribute('data-ddmc-version')).toBe(dialogContract.version)
    expect(panel!.getAttribute('role')).toBe('dialog')
    expect(panel!.getAttribute('aria-modal')).toBe('true')

    await expect.element(page.getByText('确认删除').first()).toBeInTheDocument()
    await expect.element(page.getByText('删除后无法恢复')).toBeInTheDocument()
  })

  it('Track C：打开时锁定 document.body 滚动，同时置位设备容器的滚动锁定信号；关闭后都还原', async () => {
    function ScrollLockProbe() {
      const locked = useDeviceScrollLocked()
      return <span>{locked ? '容器已锁定' : '容器未锁定'}</span>
    }
    function Host() {
      const [open, setOpen] = useState(false)
      return (
        <DeviceProvider>
          <ScrollLockProbe />
          <button onClick={() => setOpen(true)}>打开</button>
          <Dialog visible={open} title="确认删除" actions={CONFIRM_ACTIONS} onSelect={() => {}} onClose={() => setOpen(false)} />
        </DeviceProvider>
      )
    }
    const screen = await render(<Host />)
    await expect.element(page.getByText('容器未锁定')).toBeInTheDocument()
    expect(document.body.style.overflow).not.toBe('hidden')

    await screen.getByRole('button', { name: '打开' }).click()
    await expect.element(page.getByText('容器已锁定')).toBeInTheDocument()
    expect(document.body.style.overflow).toBe('hidden')

    await userEvent.keyboard('{Escape}')
    await expect.element(page.getByText('容器未锁定')).toBeInTheDocument()
    expect(document.body.style.overflow).not.toBe('hidden')
  })

  it('P3-R18：iOS 橡皮筋穿透——锁定时 body 变成 fixed 并补回滚动偏移，关闭后完全还原', async () => {
    function Host() {
      const [open, setOpen] = useState(false)
      return (
        <DeviceProvider>
          <button onClick={() => setOpen(true)}>打开</button>
          <Dialog visible={open} title="确认删除" actions={CONFIRM_ACTIONS} onSelect={() => {}} onClose={() => setOpen(false)} />
        </DeviceProvider>
      )
    }

    const bodyStyleBefore = { overflow: document.body.style.overflow, position: document.body.style.position, top: document.body.style.top }

    const screen = await render(<Host />)
    await screen.getByRole('button', { name: '打开' }).click()

    // 关键断言：只把 overflow 切成 hidden 挡不住 iOS 的整页回弹，必须同时把 body 变成 fixed
    expect(document.body.style.overflow).toBe('hidden')
    expect(document.body.style.position).toBe('fixed')
    expect(document.body.style.top).toBe(`${-window.scrollY}px`)
    expect(document.body.style.width).toBe('100%')

    await userEvent.keyboard('{Escape}')

    expect(document.body.style.overflow).toBe(bodyStyleBefore.overflow)
    expect(document.body.style.position).toBe(bodyStyleBefore.position)
    expect(document.body.style.top).toBe(bodyStyleBefore.top)
  })

  it('点击 action 按钮触发 onSelect，携带对应的 key；不会自己调用 onClose（由调用方决定）', async () => {
    const onSelect = vi.fn()
    const onClose = vi.fn()
    const screen = await render(<ConfirmHost onSelect={onSelect} onClose={onClose} />)

    await screen.getByRole('button', { name: '确认删除' }).click()

    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect).toHaveBeenCalledWith({ key: 'confirm' })
    expect(onClose).not.toHaveBeenCalled()
  })

  it('P1-R11：没有 onSelect 时 action 渲染为不可交互元素，文案仍显示', async () => {
    const onClose = vi.fn()
    await render(<ConfirmHost onClose={onClose} />)

    const device = document.querySelector('[data-ddmc-device]')!
    expect(device.querySelectorAll('button').length).toBe(0)
    await expect.element(page.getByText('确认删除').first()).toBeInTheDocument()
  })

  it('遮罩行为：没有自定义内容（确认类）时点击遮罩触发 onClose', async () => {
    const onClose = vi.fn()
    await render(<ConfirmHost onSelect={() => {}} onClose={onClose} />)

    const mask = document.querySelector('[data-ddmc-dialog-mask]')
    expect(mask).not.toBeNull()
    ;(mask as HTMLElement).click()

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('遮罩行为：带自定义内容（输入类）时点击遮罩不触发 onClose（保护用户已输入的内容）', async () => {
    const onClose = vi.fn()
    await render(
      <DeviceProvider>
        <Dialog visible title="修改备注" actions={[{ key: 'save', text: '保存' }]} onClose={onClose}>
          <input aria-label="门牌号" />
        </Dialog>
      </DeviceProvider>,
    )

    const mask = document.querySelector('[data-ddmc-dialog-mask]')
    expect(mask).not.toBeNull()
    ;(mask as HTMLElement).click()

    expect(onClose).not.toHaveBeenCalled()
  })

  it('Escape 触发 onClose', async () => {
    const onClose = vi.fn()
    await render(<ConfirmHost onSelect={() => {}} onClose={onClose} />)

    await userEvent.keyboard('{Escape}')

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('打开时焦点移入：有 actions 时聚焦最后一个 action 按钮（视觉上的主操作位置）', async () => {
    const onClose = vi.fn()
    await render(<ConfirmHost onSelect={() => {}} onClose={onClose} />)

    await expect.poll(() => activeElementText()).toBe('确认删除')
  })

  it('打开时焦点移入：没有 actions 时聚焦弹窗容器本身（tabIndex=-1）', async () => {
    const onClose = vi.fn()
    await render(
      <DeviceProvider>
        <Dialog visible description="纯提示，没有操作按钮" onClose={onClose} />
      </DeviceProvider>,
    )

    const panel = document.querySelector('[role="dialog"]')
    expect(panel).not.toBeNull()
    expect(panel!.getAttribute('tabindex')).toBe('-1')
    await expect.poll(() => document.activeElement).toBe(panel)
  })

  it('打开时焦点移入：输入类结构（有自定义内容）聚焦内容里第一个可聚焦元素（输入框），不是最后一个 action 按钮——WAI-ARIA APG 对数据录入对话框的建议是聚焦首个字段', async () => {
    const inputDemo = dialogDemos.find((demo) => demo.name === 'input')
    expect(inputDemo).toBeDefined()
    await render(<>{inputDemo!.render()}</>)

    const input = document.querySelector<HTMLInputElement>('#ddmc-dialog-demo-input')
    expect(input).not.toBeNull()
    await expect.poll(() => document.activeElement).toBe(input)
  })

  it('焦点陷阱：Tab/Shift+Tab 只在弹窗内的可聚焦元素间循环', async () => {
    const onClose = vi.fn()
    await render(<ConfirmHost onSelect={() => {}} onClose={onClose} />)

    await expect.poll(() => activeElementText()).toBe('确认删除')

    await userEvent.tab()
    await expect.poll(() => activeElementText()).toBe('取消')

    await userEvent.tab()
    await expect.poll(() => activeElementText()).toBe('确认删除')

    await userEvent.tab({ shift: true })
    await expect.poll(() => activeElementText()).toBe('取消')
  })

  it('关闭后焦点恢复到打开前聚焦的元素', async () => {
    function Host() {
      const [open, setOpen] = useState(false)
      return (
        <DeviceProvider>
          <button onClick={() => setOpen(true)}>触发</button>
          <Dialog visible={open} title="确认删除" actions={[{ key: 'confirm', text: '确认删除' }]} onSelect={() => setOpen(false)} onClose={() => setOpen(false)} />
        </DeviceProvider>
      )
    }
    const screen = await render(<Host />)
    const trigger = screen.getByRole('button', { name: '触发' })

    await trigger.click()
    await expect.poll(() => activeElementText()).toBe('确认删除')

    await userEvent.keyboard('{Escape}')
    await expect.poll(() => document.activeElement).toBe(trigger.element())
  })
})

describe('Menu（菜单）', () => {
  const ITEMS = [
    { key: 'share', label: '分享', icon: 'Share2' as const },
    { key: 'widget', label: '添加到小组件', icon: 'widget' as const },
    { key: 'rule', label: '规则', icon: 'Info circle' as const },
  ]

  it('打开时面板是设备容器的后代（带观测标记），role=menu 包含三个 role=menuitem，首项获得焦点', async () => {
    await render(
      <DeviceProvider>
        <Menu visible items={ITEMS} onSelect={() => {}} onClose={() => {}} />
      </DeviceProvider>,
    )

    const device = document.querySelector('[data-ddmc-device]')
    expect(device).not.toBeNull()

    const menu = device!.querySelector(`[data-ddmc-component="${menuContract.name}"]`)
    expect(menu).not.toBeNull()
    expect(menu!.getAttribute('data-ddmc-version')).toBe(menuContract.version)
    expect(menu!.getAttribute('role')).toBe('menu')
    expect(menu!.querySelectorAll('[role="menuitem"]').length).toBe(3)

    await expect.poll(() => activeElementText()).toBe('分享')
  })

  it('ArrowDown/ArrowUp 在菜单项之间移动焦点，越界回绕', async () => {
    await render(
      <DeviceProvider>
        <Menu visible items={ITEMS} onSelect={() => {}} onClose={() => {}} />
      </DeviceProvider>,
    )

    await expect.poll(() => activeElementText()).toBe('分享')
    await userEvent.keyboard('{ArrowDown}')
    await expect.poll(() => activeElementText()).toBe('添加到小组件')
    await userEvent.keyboard('{ArrowDown}')
    await expect.poll(() => activeElementText()).toBe('规则')
    await userEvent.keyboard('{ArrowDown}')
    await expect.poll(() => activeElementText()).toBe('分享')
    await userEvent.keyboard('{ArrowUp}')
    await expect.poll(() => activeElementText()).toBe('规则')
  })

  it('Home/End 跳到第一项/最后一项', async () => {
    await render(
      <DeviceProvider>
        <Menu visible items={ITEMS} onSelect={() => {}} onClose={() => {}} />
      </DeviceProvider>,
    )

    await expect.poll(() => activeElementText()).toBe('分享')
    await userEvent.keyboard('{End}')
    await expect.poll(() => activeElementText()).toBe('规则')
    await userEvent.keyboard('{Home}')
    await expect.poll(() => activeElementText()).toBe('分享')
  })

  it('Enter/Space 选中当前聚焦项，触发 onSelect（不自动关闭，由调用方决定）', async () => {
    const onSelect = vi.fn()
    const onClose = vi.fn()
    await render(
      <DeviceProvider>
        <Menu visible items={ITEMS} onSelect={onSelect} onClose={onClose} />
      </DeviceProvider>,
    )

    await expect.poll(() => activeElementText()).toBe('分享')
    await userEvent.keyboard('{ArrowDown}')
    await userEvent.keyboard('{Enter}')
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect).toHaveBeenCalledWith({ key: 'widget' })

    await userEvent.keyboard(' ')
    expect(onSelect).toHaveBeenCalledTimes(2)
    expect(onSelect).toHaveBeenNthCalledWith(2, { key: 'widget' })
    expect(onClose).not.toHaveBeenCalled()
  })

  it('Escape 关闭菜单并把焦点还给触发元素', async () => {
    function Host() {
      const [open, setOpen] = useState(false)
      return (
        <DeviceProvider>
          <button onClick={() => setOpen(true)}>更多</button>
          <Menu visible={open} items={ITEMS} onSelect={() => {}} onClose={() => setOpen(false)} />
        </DeviceProvider>
      )
    }
    const screen = await render(<Host />)
    const trigger = screen.getByRole('button', { name: '更多' })

    await trigger.click()
    await expect.poll(() => activeElementText()).toBe('分享')

    await userEvent.keyboard('{Escape}')
    await expect.poll(() => document.activeElement).toBe(trigger.element())
  })

  it('点外部关闭菜单并把焦点还给触发元素', async () => {
    function Host() {
      const [open, setOpen] = useState(false)
      return (
        <DeviceProvider>
          <button onClick={() => setOpen(true)}>更多</button>
          <span>外部区域</span>
          <Menu visible={open} items={ITEMS} onSelect={() => {}} onClose={() => setOpen(false)} />
        </DeviceProvider>
      )
    }
    const screen = await render(<Host />)
    const trigger = screen.getByRole('button', { name: '更多' })

    await trigger.click()
    await expect.poll(() => activeElementText()).toBe('分享')

    await screen.getByText('外部区域').click()
    await expect.poll(() => document.activeElement).toBe(trigger.element())
  })

  it('P1-R11：没有 onSelect 时菜单项渲染为不可交互元素，文案与图标仍显示', async () => {
    await render(
      <DeviceProvider>
        <Menu visible items={ITEMS} onClose={() => {}} />
      </DeviceProvider>,
    )

    const menu = document.querySelector(`[data-ddmc-component="${menuContract.name}"]`)!
    expect(menu.querySelectorAll('button').length).toBe(0)
    await expect.element(page.getByText('分享')).toBeInTheDocument()
  })
})

// Track C（fix-wave.md）：Dialog/Menu/ImageViewer/Sheet 各自独立的 document 级 Escape 监听器改成
// 共享的浮层栈（useEscape，见 behavior/escape-stack.ts）——两层浮层同时打开时，Escape 应该只关闭
// 最上面那一层，不是把两个监听器都触发。用 Dialog 内部弹出 Menu 这个真实场景组合验证（不是两个孤立
// harness），确保迁移后的 Dialog/Menu 实例真的共用同一个模块级栈，不是各自以为自己是"唯一"浮层。
describe('浮层栈（Escape 只关最上层，两个真实浮层组件组合验证）', () => {
  function StackedHost() {
    const [dialogOpen, setDialogOpen] = useState(true)
    const [menuOpen, setMenuOpen] = useState(false)
    return (
      <DeviceProvider>
        <Dialog
          visible={dialogOpen}
          title="确认删除"
          actions={[{ key: 'menu', text: '更多' }]}
          onSelect={() => setMenuOpen(true)}
          onClose={() => setDialogOpen(false)}
        />
        <Menu visible={menuOpen} items={[{ key: 'share', label: '分享' }]} onSelect={() => {}} onClose={() => setMenuOpen(false)} />
      </DeviceProvider>
    )
  }

  it('Dialog 打开后从中弹出 Menu：按一次 Escape 只关 Menu，Dialog 仍然打开', async () => {
    const screen = await render(<StackedHost />)
    await screen.getByRole('button', { name: '更多' }).click()
    await expect.element(page.getByText('分享')).toBeInTheDocument()
    await expect.element(page.getByText('确认删除').first()).toBeInTheDocument()

    await userEvent.keyboard('{Escape}')

    await expect.element(page.getByText('分享')).not.toBeInTheDocument()
    await expect.element(page.getByText('确认删除').first()).toBeInTheDocument()
  })

  it('关掉 Menu 之后再按一次 Escape，轮到 Dialog 关闭', async () => {
    const screen = await render(<StackedHost />)
    await screen.getByRole('button', { name: '更多' }).click()
    await expect.element(page.getByText('分享')).toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    await expect.element(page.getByText('分享')).not.toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    await expect.element(page.getByText('确认删除').first()).not.toBeInTheDocument()
  })
})

describe('ImageViewer（图片查看器）', () => {
  it('图片的 alt 是中文序号（"图片 N/M"），不是图片 URL（Task 13b 复审：用 imageRender 替换默认 <img>，保留 ref 转发，缩放/拖动不受影响）', async () => {
    const onClose = vi.fn()
    await render(
      <DeviceProvider>
        <ImageViewer visible images={[PIXEL, PIXEL]} onClose={onClose} />
      </DeviceProvider>,
    )
    const device = document.querySelector('[data-ddmc-device]')!
    const alts = Array.from(device.querySelectorAll('.adm-image-viewer-content img')).map((img) => img.getAttribute('alt'))
    expect(alts).toEqual(['图片 1/2', '图片 2/2'])
  })

  // 1x1 透明 GIF：测试只关心打开/关闭/切换等交互行为，不关心图片是否真的加载成功，用数据 URI
  // 避免真实网络请求（浏览器测试环境里请求一个假 URL 会产生真实的网络失败噪音）。
  const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBTAA7'

  it('打开时观测标记与 antd 弹层内容都是设备容器的后代', async () => {
    const onClose = vi.fn()
    await render(
      <DeviceProvider>
        <ImageViewer visible images={[PIXEL]} onClose={onClose} />
      </DeviceProvider>,
    )

    const device = document.querySelector('[data-ddmc-device]')
    expect(device).not.toBeNull()

    const marker = device!.querySelector(`[data-ddmc-component="${imageViewerContract.name}"]`)
    expect(marker).not.toBeNull()
    expect(marker!.getAttribute('data-ddmc-version')).toBe(imageViewerContract.version)

    expect(device!.querySelector('.adm-image-viewer-content')).not.toBeNull()
  })

  it('Track C：antd 的 .adm-mask 节点补上 role="dialog"/aria-modal="true"（antd 没有暴露 props 修改，只能在焦点移入时顺带修正，与既有摘掉 aria-hidden 同一处 DOM patch）', async () => {
    const onClose = vi.fn()
    await render(
      <DeviceProvider>
        <ImageViewer visible images={[PIXEL]} onClose={onClose} />
      </DeviceProvider>,
    )

    await expect
      .poll(() => document.querySelector('.adm-mask')?.getAttribute('role'))
      .toBe('dialog')
    const mask = document.querySelector('.adm-mask')!
    expect(mask.getAttribute('aria-modal')).toBe('true')
    expect(mask.getAttribute('aria-hidden')).toBeNull()
  })

  it('Track C：焦点陷阱——容器内只有关闭按钮一个可聚焦元素，Tab/Shift+Tab 都不会把焦点带出浮层', async () => {
    const onClose = vi.fn()
    const screen = await render(
      <DeviceProvider>
        <ImageViewer visible images={[PIXEL]} onClose={onClose} />
      </DeviceProvider>,
    )
    await expect.element(screen.getByRole('button', { name: '关闭' })).toHaveFocus()

    await userEvent.tab()
    await expect.element(screen.getByRole('button', { name: '关闭' })).toHaveFocus()

    await userEvent.tab({ shift: true })
    await expect.element(screen.getByRole('button', { name: '关闭' })).toHaveFocus()
  })

  it('点击关闭按钮触发 onClose', async () => {
    const onClose = vi.fn()
    const screen = await render(
      <DeviceProvider>
        <ImageViewer visible images={[PIXEL]} onClose={onClose} />
      </DeviceProvider>,
    )

    await screen.getByRole('button', { name: '关闭' }).click()

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closeLabel 可覆盖：同时驱动可见文字与无障碍名称，两者保持一致（Track B 收口）', async () => {
    const onClose = vi.fn()
    const screen = await render(
      <DeviceProvider>
        <ImageViewer visible images={[PIXEL]} onClose={onClose} closeLabel="退出预览" />
      </DeviceProvider>,
    )
    await expect.element(screen.getByRole('button', { name: '退出预览' })).toBeInTheDocument()
    await expect.element(screen.getByText('退出预览')).toBeInTheDocument()
    await expect.element(screen.getByRole('button', { name: '关闭' })).not.toBeInTheDocument()
  })

  it('关闭按钮触控热区至少 44×44（不需要 hit-area-* 工具类：按钮没有实色背景，min-h-touch-min 直接让自身高度真实达标，横向由内容天然超过 44px，见 image-viewer/rules.md）', async () => {
    const onClose = vi.fn()
    const screen = await render(
      <DeviceProvider>
        <ImageViewer visible images={[PIXEL]} onClose={onClose} />
      </DeviceProvider>,
    )
    const closeEl = screen.getByRole('button', { name: '关闭' }).element()
    // 这里不用 hit-area-* 的扩展公式（symmetricHitBox 等）——按钮自身的 border box 已经真实达到
    // 44×44，直接量 getBoundingClientRect 就是符合预期的做法，用 elementFromPoint 在这个真实盒子
    // 的边缘取样，验证方式与其它 hit-area-* 场景一致（同一份 expectHitBoxHits 工具）。
    const rect = closeEl.getBoundingClientRect()
    expect(rect.width, '横向由 px-16 内边距+图标+间距+文案天然超过 44px').toBeGreaterThanOrEqual(touchMinPx())
    expect(rect.height, 'min-h-touch-min 直接让按钮自身高度达到 44px').toBeGreaterThanOrEqual(touchMinPx())
    expectHitBoxHits(closeEl, { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom })
  })

  it('点击遮罩触发 onClose', async () => {
    const onClose = vi.fn()
    await render(
      <DeviceProvider>
        <ImageViewer visible images={[PIXEL]} onClose={onClose} />
      </DeviceProvider>,
    )

    const mask = document.querySelector('.adm-mask')
    expect(mask).not.toBeNull()
    ;(mask as HTMLElement).click()

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('Escape 触发 onClose', async () => {
    const onClose = vi.fn()
    await render(
      <DeviceProvider>
        <ImageViewer visible images={[PIXEL]} onClose={onClose} />
      </DeviceProvider>,
    )

    await userEvent.keyboard('{Escape}')

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('打开时焦点移入关闭按钮，关闭后焦点回到打开前聚焦的元素', async () => {
    function Host() {
      const [open, setOpen] = useState(false)
      return (
        <DeviceProvider>
          <button onClick={() => setOpen(true)}>查看大图</button>
          <ImageViewer visible={open} images={[PIXEL]} onClose={() => setOpen(false)} />
        </DeviceProvider>
      )
    }
    const screen = await render(<Host />)
    const trigger = screen.getByRole('button', { name: '查看大图' })

    await trigger.click()
    await expect.element(screen.getByRole('button', { name: '关闭' })).toHaveFocus()

    await userEvent.keyboard('{Escape}')
    await expect.poll(() => document.activeElement).toBe(trigger.element())
  })

  it('切换图片：ref.swipeTo 触发 onIndexChange，antd 内置的 N/M 计数器文案跟着变化', async () => {
    const onIndexChange = vi.fn()
    const viewerRef: { current: ImageViewerRef | null } = { current: null }
    await render(
      <DeviceProvider>
        <ImageViewer ref={viewerRef} visible images={[PIXEL, PIXEL, PIXEL]} onClose={() => {}} onIndexChange={onIndexChange} />
      </DeviceProvider>,
    )

    await expect.element(page.getByText('1 / 3')).toBeInTheDocument()

    viewerRef.current!.swipeTo(1)
    expect(onIndexChange).toHaveBeenCalledWith({ index: 1 })
    await expect.element(page.getByText('2 / 3')).toBeInTheDocument()
  })

  it('单图时不显示 antd 内置的 N/M 计数器', async () => {
    await render(
      <DeviceProvider>
        <ImageViewer visible images={[PIXEL]} onClose={() => {}} />
      </DeviceProvider>,
    )

    const indicator = document.querySelector('.adm-image-viewer-indicator')
    expect(indicator).not.toBeNull()
    expect(getComputedStyle(indicator as Element).display).toBe('none')
  })

  it('每次打开都跳到 defaultIndex（重新打开不会停留在上一次关闭前滑到的位置）', async () => {
    // antd-mobile 的 MultiImageViewer 组件本身在 visible=false 期间不会卸载（与 Sheet/Popup 同样的
    // 常驻挂载模式），它内部的当前索引状态只在挂载时读取一次 defaultIndex——这条用例验证 ImageViewer
    // 自己补的"每次 visible 变 true 都显式跳回 defaultIndex" 效果（见 ImageViewer.tsx 对应注释）。
    const viewerRef: { current: ImageViewerRef | null } = { current: null }
    function Host() {
      const [open, setOpen] = useState(true)
      return (
        <DeviceProvider>
          <button onClick={() => setOpen(true)}>重新打开</button>
          <ImageViewer ref={viewerRef} visible={open} images={[PIXEL, PIXEL, PIXEL]} defaultIndex={0} onClose={() => setOpen(false)} />
        </DeviceProvider>
      )
    }
    const screen = await render(<Host />)
    await expect.element(page.getByText('1 / 3')).toBeInTheDocument()

    // 先滑到第 2 张，再关闭、重新打开
    viewerRef.current!.swipeTo(1)
    await expect.element(page.getByText('2 / 3')).toBeInTheDocument()

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await screen.getByRole('button', { name: '重新打开' }).click()

    await expect.element(page.getByText('1 / 3')).toBeInTheDocument()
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

// Toast 示例截图前的两步：渲染前 holdToastOpen()，渲染后 waitForToastFullyShown()。两步都与执行机快慢有关。

/**
 * 等气泡完全淡入。antd-mobile 的遮罩（`.adm-toast-mask`，气泡在它里面）用 react-spring 逐帧改行内 opacity，从 0 淡到 1；
 * 截图参数 `animations: 'disabled'` 只停 CSS 动画，管不到这种 JS 驱动的动画。Vitest 以「连续两张截图相同」判稳定，
 * 掉帧时两张截图会落在同一帧里，截到半透明的气泡——实测把每个 requestAnimationFrame 推迟 80ms，截到的是淡入第一帧
 * （不透明度约 0.03），与基准差 5000 多个像素。所以等遮罩计算后的 opacity 真正到 1。契约标记（`data-ddmc-component`
 * 占位 span）在 React 提交时就有了，比遮罩出现还早（上面那次实测早约 100ms），不能拿来等。等待上限与截图本身等稳定的上限（5 秒）相同。
 */
async function waitForToastFullyShown(container: HTMLElement): Promise<void> {
  await expect
    .poll(
      () => {
        const mask = container.querySelector('.adm-toast-mask')
        return mask && getComputedStyle(mask).opacity
      },
      { timeout: 5000 },
    )
    .toBe('1')
}

/**
 * 截图期间不让 Toast 自动关闭。示例没传 duration，antd-mobile 默认 2 秒后关闭并淡出；掉帧时淡入本身就更慢（react-spring
 * 每帧前进的时间有上限，淡入固定要 7 帧左右），淡入加截图超过 2 秒就会落进淡出过程——实测每帧推迟 300ms 时，不加这一步，
 * 气泡没等完全显示就被关掉了。把 antd 的默认时长设成 0（不自动关闭），测完恢复成 antd 自带的 2000ms。
 */
function holdToastOpen(): void {
  AntdToast.config({ duration: 0 })
  onTestFinished(() => AntdToast.config({ duration: 2000 }))
}

// final-fix E3（架构方案 §5.5「每个示例自动截图」）：遍历 Sheet/Toast 的每一个示例（都是"打开态"——
// Toast 只在 visible 时才渲染任何东西，Sheet 的示例同样都传 visible，见各自的 demos.tsx），
// 而不是像以前那样只截固定的第一个/唯一一个示例。
describe('组件示例截图基准（参考机型视口（layout.screen），每个契约的每个示例）', () => {
  for (const demo of sheetDemos) {
    it(`sheet：${demo.name}`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      // Track E（final-review.md I7）：见 packages/ui/test/browser/components.test.tsx 同名
      // describe block 顶部注释。
      const screen = await render(<div style={{ lineHeight: 0 }}>{demo.render()}</div>)
      await expect.element(screen.locator).toMatchScreenshot(`sheet-${demo.name}`)
    })
  }

  for (const demo of toastDemos) {
    it(`toast：${demo.name}`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      holdToastOpen()
      const screen = await render(<div style={{ lineHeight: 0 }}>{demo.render()}</div>)
      // Toast.show() 是 antd-mobile 的命令式调用，挂载到设备容器是在 React 提交之外发生的一步，之后还有一段 JS 驱动的淡入；
      // 等它完全显示再截图（见 waitForToastFullyShown）。Sheet 走 Popup 的常规 React 渲染路径，没有这个时序问题，不需要这一步。
      await waitForToastFullyShown(screen.container)
      await expect.element(screen.locator).toMatchScreenshot(`toast-${demo.name}`)
    })
  }

  // Dialog/Menu 都是自研组件（task-10-report.md 的 antd-vs-自研决策），内部用 createPortal 把内容
  // 传送到设备容器，走的是常规 React 渲染路径（不是 antd-mobile 的命令式 API），跟 Sheet 同样不需要
  // Toast 那条 expect.poll 等待步骤。示例（demos.tsx）本身已经把 visible 固定传 true，渲染出来就是
  // 打开态；焦点移入等副作用发生在同一个 effect 时序里，不影响截图的视觉稳定性。
  //
  // Track E controller 追加范围：`dialog：multi-actions` 是 Track C 发现的一个预置 flaky 截图
  // （fix-wave-report.md Track C 第 9 节：偶发 1000 像素差异，出现在"取消"按钮描边附近，还原到
  // Track C 之前的 Dialog.tsx 依然复现，判定与 Track C 无关，但也没有根治）。诊断（本轮）：Dialog
  // 打开时用 `useOverlayFocus` 对 `actions` 里最后一个按钮（`multi-actions` 示例是"取消"，见
  // dialog.demos.tsx）调用程序化 `.focus()`；`Pressable`/`OptionalPressable`
  // （packages/ui/src/pressable/Pressable.tsx）是裸 `<button>`，没有任何自定义 `:focus`/
  // `:focus-visible` 样式，完全依赖 Chromium 的 UA 默认描边——而 `:focus-visible` 对"程序化
  // focus() 该不该显示描边"的判定依据当前输入模态（上一次是键盘还是指针交互），在 Vitest 浏览器
  // 模式共享同一个页面上下文运行一整个文件的多个 `it()` 时，这个模态状态会跨用例遗留、不由单个
  // 测试自己决定——同一个道理在 Track C 报告里也复现过一次（Sheet 关闭按钮的描边在 ui/blocks
  // 两个环境里不一致）。已提交的基线是"不带描边"（多次重跑稳定通过的状态），修复：截图前用一次
  // 真实的、Playwright 派发的鼠标点击（`userEvent.click`，不是未受信任的 `dispatchEvent`）点在
  // 遮罩上——点遮罩不会移动焦点（遮罩没有 tabindex，不是可聚焦元素，浏览器不会把焦点从已聚焦的
  // 按钮上挪开），但会把当前输入模态显式钉死成"指针"，`:focus-visible` 会据此把已聚焦按钮上的
  // 描边（如果因为遗留的键盘模态而出现）retroactively 去掉——不依赖这次运行之前发生过什么，因此
  // 是确定性的。对 `hasCustomContent`（`children`）的示例同样安全：点遮罩在这种结构下是显式
  // no-op（`handleMaskClick` 的 `if (hasCustomContent) return`），且文本输入框的描边不受输入
  // 模态影响（WHATWG/浏览器对可编辑控件的 `:focus-visible` 判定不看模态，一律显示），不会被误清除。
  for (const demo of dialogDemos) {
    it(`dialog：${demo.name}`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await render(<div style={{ lineHeight: 0 }}>{demo.render()}</div>)
      const mask = document.querySelector('[data-ddmc-dialog-mask]')
      if (mask) await userEvent.click(mask, { position: { x: 4, y: 4 } })
      await expect.element(screen.locator).toMatchScreenshot(`dialog-${demo.name}`)
    })
  }

  for (const demo of menuDemos) {
    it(`menu：${demo.name}`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await render(<div style={{ lineHeight: 0 }}>{demo.render()}</div>)
      await expect.poll(() => document.activeElement === document.querySelector('[role="menuitem"]')).toBe(true)
      const wrapper = document.querySelector('[role="menu"]')?.parentElement
      if (wrapper) await userEvent.click(wrapper, { position: { x: 2, y: 2 } })
      await expect.element(screen.locator).toMatchScreenshot(`menu-${demo.name}`)
    })
  }

  // ImageViewer 同 Dialog/Menu：常规 React 渲染路径（antd-mobile 的 getContainer 在有 DOM 的浏览器
  // 环境下走 createPortal），示例已经把 visible 固定传 true，不需要 Toast 那条 expect.poll 等待步骤。
  for (const demo of imageViewerDemos) {
    it(`image-viewer：${demo.name}`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await render(<div style={{ lineHeight: 0 }}>{demo.render()}</div>)
      await expect.poll(() => document.activeElement === document.querySelector('.ddmc-image-viewer button')).toBe(true)
      const mask = document.querySelector('.ddmc-image-viewer')
      if (mask) await userEvent.click(mask, { position: { x: 4, y: 4 } })
      await expect.element(screen.locator).toMatchScreenshot(`image-viewer-${demo.name}`)
    })
  }
})

// 组件暗黑模式 D4（docs/superpowers/plans/2026-10-09-dark-mode.md D4）：同一个示例在暗黑模式下的截图基准，与浅色同一套结构——
// 同一视口（layout.screen）、同一取景（外层 lineHeight: 0 的 <div>，截 vitest-browser-react 的 container），只是这层 <div> 写
// data-theme="dark"（与页面根节点、设备容器写主题的做法相同）并铺上页面底（bg-page，夜间 #0C0C0C）。基准名在浅色名后加 -dark，
// 浅色基准一张不变。
// 打开态的等待步骤与浅色相同（Toast 保持打开并等淡入结束，Dialog 点一下遮罩钉住指针输入模态），见上面浅色循环的注释。
describe('组件示例暗色截图基准（data-theme="dark"，参考机型视口（layout.screen），每个契约的每个示例）', () => {
  const darkRender = (node: ReactNode) =>
    render(
      <div data-theme="dark" className="bg-page" style={{ lineHeight: 0 }}>
        {node}
      </div>,
    )

  for (const demo of sheetDemos) {
    it(`sheet：${demo.name}（暗色）`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await darkRender(demo.render())
      await expect.element(screen.locator).toMatchScreenshot(`sheet-${demo.name}-dark`)
    })
  }

  for (const demo of toastDemos) {
    it(`toast：${demo.name}（暗色）`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      holdToastOpen()
      const screen = await darkRender(demo.render())
      await waitForToastFullyShown(screen.container)
      await expect.element(screen.locator).toMatchScreenshot(`toast-${demo.name}-dark`)
    })
  }

  for (const demo of dialogDemos) {
    it(`dialog：${demo.name}（暗色）`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await darkRender(demo.render())
      const mask = document.querySelector('[data-ddmc-dialog-mask]')
      if (mask) await userEvent.click(mask, { position: { x: 4, y: 4 } })
      await expect.element(screen.locator).toMatchScreenshot(`dialog-${demo.name}-dark`)
    })
  }

  for (const demo of menuDemos) {
    it(`menu：${demo.name}（暗色）`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await darkRender(demo.render())
      await expect.poll(() => document.activeElement === document.querySelector('[role="menuitem"]')).toBe(true)
      const wrapper = document.querySelector('[role="menu"]')?.parentElement
      if (wrapper) await userEvent.click(wrapper, { position: { x: 2, y: 2 } })
      await expect.element(screen.locator).toMatchScreenshot(`menu-${demo.name}-dark`)
    })
  }

  for (const demo of imageViewerDemos) {
    it(`image-viewer：${demo.name}（暗色）`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await darkRender(demo.render())
      await expect.poll(() => document.activeElement === document.querySelector('.ddmc-image-viewer button')).toBe(true)
      const mask = document.querySelector('.ddmc-image-viewer')
      if (mask) await userEvent.click(mask, { position: { x: 4, y: 4 } })
      await expect.element(screen.locator).toMatchScreenshot(`image-viewer-${demo.name}-dark`)
    })
  }
})
