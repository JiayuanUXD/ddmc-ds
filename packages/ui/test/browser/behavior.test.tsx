// Track C（fix-wave.md）：共享行为 hooks 的浏览器测试——`useRovingFocus`/`useOverlayFocus`/
// `useEscape`（含浮层栈）。纯自研 hook，不涉及 antd-mobile，不需要按 component-standard.md 规则 11
// 单独隔离（那条规则只针对"封装 antd-mobile 的组件"），但仍然独立成文件：这三个 hook 面向的是
// Tabs/TabBar/Menu/SelectButton/Dialog/Sheet/ImageViewer 这些已有组件测试覆盖不到的"hook 自身的
// 通用行为"，用最小的 harness 组件直接测，不依赖任何具体业务组件。
import { useRef, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { vars } from '@ddmc-ds/tokens'
import { useEscape } from '../../src/behavior/escape-stack.js'
import { useOverlayFocus } from '../../src/behavior/overlay-focus.js'
import { useRovingFocus } from '../../src/behavior/roving-focus.js'
import type { RovingFocusOrientation } from '../../src/behavior/roving-focus.js'

function activeElementText(): string | undefined {
  return document.activeElement?.textContent?.replace(/\s+/g, '')
}

/** 同上，但 `<input>` 没有文本子节点（textContent 恒为空串），聚焦在输入框上时改读它的
 * accessible name（这里用 aria-label）——焦点陷阱测试里"字段"是一个 `<input>`，不能像按钮/菜单项
 * 那样直接读 textContent。 */
function activeElementLabel(): string | undefined {
  const el = document.activeElement
  if (!el) return undefined
  return el.textContent?.replace(/\s+/g, '') || el.getAttribute('aria-label') || undefined
}

const ITEMS = ['甲', '乙', '丙', '丁']

function RovingFocusHarness({ orientation, disabledFlags }: { orientation?: RovingFocusOrientation; disabledFlags?: boolean[] }) {
  const { itemRef, handleKeyDown } = useRovingFocus({ length: ITEMS.length, orientation, disabledFlags })
  return (
    <div>
      {ITEMS.map((label, index) => (
        <button key={label} ref={itemRef(index)} onKeyDown={(e) => handleKeyDown(e, index)} disabled={disabledFlags?.[index]}>
          {label}
        </button>
      ))}
    </div>
  )
}

describe('useRovingFocus', () => {
  it('默认水平方向：ArrowRight/ArrowLeft 移动焦点，越界回绕', async () => {
    const screen = await render(<RovingFocusHarness />)
    ;(screen.getByText('甲').element() as HTMLElement).focus()

    await userEvent.keyboard('{ArrowRight}')
    expect(activeElementText()).toBe('乙')
    await userEvent.keyboard('{ArrowRight}')
    await userEvent.keyboard('{ArrowRight}')
    expect(activeElementText()).toBe('丁')
    await userEvent.keyboard('{ArrowRight}')
    expect(activeElementText()).toBe('甲')
    await userEvent.keyboard('{ArrowLeft}')
    expect(activeElementText()).toBe('丁')
  })

  it('vertical 方向：ArrowDown/ArrowUp 移动焦点；ArrowRight/ArrowLeft 不生效', async () => {
    const screen = await render(<RovingFocusHarness orientation="vertical" />)
    ;(screen.getByText('甲').element() as HTMLElement).focus()

    await userEvent.keyboard('{ArrowRight}')
    expect(activeElementText()).toBe('甲')
    await userEvent.keyboard('{ArrowDown}')
    expect(activeElementText()).toBe('乙')
    await userEvent.keyboard('{ArrowUp}')
    expect(activeElementText()).toBe('甲')
  })

  it('both 方向（SelectButton 用）：Right/Down 都前进，Left/Up 都后退', async () => {
    const screen = await render(<RovingFocusHarness orientation="both" />)
    ;(screen.getByText('甲').element() as HTMLElement).focus()

    await userEvent.keyboard('{ArrowDown}')
    expect(activeElementText()).toBe('乙')
    await userEvent.keyboard('{ArrowRight}')
    expect(activeElementText()).toBe('丙')
    await userEvent.keyboard('{ArrowUp}')
    expect(activeElementText()).toBe('乙')
    await userEvent.keyboard('{ArrowLeft}')
    expect(activeElementText()).toBe('甲')
  })

  it('Home/End 跳到首/尾项', async () => {
    const screen = await render(<RovingFocusHarness />)
    ;(screen.getByText('甲').element() as HTMLElement).focus()

    await userEvent.keyboard('{End}')
    expect(activeElementText()).toBe('丁')
    await userEvent.keyboard('{Home}')
    expect(activeElementText()).toBe('甲')
  })

  it('disabledFlags：方向键跳过禁用项', async () => {
    const screen = await render(<RovingFocusHarness disabledFlags={[false, true, false, false]} />)
    ;(screen.getByText('甲').element() as HTMLElement).focus()

    await userEvent.keyboard('{ArrowRight}')
    expect(activeElementText()).toBe('丙')
  })
})

function OverlayFocusHarness({ visible, withField, onClose }: { visible: boolean; withField?: boolean; onClose?: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  useOverlayFocus({
    visible,
    containerRef,
    getInitialFocus: () => closeRef.current,
  })
  if (!visible) return null
  return (
    <div ref={containerRef} tabIndex={-1}>
      {withField && <input aria-label="字段" />}
      <button ref={closeRef} onClick={onClose}>
        关闭
      </button>
    </div>
  )
}

function OverlayFocusHost({ withField }: { withField?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <button onClick={() => setOpen(true)}>触发</button>
      <OverlayFocusHarness visible={open} withField={withField} onClose={() => setOpen(false)} />
    </div>
  )
}

describe('useOverlayFocus', () => {
  it('移入浮层和归还焦点时不滚动背景，即使目标位于可视区域之外', async () => {
    const example = (visible: boolean) => <div data-testid="scroll-host" style={{ height: vars.size['44'], overflowY: 'auto' }}>
      <button>背景触发</button>
      <div style={{ height: vars.layout.screen.height }} />
      <OverlayFocusHarness visible={visible} />
    </div>
    const screen = await render(example(false))
    const trigger = screen.getByRole('button', { name: '背景触发' }).element() as HTMLElement
    const host = screen.getByTestId('scroll-host').element() as HTMLElement
    trigger.focus({ preventScroll: true })
    await screen.rerender(example(true))
    await expect.poll(() => activeElementText()).toBe('关闭')
    expect(host.scrollTop).toBe(0)
    host.scrollTop = 100
    await screen.rerender(example(false))
    await expect.poll(() => document.activeElement).toBe(trigger)
    expect(host.scrollTop).toBe(100)
  })
  it('打开时聚焦 getInitialFocus 返回的目标', async () => {
    await render(<OverlayFocusHarness visible />)
    await expect.poll(() => activeElementText()).toBe('关闭')
  })

  it('关闭后焦点恢复到打开前聚焦的元素', async () => {
    const screen = await render(<OverlayFocusHost />)
    const trigger = screen.getByRole('button', { name: '触发' })
    await trigger.click()
    await expect.poll(() => activeElementText()).toBe('关闭')

    await screen.getByRole('button', { name: '关闭' }).click()
    await expect.poll(() => document.activeElement).toBe(trigger.element())
  })

  it('Tab/Shift+Tab 焦点陷阱：两个可聚焦元素之间循环，不跑到容器外', async () => {
    await render(<OverlayFocusHarness visible withField />)
    await expect.poll(() => activeElementText()).toBe('关闭')

    await userEvent.tab()
    await expect.poll(() => activeElementLabel()).toBe('字段')

    await userEvent.tab()
    await expect.poll(() => activeElementLabel()).toBe('关闭')

    await userEvent.tab({ shift: true })
    await expect.poll(() => activeElementLabel()).toBe('字段')
  })

  it('getInitialFocus 初次返回 null 时按 retryFrames 重试（antd 异步渲染场景）', async () => {
    let ready = false
    function DelayedHarness() {
      const containerRef = useRef<HTMLDivElement>(null)
      const closeRef = useRef<HTMLButtonElement>(null)
      useOverlayFocus({
        visible: true,
        containerRef,
        getInitialFocus: () => (ready ? closeRef.current : null),
        retryFrames: 5,
      })
      return (
        <div ref={containerRef} tabIndex={-1}>
          <button ref={closeRef}>关闭</button>
        </div>
      )
    }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      ready = true
    }))
    await render(<DelayedHarness />)
    await expect.poll(() => activeElementText()).toBe('关闭')
  })
})

function EscapeProbe({ visible, onEscape, label }: { visible: boolean; onEscape: () => void; label: string }) {
  useEscape(visible, onEscape)
  if (!visible) return null
  return <div>{label}</div>
}

describe('useEscape（浮层栈：Escape 只关闭最上层）', () => {
  it('两个浮层都打开时，Escape 只触发后打开的那一个', async () => {
    const onCloseA = vi.fn()
    const onCloseB = vi.fn()

    function Host() {
      const [bOpen, setBOpen] = useState(false)
      return (
        <div>
          <EscapeProbe visible onEscape={onCloseA} label="A" />
          <button onClick={() => setBOpen(true)}>打开 B</button>
          <EscapeProbe visible={bOpen} onEscape={onCloseB} label="B" />
        </div>
      )
    }

    const screen = await render(<Host />)
    await screen.getByRole('button', { name: '打开 B' }).click()

    await userEvent.keyboard('{Escape}')
    expect(onCloseB).toHaveBeenCalledTimes(1)
    expect(onCloseA).not.toHaveBeenCalled()
  })

  it('关掉最上层后，再按 Escape 轮到下一层', async () => {
    const onCloseA = vi.fn()
    const events: string[] = []

    function Host() {
      const [aOpen, setAOpen] = useState(true)
      const [bOpen, setBOpen] = useState(false)
      return (
        <div>
          <EscapeProbe
            visible={aOpen}
            onEscape={() => {
              onCloseA()
              events.push('A')
              setAOpen(false)
            }}
            label="A"
          />
          <button onClick={() => setBOpen(true)}>打开 B</button>
          <EscapeProbe
            visible={bOpen}
            onEscape={() => {
              events.push('B')
              setBOpen(false)
            }}
            label="B"
          />
        </div>
      )
    }

    const screen = await render(<Host />)
    await screen.getByRole('button', { name: '打开 B' }).click()

    await userEvent.keyboard('{Escape}')
    expect(events).toEqual(['B'])

    await userEvent.keyboard('{Escape}')
    expect(events).toEqual(['B', 'A'])
  })

  it('visible=false 时不注册，不响应 Escape', async () => {
    const onEscape = vi.fn()
    await render(<EscapeProbe visible={false} onEscape={onEscape} label="A" />)
    await userEvent.keyboard('{Escape}')
    expect(onEscape).not.toHaveBeenCalled()
  })
})
