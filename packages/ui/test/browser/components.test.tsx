import { describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { values } from '@ddmc-ds/tokens'
import { Button } from '../../src/button/Button.js'
import { CartButton } from '../../src/cart-button/CartButton.js'
import { Cell } from '../../src/cell/Cell.js'
import type { Demo } from '../../src/contract/index.js'
import { contracts, demos } from '../../src/index.js'
import { Input } from '../../src/input/Input.js'
import { Keyboard } from '../../src/keyboard/Keyboard.js'
import { Notification } from '../../src/notification/Notification.js'
import { NoticeBar } from '../../src/notice-bar/NoticeBar.js'
import { Pressable } from '../../src/pressable/Pressable.js'
import { SegmentedFilter } from '../../src/segmented-filter/SegmentedFilter.js'
import { SelectButton } from '../../src/select-button/SelectButton.js'
import { SelectButtonOption } from '../../src/select-button/SelectButtonOption.js'
import { Stepper } from '../../src/stepper/Stepper.js'
import { Switch } from '../../src/switch/Switch.js'
import { TabBar } from '../../src/tab-bar/TabBar.js'
import { Tabs } from '../../src/tabs/Tabs.js'
import { TextArea } from '../../src/text-area/TextArea.js'
import { ANTD_WRAPPER_SCREENSHOT_FILES } from '../screenshot-registry.js'
import { boxesOverlap, expectHitBoxHits, pinnedHitBox, PROBE_WRAPPER_STYLE, symmetricHitBox, touchMinPx, verticalOnlyHitBox } from '../touch-target.js'

// 参考机型（layout.screen；设计负责人 2026-09-30 决定 D-7 起为 390×844）：视口一律从设计变量取，不写死数字（守卫：tools/structure/test/device-viewport.test.ts）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

describe('Button 交互', () => {
  it('点击触发 onPress', async () => {
    const onPress = vi.fn()
    const screen = await render(<Button onPress={onPress}>去结算</Button>)
    await screen.getByRole('button', { name: '去结算' }).click()
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('disabled 时点击不触发 onPress', async () => {
    const onPress = vi.fn()
    const screen = await render(
      <Button disabled onPress={onPress}>
        去结算
      </Button>,
    )
    // force：绕过 Playwright 的可操作性检查，直接派发点击——验证浏览器对原生 disabled 按钮
    // 本身就不派发 click 事件（而不仅仅是测试工具跳过了点击）
    await screen.getByRole('button', { name: '去结算' }).click({ force: true })
    expect(onPress).not.toHaveBeenCalled()
  })
})

describe('Pressable 交互', () => {
  it('点击触发 onPress', async () => {
    const onPress = vi.fn()
    const screen = await render(<Pressable onPress={onPress}>去看看</Pressable>)
    await screen.getByRole('button', { name: '去看看' }).click()
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('聚焦后按 Enter 触发 onPress（原生 button 天生可聚焦、可键盘激活，不需要自定义按键处理）', async () => {
    const onPress = vi.fn()
    const screen = await render(<Pressable onPress={onPress}>去看看</Pressable>)
    ;(screen.getByRole('button', { name: '去看看' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{Enter}')
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('聚焦后按 Space 触发 onPress', async () => {
    const onPress = vi.fn()
    const screen = await render(<Pressable onPress={onPress}>去看看</Pressable>)
    ;(screen.getByRole('button', { name: '去看看' }).element() as HTMLElement).focus()
    await userEvent.keyboard(' ')
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('disabled 时点击不触发 onPress', async () => {
    const onPress = vi.fn()
    const screen = await render(
      <Pressable disabled onPress={onPress}>
        去看看
      </Pressable>,
    )
    await screen.getByRole('button', { name: '去看看' }).click({ force: true })
    expect(onPress).not.toHaveBeenCalled()
  })
})

describe('CartButton 交互', () => {
  it.each([
    { size: 'large', disabled: false, icon: 16, left: 5, top: 5, badgeRight: -3 },
    { size: 'large', disabled: true, icon: 16, left: 4.5, top: 5, badgeRight: -3 },
    { size: 'medium', disabled: false, icon: 14, left: 4, top: 4, badgeRight: -3 },
    { size: 'medium', disabled: true, icon: 14, left: 4, top: 4, badgeRight: -2 },
    { size: 'small', disabled: false, icon: 11, left: 3, top: 3.5, badgeRight: -3 },
  ] as const)('Figma 原生图标与角标位置：$size，disabled=$disabled', async ({ size, disabled, icon, left, top, badgeRight }) => {
    const screen = await render(<CartButton size={size} disabled={disabled} badge={{ count: 1 }} onPress={() => {}} />)
    const root = screen.getByRole('button', { name: '加入购物车' }).element()
    const rect = root.getBoundingClientRect()
    const svg = root.querySelector('[data-ddmc-component="Icon"] svg')!
    const image = svg.getBoundingClientRect()
    expect(svg.getAttribute('width')).toBe(String(icon))
    expect(image.width).toBeCloseTo(icon, 2)
    expect(image.height).toBeCloseTo(icon, 2)
    expect(image.left - rect.left).toBeCloseTo(left, 2)
    expect(image.top - rect.top).toBeCloseTo(top, 2)
    const badge = root.querySelector('[data-ddmc-component="Badge"]')!.getBoundingClientRect()
    expect(rect.right - badge.right).toBeCloseTo(badgeRight, 2)
    expect(badge.top - rect.top).toBeCloseTo(-3, 2)
  })

  it('点击触发 onPress（默认态：加入购物车）', async () => {
    const onPress = vi.fn()
    const screen = await render(<CartButton onPress={onPress} />)
    await screen.getByRole('button', { name: '加入购物车' }).click()
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('聚焦后按 Enter 触发 onPress（原生 button 天生可聚焦、可键盘激活）', async () => {
    const onPress = vi.fn()
    const screen = await render(<CartButton onPress={onPress} />)
    ;(screen.getByRole('button', { name: '加入购物车' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{Enter}')
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('聚焦后按 Space 触发 onPress', async () => {
    const onPress = vi.fn()
    const screen = await render(<CartButton onPress={onPress} />)
    ;(screen.getByRole('button', { name: '加入购物车' }).element() as HTMLElement).focus()
    await userEvent.keyboard(' ')
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('disabled 时点击不触发 onPress（原生 disabled 按钮本身就不派发 click）', async () => {
    const onPress = vi.fn()
    const screen = await render(<CartButton disabled onPress={onPress} />)
    // force：绕过 Playwright 的可操作性检查，直接派发点击——验证浏览器对原生 disabled 按钮
    // 本身就不派发 click 事件（而不仅仅是测试工具跳过了点击）
    await screen.getByRole('button', { name: '加入购物车' }).click({ force: true })
    expect(onPress).not.toHaveBeenCalled()
  })

  it('state="out-of-stock" 时仍然可点击（订阅到货提醒，不是禁用），无障碍名称变为"到货提醒"', async () => {
    const onPress = vi.fn()
    const screen = await render(<CartButton state="out-of-stock" onPress={onPress} />)
    await screen.getByRole('button', { name: '到货提醒' }).click()
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('aria-label 可覆盖默认的无障碍名称', async () => {
    const onPress = vi.fn()
    const screen = await render(<CartButton aria-label="加购到我的收藏夹" onPress={onPress} />)
    await screen.getByRole('button', { name: '加购到我的收藏夹' }).click()
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it.each(['large', 'medium', 'small'] as const)('触控热区至少 44×44（size=%s，hit-area-min：四周对称扩展，final-review.md I5 点名）', async (size) => {
    const screen = await render(
      <div style={PROBE_WRAPPER_STYLE}>
        <CartButton size={size} onPress={() => {}} />
      </div>,
    )
    const el = screen.getByRole('button', { name: '加入购物车' }).element()
    expectHitBoxHits(el, symmetricHitBox(el, touchMinPx()))
  })
})

describe('Stepper（导购与购物车统一款） 交互', () => {
  it('点击加号：非受控时展示值 +1，并以 { value } 对象调用 onChange', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper variant="shopping" defaultValue={3} onChange={onChange} max={999} />)
    await screen.getByRole('button', { name: '增加' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ value: 4 })
    await expect.element(screen.getByText('4')).toBeInTheDocument()
  })

  it('点击减号：非受控时展示值 -1，并以 { value } 对象调用 onChange', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper variant="shopping" defaultValue={3} onChange={onChange} max={999} />)
    await screen.getByRole('button', { name: '减少' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ value: 2 })
    await expect.element(screen.getByText('2')).toBeInTheDocument()
  })

  it('聚焦后按 Enter/Space 触发加号（原生 button 天生可聚焦、可键盘激活）', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper variant="shopping" defaultValue={3} onChange={onChange} max={999} />)
    ;(screen.getByRole('button', { name: '增加' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{Enter}')
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ value: 4 })
    ;(screen.getByRole('button', { name: '增加' }).element() as HTMLElement).focus()
    await userEvent.keyboard(' ')
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange).toHaveBeenLastCalledWith({ value: 5 })
  })

  it('到达 min 时减号 aria-disabled（不是原生 disabled），点击不触发 onChange 且不越界', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper variant="shopping" value={1} min={1} onChange={onChange} max={999} />)
    const minus = screen.getByRole('button', { name: '减少' })
    await expect.element(minus).toHaveAttribute('aria-disabled', 'true')
    // Playwright 把 aria-disabled="true" 当成不可操作元素，默认拒绝 click（等待它变成"enabled"，
    // 等到超时）——这是 Playwright 自己的可操作性策略，不是浏览器的行为（真实鼠标点击一个只有
    // aria-disabled、没有原生 disabled 的按钮完全不会被拦截）。这里的目的正是验证"就算真的点了也
    // 不会有效果"（组件自己 commit() 里的钳制逻辑），因此用 force 绕开 Playwright 的这道门。
    await minus.click({ force: true })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('到达 max 时加号 aria-disabled（不是原生 disabled），点击不触发 onChange 且不越界', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper variant="shopping" value={999} max={999} onChange={onChange} />)
    const plus = screen.getByRole('button', { name: '增加' })
    await expect.element(plus).toHaveAttribute('aria-disabled', 'true')
    await plus.click({ force: true })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('CONVENTIONS.md §4：焦点停在减号上时数量到达 min，焦点仍留在减号上（不像原生 disabled 那样被甩到 body）', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper variant="shopping" defaultValue={2} min={1} onChange={onChange} max={999} />)
    const minus = screen.getByRole('button', { name: '减少' }).element() as HTMLElement
    minus.focus()
    await userEvent.keyboard('{Enter}')
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ value: 1 })
    expect(document.activeElement).toBe(minus)
    await userEvent.keyboard('{Enter}')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(minus)
  })

  it('受控模式：点击后 onChange 被调用，但调用方不更新 value 时展示值保持不变（真正受控，不维护内部状态）', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper variant="shopping" value={3} onChange={onChange} max={999} />)
    await screen.getByRole('button', { name: '增加' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ value: 4 })
    await expect.element(screen.getByText('3')).toBeInTheDocument()
  })

  it('step 越过边界时钳制到 max 才调用 onChange，不是原始越界值', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper variant="shopping" defaultValue={8} step={5} max={10} onChange={onChange} />)
    await screen.getByRole('button', { name: '增加' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ value: 10 })
  })

  it('itemLabel 传入后无障碍名称带上下文', async () => {
    const screen = await render(<Stepper variant="shopping" defaultValue={3} itemLabel="有机鸡蛋" onChange={() => {}} max={999} />)
    await expect.element(screen.getByRole('button', { name: '减少有机鸡蛋数量' })).toBeInTheDocument()
    await expect.element(screen.getByRole('button', { name: '增加有机鸡蛋数量' })).toBeInTheDocument()
  })

  it('触控热区：减号/加号各自至少 44×44 且不重叠（final-review.md I5 点名；减号 hit-area-min-s 只往左扩，加号 hit-area-min-e 只往右扩，中间贴边的数字区两侧都钉死为零扩展）', async () => {
    const screen = await render(
      <div style={PROBE_WRAPPER_STYLE}>
        <Stepper variant="shopping" defaultValue={3} onChange={() => {}} max={999} />
      </div>,
    )
    const min = touchMinPx()
    const minusEl = screen.getByRole('button', { name: '减少' }).element()
    const plusEl = screen.getByRole('button', { name: '增加' }).element()
    const minusBox = pinnedHitBox(minusEl, min, 'start')
    const plusBox = pinnedHitBox(plusEl, min, 'end')
    expectHitBoxHits(minusEl, minusBox)
    expectHitBoxHits(plusEl, plusBox)
    expect(boxesOverlap(minusBox, plusBox), `减号热区 ${JSON.stringify(minusBox)} 与加号热区 ${JSON.stringify(plusBox)} 不应重叠`).toBe(false)
  })
})

describe('Stepper 交互', () => {
  it('导购联动：数量减至 0 恢复加购入口，再加购恢复数量 1', async () => {
    const demo = demos.Stepper!.find((entry) => entry.name === 'shopping-flow')!
    const screen = await render(<>{demo.render()}</>)
    await screen.getByRole('button', { name: '减少', exact: true }).click()
    await expect.element(screen.getByRole('button', { name: '加入购物车' })).toBeInTheDocument()
    await screen.getByRole('button', { name: '加入购物车' }).click()
    await expect.element(screen.getByRole('button', { name: '增加', exact: true })).toBeInTheDocument()
    await expect.element(screen.getByText('1', { exact: true })).toBeInTheDocument()
  })

  it('导购达到购买上限时加号不改变数量，减号仍可操作', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper variant="shopping" defaultValue={1} min={0} max={1} onChange={onChange} />)
    await expect.element(screen.getByRole('button', { name: '增加', exact: true })).toHaveAttribute('aria-disabled', 'true')
    await screen.getByRole('button', { name: '增加', exact: true }).click({ force: true })
    expect(onChange).not.toHaveBeenCalled()
    await screen.getByRole('button', { name: '减少', exact: true }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ value: 0 })
  })

  it('点击加号（大，默认 size）：展示值 +1，onChange 收到 { value } 对象', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper defaultValue={3} onChange={onChange} />)
    await screen.getByRole('button', { name: '增加' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ value: 4 })
    await expect.element(screen.getByText('4')).toBeInTheDocument()
  })

  it('点击减号（小）：展示值 -1', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper size="small" defaultValue={3} onChange={onChange} />)
    await screen.getByRole('button', { name: '减少' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ value: 2 })
    await expect.element(screen.getByText('2')).toBeInTheDocument()
  })

  it('聚焦后按 Enter/Space 触发按钮', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper defaultValue={3} onChange={onChange} />)
    ;(screen.getByRole('button', { name: '增加' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{Enter}')
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ value: 4 })
    ;(screen.getByRole('button', { name: '减少' }).element() as HTMLElement).focus()
    await userEvent.keyboard(' ')
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange).toHaveBeenLastCalledWith({ value: 3 })
  })

  it('无法减少态（到达 min）：减号 aria-disabled（不是原生 disabled），点击不触发 onChange', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper value={1} min={1} onChange={onChange} />)
    const minus = screen.getByRole('button', { name: '减少' })
    await expect.element(minus).toHaveAttribute('aria-disabled', 'true')
    // force：Playwright 把 aria-disabled="true" 当不可操作元素，默认拒绝 click；这里就是要验证
    // "就算真的点了也不会有效果"（commit() 内部的钳制逻辑），见 Stepper（导购与购物车统一款） 同名测试的注释。
    await minus.click({ force: true })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('无法增加态（到达 max）：加号 aria-disabled（不是原生 disabled），点击不触发 onChange', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper value={10} max={10} onChange={onChange} />)
    const plus = screen.getByRole('button', { name: '增加' })
    await expect.element(plus).toHaveAttribute('aria-disabled', 'true')
    await plus.click({ force: true })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('CONVENTIONS.md §4：焦点停在加号上时数量到达 max，焦点仍留在加号上', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper defaultValue={9} max={10} onChange={onChange} />)
    const plus = screen.getByRole('button', { name: '增加' }).element() as HTMLElement
    plus.focus()
    await userEvent.keyboard('{Enter}')
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ value: 10 })
    expect(document.activeElement).toBe(plus)
  })

  it('禁用态：加减两个按钮都原生 disabled，强制点击都不触发 onChange', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper value={5} disabled onChange={onChange} />)
    await screen.getByRole('button', { name: '减少' }).click({ force: true })
    await screen.getByRole('button', { name: '增加' }).click({ force: true })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('step 越过边界时钳制到 max 才调用 onChange，不是原始越界值（fix round 1 #3）', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper defaultValue={8} step={5} max={10} onChange={onChange} />)
    await screen.getByRole('button', { name: '增加' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ value: 10 })
  })

  it('itemLabel 传入后无障碍名称带上下文', async () => {
    const screen = await render(<Stepper defaultValue={3} itemLabel="有机鸡蛋" onChange={() => {}} />)
    await expect.element(screen.getByRole('button', { name: '减少有机鸡蛋数量' })).toBeInTheDocument()
    await expect.element(screen.getByRole('button', { name: '增加有机鸡蛋数量' })).toBeInTheDocument()
  })

  it('触控热区（size="large"）：减号/加号有真实 gap-3 间距，hit-area-min 四周对称扩展即可，各自 ≥44×44 且不重叠（final-review.md I5 点名）', async () => {
    const screen = await render(
      <div style={PROBE_WRAPPER_STYLE}>
        <Stepper size="large" defaultValue={3} onChange={() => {}} />
      </div>,
    )
    const min = touchMinPx()
    const minusEl = screen.getByRole('button', { name: '减少' }).element()
    const plusEl = screen.getByRole('button', { name: '增加' }).element()
    const minusBox = symmetricHitBox(minusEl, min)
    const plusBox = symmetricHitBox(plusEl, min)
    expectHitBoxHits(minusEl, minusBox)
    expectHitBoxHits(plusEl, plusBox)
    expect(boxesOverlap(minusBox, plusBox), `减号热区 ${JSON.stringify(minusBox)} 与加号热区 ${JSON.stringify(plusBox)} 不应重叠`).toBe(false)
  })

  it('触控热区（size="small"）：三格分段贴边、零间距，减号 hit-area-min-s 只往左扩、加号 hit-area-min-e 只往右扩，各自 ≥44×44 且不重叠', async () => {
    const screen = await render(
      <div style={PROBE_WRAPPER_STYLE}>
        <Stepper size="small" defaultValue={3} onChange={() => {}} />
      </div>,
    )
    const min = touchMinPx()
    const minusEl = screen.getByRole('button', { name: '减少' }).element()
    const plusEl = screen.getByRole('button', { name: '增加' }).element()
    const minusBox = pinnedHitBox(minusEl, min, 'start')
    const plusBox = pinnedHitBox(plusEl, min, 'end')
    expectHitBoxHits(minusEl, minusBox)
    expectHitBoxHits(plusEl, plusBox)
    expect(boxesOverlap(minusBox, plusBox), `减号热区 ${JSON.stringify(minusBox)} 与加号热区 ${JSON.stringify(plusBox)} 不应重叠`).toBe(false)
  })
})

describe('SelectButton 交互', () => {
  const OPTIONS = [
    { value: 'a', label: '上海' },
    { value: 'b', label: '北京' },
    { value: 'c', label: '广州' },
  ]
  const OPTIONS_WITH_DISABLED = [
    { value: 'a', label: '上海' },
    { value: 'b', label: '北京', disabled: true },
    { value: 'c', label: '广州' },
  ]

  it('点击选项触发 onChange({ value })（对象载荷，不是位置参数）', async () => {
    const onChange = vi.fn()
    const screen = await render(<SelectButton options={OPTIONS} aria-label="选择城市" onChange={onChange} />)
    await screen.getByRole('radio', { name: '北京' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ value: 'b' })
  })

  it('roving tabindex：未选中时第一个启用项 tabindex=0；选中后改为选中项，原来的项变回 -1', async () => {
    const screen = await render(<SelectButton options={OPTIONS} aria-label="选择城市" onChange={() => {}} />)
    expect(screen.getByRole('radio', { name: '上海' }).element().getAttribute('tabindex')).toBe('0')
    expect(screen.getByRole('radio', { name: '北京' }).element().getAttribute('tabindex')).toBe('-1')
    await screen.getByRole('radio', { name: '广州' }).click()
    expect(screen.getByRole('radio', { name: '广州' }).element().getAttribute('tabindex')).toBe('0')
    expect(screen.getByRole('radio', { name: '上海' }).element().getAttribute('tabindex')).toBe('-1')
  })

  it('方向键移动焦点与选中，越界回绕，跳过禁用项', async () => {
    const onChange = vi.fn()
    const screen = await render(<SelectButton options={OPTIONS_WITH_DISABLED} defaultValue="a" aria-label="选择城市" onChange={onChange} />)
    ;(screen.getByRole('radio', { name: '上海' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{ArrowDown}') // 跳过禁用的"北京"，落在"广州"
    expect(onChange).toHaveBeenLastCalledWith({ value: 'c' })
    expect(screen.getByRole('radio', { name: '广州' }).element()).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}') // 越界回绕（再次跳过"北京"）到"上海"
    expect(onChange).toHaveBeenLastCalledWith({ value: 'a' })
    await userEvent.keyboard('{ArrowUp}') // 从"上海"往前回绕（跳过"北京"）到"广州"
    expect(onChange).toHaveBeenLastCalledWith({ value: 'c' })
  })

  it('聚焦后按 Space 选中当前聚焦项（未选中任何项时 Tab 落在第一个启用项上，Space 才真正选中）', async () => {
    const onChange = vi.fn()
    const screen = await render(<SelectButton options={OPTIONS} aria-label="选择城市" onChange={onChange} />)
    ;(screen.getByRole('radio', { name: '上海' }).element() as HTMLElement).focus()
    await userEvent.keyboard(' ')
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ value: 'a' })
  })

  it('重复点击已选中的项不触发 onChange', async () => {
    const onChange = vi.fn()
    const screen = await render(<SelectButton options={OPTIONS} defaultValue="b" aria-label="选择城市" onChange={onChange} />)
    await screen.getByRole('radio', { name: '北京' }).click()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('单个选项 disabled 时强制点击不触发 onChange', async () => {
    const onChange = vi.fn()
    const screen = await render(<SelectButton options={OPTIONS_WITH_DISABLED} aria-label="选择城市" onChange={onChange} />)
    await screen.getByRole('radio', { name: '北京' }).click({ force: true })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('整组 disabled 时强制点击任意选项都不触发 onChange（原生 disabled）', async () => {
    const onChange = vi.fn()
    const screen = await render(<SelectButton options={OPTIONS} disabled aria-label="选择城市" onChange={onChange} />)
    await screen.getByRole('radio', { name: '上海' }).click({ force: true })
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe('SelectButtonOption 交互（独立复用原子；组内每行见上面「SelectButton 交互」）', () => {
  it('点击触发 onPress', async () => {
    const onPress = vi.fn()
    const screen = await render(<SelectButtonOption aria-label="家" onPress={onPress} />)
    await screen.getByRole('radio', { name: '家' }).click()
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('触控热区至少 44×44（hit-area-min：四周对称扩展，final-review.md I5 点名）', async () => {
    const screen = await render(
      <div style={PROBE_WRAPPER_STYLE}>
        <SelectButtonOption aria-label="家" onPress={() => {}} />
      </div>,
    )
    const el = screen.getByRole('radio', { name: '家' }).element()
    expectHitBoxHits(el, symmetricHitBox(el, touchMinPx()))
  })

  // 接手 T7（复验收 §4 次要-6：购物车勾选是多选，不能用单选语义）：selectionMode="multiple" 渲染成 checkbox
  it('selectionMode="multiple" 且有 onPress：可聚焦的 <button role="checkbox" aria-checked>，点击与空格都调用 onPress', async () => {
    const onPress = vi.fn()
    const screen = await render(<SelectButtonOption selectionMode="multiple" state="selected" aria-label="勾选草莓" onPress={onPress} />)
    const box = screen.getByRole('checkbox', { name: '勾选草莓' })
    const el = box.element() as HTMLElement
    expect(el.tagName).toBe('BUTTON')
    expect(el.getAttribute('type')).toBe('button')
    expect(el.getAttribute('aria-checked')).toBe('true')
    await box.click()
    expect(onPress).toHaveBeenCalledTimes(1)
    el.focus()
    expect(document.activeElement).toBe(el)
    await userEvent.keyboard(' ')
    expect(onPress).toHaveBeenCalledTimes(2)
    expect(screen.container.querySelector('[role="radio"]')).toBeNull()
  })

  it('selectionMode="multiple" 没有 onPress：<span role="checkbox" aria-disabled="true">，不进 Tab 顺序', async () => {
    const screen = await render(<SelectButtonOption selectionMode="multiple" aria-label="勾选牛奶" />)
    const el = screen.getByRole('checkbox', { name: '勾选牛奶' }).element() as HTMLElement
    expect(el.tagName).toBe('SPAN')
    expect(el.getAttribute('aria-checked')).toBe('false')
    expect(el.getAttribute('aria-disabled')).toBe('true')
    expect(el.tabIndex).toBe(-1)
    el.focus()
    expect(document.activeElement).not.toBe(el)
  })

  it('不传 selectionMode 默认仍是单选语义（role="radio"，行为不变）', async () => {
    const screen = await render(<SelectButtonOption aria-label="家" onPress={() => {}} />)
    expect(screen.getByRole('radio', { name: '家' }).element().tagName).toBe('BUTTON')
    expect(screen.container.querySelector('[role="checkbox"]')).toBeNull()
  })
})

describe('Switch 交互', () => {
  it('点击切换选中态并调用 onChange({ checked: true })', async () => {
    const onChange = vi.fn()
    const screen = await render(<Switch aria-label="消息通知" onChange={onChange} />)
    await screen.getByRole('switch', { name: '消息通知' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ checked: true })
  })

  it('聚焦后按 Enter 切换（原生 button 天生可聚焦、可键盘激活）', async () => {
    const onChange = vi.fn()
    const screen = await render(<Switch aria-label="消息通知" onChange={onChange} />)
    ;(screen.getByRole('switch', { name: '消息通知' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{Enter}')
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ checked: true })
  })

  it('聚焦后按 Space 切换', async () => {
    const onChange = vi.fn()
    const screen = await render(<Switch aria-label="消息通知" onChange={onChange} />)
    ;(screen.getByRole('switch', { name: '消息通知' }).element() as HTMLElement).focus()
    await userEvent.keyboard(' ')
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ checked: true })
  })

  it('disabled 时强制点击不触发 onChange（原生 disabled 按钮本身不派发 click）', async () => {
    const onChange = vi.fn()
    const screen = await render(<Switch disabled aria-label="消息通知" onChange={onChange} />)
    await screen.getByRole('switch', { name: '消息通知' }).click({ force: true })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('aria-checked 反映点击后的当前状态', async () => {
    const screen = await render(<Switch defaultChecked aria-label="消息通知" />)
    await expect.element(screen.getByRole('switch', { name: '消息通知' })).toHaveAttribute('aria-checked', 'true')
    await screen.getByRole('switch', { name: '消息通知' }).click()
    await expect.element(screen.getByRole('switch', { name: '消息通知' })).toHaveAttribute('aria-checked', 'false')
  })

  it('无障碍名称取自必填的 aria-label', async () => {
    const screen = await render(<Switch aria-label="免打扰模式" />)
    await expect.element(screen.getByRole('switch', { name: '免打扰模式' })).toBeInTheDocument()
  })

  // 回归 fix round 1（P3-R11）：修复前 motion.duration.normal 是不带单位的裸数字，Switch.tsx 拼出
  // "var(--motion-duration-normal)ms" 不是合法的 CSS <time>，浏览器整条 transition 声明作废，
  // 计算出的 transitionDuration 永远是 0s——过渡从未真正生效，只是截图看不出来（截图截的是过渡
  // 结束后的静止态）。这里直接断言计算样式，锁定过渡是真的在跑。
  it('滑块过渡使用真实的设计变量：transitionDuration 非零、transitionProperty 含 transform', async () => {
    const screen = await render(<Switch aria-label="消息通知" />)
    const spans = screen.getByRole('switch', { name: '消息通知' }).element().querySelectorAll('span')
    // 第二个 span 是滑块（第一个是轨道，见 Switch.tsx「轨道」「滑块」注释）；两者其实共享同一份
    // transition 字符串，这里按 brief 的要求专门断言滑块。
    const thumb = spans[1] as HTMLElement
    const style = getComputedStyle(thumb)
    expect(style.transitionDuration).not.toBe('0s')
    expect(style.transitionProperty).toContain('transform')
  })

  it.each(['large', 'medium', 'small'] as const)(
    '触控热区至少 44×44（size=%s，hit-area-min：四周对称扩展；large/medium 宽度本就 ≥44，只有高度需要扩展，max() 自动只在不足的维度生效）',
    async (size) => {
      const screen = await render(
        <div style={PROBE_WRAPPER_STYLE}>
          <Switch size={size} aria-label="消息通知" onChange={() => {}} />
        </div>,
      )
      const el = screen.getByRole('switch', { name: '消息通知' }).element()
      expectHitBoxHits(el, symmetricHitBox(el, touchMinPx()))
    },
  )
})

describe('Cell 交互（task-14-rulings.md 裁决 1：trailing="button" 时整行与尾部按钮不能同时可交互）', () => {
  it('组合一：整行有 onPress 时，整行是唯一可交互元素；尾部按钮降级为不可聚焦视觉标签，onButtonPress 不会被调用', async () => {
    const onPress = vi.fn()
    const onButtonPress = vi.fn()
    const screen = await render(
      <Cell title="联系不上时允许放门口" trailing="button" buttonText="设置" onPress={onPress} onButtonPress={onButtonPress} />,
    )
    const row = screen.container.querySelector('[data-ddmc-component="Cell"]') as HTMLElement
    expect(row.tagName).toBe('BUTTON')
    // 尾部"设置"不是一个嵌套的 <button>（原生 <button> 不能嵌套 <button>，无效 HTML）
    expect(row.querySelectorAll('button').length).toBe(0)
    expect(row.querySelectorAll('[tabindex]').length).toBe(0)

    row.click()
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(onButtonPress).not.toHaveBeenCalled()

    row.focus()
    await userEvent.keyboard('{Enter}')
    expect(onPress).toHaveBeenCalledTimes(2)
    await userEvent.keyboard(' ')
    expect(onPress).toHaveBeenCalledTimes(3)
    expect(onButtonPress).not.toHaveBeenCalled()
  })

  it('组合一：整行触控热区至少 44×44', async () => {
    const screen = await render(
      <Cell title="联系不上时允许放门口" description="开启后骑手可代为放置在门口" trailing="button" buttonText="设置" onPress={() => {}} />,
    )
    const row = screen.container.querySelector('[data-ddmc-component="Cell"]') as HTMLElement
    const rect = row.getBoundingClientRect()
    expect(rect.width).toBeGreaterThanOrEqual(44)
    expect(rect.height).toBeGreaterThanOrEqual(44)
  })

  it('组合二：只有尾部按钮有 onButtonPress 时，只有按钮可交互，整行是普通 div（不可聚焦，没有嵌套 <button>）', async () => {
    const onButtonPress = vi.fn()
    const screen = await render(<Cell title="联系不上时允许放门口" trailing="button" buttonText="设置" onButtonPress={onButtonPress} />)
    const row = screen.container.querySelector('[data-ddmc-component="Cell"]') as HTMLElement
    expect(row.tagName).toBe('DIV')

    const button = screen.getByRole('button', { name: '设置' })
    await button.click()
    expect(onButtonPress).toHaveBeenCalledTimes(1)

    ;(button.element() as HTMLElement).focus()
    await userEvent.keyboard('{Enter}')
    expect(onButtonPress).toHaveBeenCalledTimes(2)
    await userEvent.keyboard(' ')
    expect(onButtonPress).toHaveBeenCalledTimes(3)

    // 整行本身不可聚焦
    row.focus()
    expect(document.activeElement).not.toBe(row)
  })

  it('组合三：整行与尾部按钮都没有回调时，两者都不可交互（渲染里没有任何 <button>，文案仍显示）', async () => {
    const screen = await render(<Cell title="联系不上时允许放门口" trailing="button" buttonText="设置" />)
    const row = screen.container.querySelector('[data-ddmc-component="Cell"]') as HTMLElement
    expect(row.tagName).toBe('DIV')
    expect(row.querySelectorAll('button').length).toBe(0)
    await expect.element(screen.getByText('设置')).toBeInTheDocument()
    row.focus()
    expect(document.activeElement).not.toBe(row)
  })
})

describe('Cell trailing="switch"/"select-button"（task-14-rulings.md 裁决 2：开关/单选按钮是整行唯一的交互元素）', () => {
  it('trailing="switch"：开关是唯一可交互元素，无障碍名称取自 title，点击触发 onSwitchChange', async () => {
    const onSwitchChange = vi.fn()
    const screen = await render(<Cell title="接收订单提醒" trailing="switch" switchChecked={false} onSwitchChange={onSwitchChange} />)
    const row = screen.container.querySelector('[data-ddmc-component="Cell"]') as HTMLElement
    // PARK-4（Track B）：整行改成 <label> 包裹，见下面「整行是 <label>」系列用例
    expect(row.tagName).toBe('LABEL')

    const toggle = screen.getByRole('switch', { name: '接收订单提醒' })
    await toggle.click()
    expect(onSwitchChange).toHaveBeenCalledExactlyOnceWith({ checked: true })

    ;(toggle.element() as HTMLElement).focus()
    await userEvent.keyboard(' ')
    expect(onSwitchChange).toHaveBeenCalledTimes(2)
  })

  it('trailing="switch"：即使整行传了 onPress，整行仍然不是 Pressable（开关始终是唯一交互元素，不出现两个可交互目标）', async () => {
    const onPress = vi.fn()
    const screen = await render(<Cell title="接收订单提醒" trailing="switch" onPress={onPress} />)
    const row = screen.container.querySelector('[data-ddmc-component="Cell"]') as HTMLElement
    expect(row.tagName).toBe('LABEL')
    row.click()
    expect(onPress).not.toHaveBeenCalled()
  })

  it('trailing="select-button"：单选点是唯一可交互元素，无障碍名称取自 title，点击/键盘都触发 onRadioPress', async () => {
    const onRadioPress = vi.fn()
    const screen = await render(
      <Cell title="家" subtitle="上海市浦东新区XX路XX号" trailing="select-button" radioState="unselected" onRadioPress={onRadioPress} />,
    )
    const row = screen.container.querySelector('[data-ddmc-component="Cell"]') as HTMLElement
    expect(row.tagName).toBe('LABEL')

    const radio = screen.getByRole('radio', { name: '家' })
    await radio.click()
    expect(onRadioPress).toHaveBeenCalledTimes(1)

    ;(radio.element() as HTMLElement).focus()
    await userEvent.keyboard(' ')
    expect(onRadioPress).toHaveBeenCalledTimes(2)
  })

  it('PARK-4：整行是 <label>，点击行内标题文字（不是控件本身）也能触发 onSwitchChange——原生 label 转发点击给唯一的可聚焦控件', async () => {
    const onSwitchChange = vi.fn()
    const screen = await render(<Cell title="接收订单提醒" trailing="switch" switchChecked={false} onSwitchChange={onSwitchChange} />)
    await screen.getByText('接收订单提醒').click()
    expect(onSwitchChange).toHaveBeenCalledExactlyOnceWith({ checked: true })
  })

  it('PARK-4：整行是 <label>，点击行内标题文字也能触发 onRadioPress；label 本身不可聚焦（控件仍是唯一可聚焦元素）', async () => {
    const onRadioPress = vi.fn()
    const screen = await render(<Cell title="家" trailing="select-button" radioState="unselected" onRadioPress={onRadioPress} />)
    const row = screen.container.querySelector('[data-ddmc-component="Cell"]') as HTMLElement
    await screen.getByText('家').click()
    expect(onRadioPress).toHaveBeenCalledTimes(1)

    row.focus()
    expect(document.activeElement).not.toBe(row)
  })

  it('trailing="select-button" radioState="disabled" 时原生 disabled，不触发 onRadioPress', async () => {
    const onRadioPress = vi.fn()
    const screen = await render(<Cell title="已下架规格" trailing="select-button" radioState="disabled" onRadioPress={onRadioPress} />)
    const radio = screen.getByRole('radio', { name: '已下架规格' })
    await expect.element(radio).toBeDisabled()
    await radio.click({ force: true })
    expect(onRadioPress).not.toHaveBeenCalled()
  })
})

describe('NoticeBar 交互（关闭/CTA：task-9-rulings.md 裁决 2，OptionalPressable 有/无回调）', () => {
  it('关闭：点击触发 onClose', async () => {
    const onClose = vi.fn()
    const screen = await render(<NoticeBar text="文案" onClose={onClose} />)
    await screen.getByRole('button', { name: '关闭通知' }).click()
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('关闭：聚焦后按 Enter 触发 onClose', async () => {
    const onClose = vi.fn()
    const screen = await render(<NoticeBar text="文案" onClose={onClose} />)
    ;(screen.getByRole('button', { name: '关闭通知' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{Enter}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('关闭：聚焦后按 Space 触发 onClose', async () => {
    const onClose = vi.fn()
    const screen = await render(<NoticeBar text="文案" onClose={onClose} />)
    ;(screen.getByRole('button', { name: '关闭通知' }).element() as HTMLElement).focus()
    await userEvent.keyboard(' ')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('关闭：没有 onClose 时不是按钮，也不能被聚焦（closable 默认 true，图标仍画出，但不可交互）', async () => {
    const screen = await render(<NoticeBar text="文案" />)
    await expect.element(screen.getByRole('button', { name: '关闭通知' })).not.toBeInTheDocument()
    const icon = screen.container.querySelector('[data-ddmc-component="Icon"]') as HTMLElement
    expect(icon).toBeTruthy()
    const holder = icon.parentElement as HTMLElement
    holder.focus()
    expect(document.activeElement).not.toBe(holder)
  })

  it('关闭：触控热区至少 44×44（视觉图标仍是 16px，靠 hit-area-min-e 伪元素扩展热区：纵向对称、横向只往右扩）', async () => {
    const onClose = vi.fn()
    // 上方留白：避免组件紧贴测试视口顶部时，纵向扩展的热区探出视口上边界导致 elementFromPoint 探测
    // 到 null（浏览器对视口外坐标的正常行为，与热区机制本身无关，见 touch-target.ts 的注释）。
    const screen = await render(
      <div style={PROBE_WRAPPER_STYLE}>
        <NoticeBar text="文案" onClose={onClose} />
      </div>,
    )
    const closeEl = screen.getByRole('button', { name: '关闭通知' }).element()
    const box = pinnedHitBox(closeEl, touchMinPx(), 'end')
    expectHitBoxHits(closeEl, box)
  })

  it('CTA：点击触发 onActionPress', async () => {
    const onActionPress = vi.fn()
    const screen = await render(<NoticeBar text="文案" actionText="去续费" onActionPress={onActionPress} />)
    await screen.getByRole('button', { name: '去续费' }).click()
    expect(onActionPress).toHaveBeenCalledTimes(1)
  })

  it('CTA：聚焦后按 Enter/Space 触发 onActionPress', async () => {
    const onActionPress = vi.fn()
    const screen = await render(<NoticeBar text="文案" actionText="去续费" onActionPress={onActionPress} />)
    ;(screen.getByRole('button', { name: '去续费' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{Enter}')
    expect(onActionPress).toHaveBeenCalledTimes(1)
    ;(screen.getByRole('button', { name: '去续费' }).element() as HTMLElement).focus()
    await userEvent.keyboard(' ')
    expect(onActionPress).toHaveBeenCalledTimes(2)
  })

  it('CTA：没有 onActionPress 时不是按钮，也不能被聚焦（mockup 场景，文案仍画出）', async () => {
    const screen = await render(<NoticeBar text="文案" actionText="去续费" />)
    await expect.element(screen.getByRole('button', { name: '去续费' })).not.toBeInTheDocument()
    await expect.element(screen.getByText('去续费')).toBeInTheDocument()
    const holder = screen.getByText('去续费').element().parentElement as HTMLElement
    holder.focus()
    expect(document.activeElement).not.toBe(holder)
  })

  it('CTA：触控热区高度至少 44（视觉胶囊仍是 28px 高，靠 hit-area-min-y 伪元素纵向扩展；宽度已由内边距天然 ≥44，不需要额外扩展）', async () => {
    const onActionPress = vi.fn()
    const screen = await render(
      <div style={PROBE_WRAPPER_STYLE}>
        <NoticeBar text="文案" actionText="去续费" onActionPress={onActionPress} />
      </div>,
    )
    const ctaEl = screen.getByRole('button', { name: '去续费' }).element()
    const box = verticalOnlyHitBox(ctaEl, touchMinPx())
    expectHitBoxHits(ctaEl, box)
  })

  it('CTA 与关闭同时出现：两个触控热区不重叠（hit-area-min-e 让关闭热区只往右扩，左缘钉死在图标自身左缘，不侵入 CTA），各自仍 ≥44×44', async () => {
    const screen = await render(
      <div style={PROBE_WRAPPER_STYLE}>
        <NoticeBar type="green-card" text="文案" actionText="去续费" onActionPress={vi.fn()} onClose={vi.fn()} />
      </div>,
    )
    const ctaEl = screen.getByRole('button', { name: '去续费' }).element()
    const closeEl = screen.getByRole('button', { name: '关闭通知' }).element()
    const min = touchMinPx()
    const ctaBox = verticalOnlyHitBox(ctaEl, min)
    const closeBox = pinnedHitBox(closeEl, min, 'end')
    expect(boxesOverlap(ctaBox, closeBox), `CTA 热区 ${JSON.stringify(ctaBox)} 与关闭热区 ${JSON.stringify(closeBox)} 不应重叠`).toBe(false)
    expectHitBoxHits(ctaEl, ctaBox)
    expectHitBoxHits(closeEl, closeBox)
  })
})

describe('Notification 交互（关闭：task-9-rulings.md 裁决 2，OptionalPressable 有/无回调）', () => {
  it('点击触发 onClose', async () => {
    const onClose = vi.fn()
    const screen = await render(<Notification text="文案" closable onClose={onClose} />)
    await screen.getByRole('button', { name: '关闭通知' }).click()
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('聚焦后按 Enter 触发 onClose', async () => {
    const onClose = vi.fn()
    const screen = await render(<Notification text="文案" closable onClose={onClose} />)
    ;(screen.getByRole('button', { name: '关闭通知' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{Enter}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('聚焦后按 Space 触发 onClose', async () => {
    const onClose = vi.fn()
    const screen = await render(<Notification text="文案" closable onClose={onClose} />)
    ;(screen.getByRole('button', { name: '关闭通知' }).element() as HTMLElement).focus()
    await userEvent.keyboard(' ')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closable=true 但没有 onClose 时不是按钮，也不能被聚焦', async () => {
    const screen = await render(<Notification text="文案" closable />)
    await expect.element(screen.getByRole('button', { name: '关闭通知' })).not.toBeInTheDocument()
    const icon = screen.container.querySelector('[data-ddmc-component="Icon"]') as HTMLElement
    expect(icon).toBeTruthy()
    const holder = icon.parentElement as HTMLElement
    holder.focus()
    expect(document.activeElement).not.toBe(holder)
  })

  it('默认 closable=false 时完全不渲染关闭图标', async () => {
    const screen = await render(<Notification text="文案" onClose={() => {}} />)
    await expect.element(screen.getByRole('button', { name: '关闭通知' })).not.toBeInTheDocument()
    expect(screen.container.querySelector('[data-ddmc-component="Icon"]')).toBeNull()
  })

  it('触控热区至少 44×44（hit-area-min：四周对称扩展）', async () => {
    const onClose = vi.fn()
    const screen = await render(
      <div style={PROBE_WRAPPER_STYLE}>
        <Notification text="文案" closable onClose={onClose} />
      </div>,
    )
    const closeEl = screen.getByRole('button', { name: '关闭通知' }).element()
    const box = symmetricHitBox(closeEl, touchMinPx())
    expectHitBoxHits(closeEl, box)
  })
})

describe('TabBar 交互', () => {
  // 底部导航只有精确复刻一条图标路径（2026-10-28 移除通用配色路径）
  const ITEMS = [
    { key: 'home', label: '首页', iconAsset: 'home' as const },
    { key: 'category', label: '分类', iconAsset: 'category' as const },
    { key: 'cart', label: '购物车', iconAsset: 'cart' as const },
    { key: 'mine', label: '我的', iconAsset: 'mine' as const },
  ]

  it('点击 tab 触发 onChange({ key })（对象载荷，不是位置参数）', async () => {
    const onChange = vi.fn()
    const screen = await render(<TabBar items={ITEMS} defaultValue="home" onChange={onChange} />)
    await screen.getByRole('tab', { name: '购物车' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ key: 'cart' })
  })

  it('roving tabindex：只有选中的 tab 可以 Tab 到，其余是 -1', async () => {
    const screen = await render(<TabBar items={ITEMS} defaultValue="category" onChange={() => {}} />)
    expect(screen.getByRole('tab', { name: '分类' }).element().getAttribute('tabindex')).toBe('0')
    expect(screen.getByRole('tab', { name: '首页' }).element().getAttribute('tabindex')).toBe('-1')
    expect(screen.getByRole('tab', { name: '购物车' }).element().getAttribute('tabindex')).toBe('-1')
  })

  it('方向键移动焦点、越界回绕，但不触发 onChange（手动激活：焦点移动与选中是两件事）', async () => {
    const onChange = vi.fn()
    const screen = await render(<TabBar items={ITEMS} defaultValue="home" onChange={onChange} />)
    ;(screen.getByRole('tab', { name: '首页' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: '分类' }).element()).toHaveFocus()
    expect(onChange).not.toHaveBeenCalled()
    await userEvent.keyboard('{ArrowLeft}')
    expect(screen.getByRole('tab', { name: '首页' }).element()).toHaveFocus()
    // 从第一项继续向前，越界回绕到最后一项
    await userEvent.keyboard('{ArrowLeft}')
    expect(screen.getByRole('tab', { name: '我的' }).element()).toHaveFocus()
    expect(onChange).not.toHaveBeenCalled()
  })

  // fix round 1（P3-R19 裁决 4）：wrapIndex 的纯函数单测（tab-bar.test.tsx）只验证边界数学，
  // 这里补一个真实 DOM 层面的右边界回绕——从最后一项按 ArrowRight，焦点应该回绕到第一项，
  // 与上面已有的左边界回绕（从第一项按 ArrowLeft 回绕到最后一项）对称、缺一不可。
  it('DOM 层右边界回绕：焦点在最后一项时按 ArrowRight，回绕到第一项，不触发 onChange', async () => {
    const onChange = vi.fn()
    const screen = await render(<TabBar items={ITEMS} defaultValue="home" onChange={onChange} />)
    ;(screen.getByRole('tab', { name: '我的' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: '首页' }).element()).toHaveFocus()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('Home/End 跳到首/尾项，不触发 onChange', async () => {
    const onChange = vi.fn()
    const screen = await render(<TabBar items={ITEMS} defaultValue="category" onChange={onChange} />)
    ;(screen.getByRole('tab', { name: '分类' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{End}')
    expect(screen.getByRole('tab', { name: '我的' }).element()).toHaveFocus()
    await userEvent.keyboard('{Home}')
    expect(screen.getByRole('tab', { name: '首页' }).element()).toHaveFocus()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('方向键移动焦点后，聚焦项按 Enter 才真正激活（触发 onChange）', async () => {
    const onChange = vi.fn()
    const screen = await render(<TabBar items={ITEMS} defaultValue="home" onChange={onChange} />)
    ;(screen.getByRole('tab', { name: '首页' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}') // 焦点移到"购物车"，尚未激活
    expect(onChange).not.toHaveBeenCalled()
    await userEvent.keyboard('{Enter}')
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ key: 'cart' })
  })

  it('方向键移动焦点后按 Space 也能激活', async () => {
    const onChange = vi.fn()
    const screen = await render(<TabBar items={ITEMS} defaultValue="home" onChange={onChange} />)
    ;(screen.getByRole('tab', { name: '首页' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{ArrowRight}')
    await userEvent.keyboard(' ')
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ key: 'category' })
  })

  it('激活后 roving tabindex 跟随新选中项（非受控：defaultValue 之后由组件自己维护选中状态）', async () => {
    const screen = await render(<TabBar items={ITEMS} defaultValue="home" onChange={() => {}} />)
    ;(screen.getByRole('tab', { name: '首页' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{ArrowRight}{Enter}')
    expect(screen.getByRole('tab', { name: '分类' }).element().getAttribute('tabindex')).toBe('0')
    expect(screen.getByRole('tab', { name: '首页' }).element().getAttribute('tabindex')).toBe('-1')
  })

  it('badge：通过 Badge 组件渲染（携带 Badge 契约观测标记），数字可见', async () => {
    const items = ITEMS.map((item) => (item.key === 'cart' ? { ...item, badge: { count: 5 } } : item))
    const screen = await render(<TabBar items={items} defaultValue="home" onChange={() => {}} />)
    const badge = screen.container.querySelector('[data-ddmc-component="Badge"]') as HTMLElement
    expect(badge).toBeTruthy()
    expect(badge.textContent).toBe('5')
  })

  // fix round 1（P3-R19）：variant:'ai' 的广告位 tab 没有可见文案，用 aria-label 定位；它像其它
  // 普通 tab 一样参与 onChange/roving tabindex，不需要单独的回调（与其它 tab
  // 共用同一个切换回调）。
  it('variant "ai"：点击触发 onChange({ key })，与其它 tab 走同一套回调', async () => {
    const onChange = vi.fn()
    const items = [...ITEMS.slice(0, 2), { key: 'ai', label: 'AI', variant: 'ai' as const }, ...ITEMS.slice(2)]
    const screen = await render(<TabBar items={items} defaultValue="home" onChange={onChange} />)
    await screen.getByRole('tab', { name: 'AI' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ key: 'ai' })
  })

  // 设计负责人 2026-10-27 决定加切换动画，2026-10-28 调整为「缩放到 70% + 果冻弹跳」，
  // 同日修复：只有「刚被点中的那一颗图标」有果冻回弹；上一个 tab 的未选中图标只淡入、不做缩放
  // 动画（之前会把前一个 icon 也弹一次，看起来像下一次点击触发了上一个 icon 的动画）。
  it('只有被点中的图标有「70% + 果冻弹跳」；上一个 tab 的图标只淡入、无缩放过渡', async () => {
    const items = [
      { key: 'home', label: '首页', iconAsset: 'home' as const },
      { key: 'cart', label: '购物车', iconAsset: 'cart' as const },
    ]
    const screen = await render(<TabBar items={items} defaultValue="home" onChange={() => {}} />)
    const tabOf = (name: string) => screen.getByRole('tab', { name }).element() as HTMLElement
    const layersOf = (tab: HTMLElement) => [...tab.querySelectorAll<HTMLElement>('.tab-bar-icon-swap__layer')]
    const swapOf = (tab: HTMLElement) => tab.querySelector<HTMLElement>('.tab-bar-icon-swap')!

    const homeLayers = layersOf(tabOf('首页'))
    const [homeDefault, homeSelected] = [homeLayers[0]!, homeLayers[1]!]
    const label = tabOf('首页').querySelector<HTMLElement>('.tab-bar-label')!

    // 初始：首页选中。选中的那一颗用回弹曲线；未选中态那一套在下面藏着（70% + 透明度 0）
    expect(swapOf(tabOf('首页')).dataset.state).toBe('selected')
    expect(homeLayers.map((layer) => layer.dataset.layer)).toEqual(['default', 'selected'])
    expect(Number(getComputedStyle(homeSelected).opacity)).toBe(1)
    expect(Number(getComputedStyle(homeDefault).opacity)).toBe(0)
    expect(getComputedStyle(homeDefault).transform).toContain('matrix(0.7, 0, 0, 0.7')
    const selectedStyle = getComputedStyle(homeSelected)
    expect([...selectedStyle.transitionDuration.split(',')].map((v) => v.trim())).toEqual(['0.2s', '0.25s'])
    expect(selectedStyle.transitionTimingFunction).toContain('cubic-bezier(0.4, 0, 0.2, 1)')
    expect(selectedStyle.transitionTimingFunction).toContain('cubic-bezier(0.68, -0.55, 0.265, 1.55)')
    // 收起的图层用快一档的缩放过渡（避免尺寸瞬跳），它那个状态组合不回弹
    expect([...getComputedStyle(homeDefault).transitionDuration.split(',')].map((v) => v.trim())).toEqual(['0.2s', '0.1s'])
    expect(getComputedStyle(label).transitionProperty).toContain('color')

    // 点到「购物车」：首页变成上一个 tab。它的未选中图标只淡入，不再有缩放过渡（修复点）
    await screen.getByRole('tab', { name: '购物车' }).click()
    expect(swapOf(tabOf('首页')).dataset.state).toBe('default')
    expect(getComputedStyle(homeDefault).transitionProperty).toBe('opacity')
    expect(getComputedStyle(homeDefault).transitionDuration).toBe('0.2s')
    expect(getComputedStyle(homeDefault).transform).toBe('matrix(1, 0, 0, 1, 0, 0)')
    await expect.poll(() => Number(getComputedStyle(homeDefault).opacity)).toBe(1)
    // 首页的选中态图层收起（快一档缩小淡出）
    expect([...getComputedStyle(homeSelected).transitionDuration.split(',')].map((v) => v.trim())).toEqual(['0.2s', '0.1s'])
    expect(getComputedStyle(homeSelected).transitionTimingFunction).not.toContain('cubic-bezier(0.68, -0.55, 0.265, 1.55)')
    await expect.poll(() => Number(getComputedStyle(homeSelected).opacity)).toBe(0)
    expect(getComputedStyle(homeSelected).transform).toContain('matrix(0.7, 0, 0, 0.7')

    // 被点中的「购物车」才是唯一带果冻回弹的那一颗
    const cartLayers = layersOf(tabOf('购物车'))
    const cartSelected = cartLayers[1]!
    expect(swapOf(tabOf('购物车')).dataset.state).toBe('selected')
    expect([...getComputedStyle(cartSelected).transitionDuration.split(',')].map((v) => v.trim())).toEqual(['0.2s', '0.25s'])
    expect(getComputedStyle(cartSelected).transitionTimingFunction).toContain('cubic-bezier(0.68, -0.55, 0.265, 1.55)')
    await expect.poll(() => Number(getComputedStyle(cartSelected).opacity)).toBe(1)
  })
})

describe('Tabs 交互（自动激活：task-12-rulings.md 裁决 2，与 TabBar 的手动激活相反）', () => {
  const ITEMS = [
    { key: 'detail', label: '详情' },
    { key: 'params', label: '参数' },
    { key: 'reviews', label: '评价' },
  ]

  it('点击 tab 触发 onChange({ key })（对象载荷，不是位置参数）', async () => {
    const onChange = vi.fn()
    const screen = await render(<Tabs items={ITEMS} defaultValue="detail" aria-label="商品详情标签" onChange={onChange} />)
    await screen.getByRole('tab', { name: '参数' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ key: 'params' })
  })

  it('roving tabindex：只有选中的 tab 可以 Tab 到，其余是 -1', async () => {
    const screen = await render(<Tabs items={ITEMS} defaultValue="params" aria-label="商品详情标签" onChange={() => {}} />)
    expect(screen.getByRole('tab', { name: '参数' }).element().getAttribute('tabindex')).toBe('0')
    expect(screen.getByRole('tab', { name: '详情' }).element().getAttribute('tabindex')).toBe('-1')
    expect(screen.getByRole('tab', { name: '评价' }).element().getAttribute('tabindex')).toBe('-1')
  })

  it('自动激活：方向键移动焦点的同时切换选中并触发 onChange（与 TabBar 的手动激活相反）', async () => {
    const onChange = vi.fn()
    const screen = await render(<Tabs items={ITEMS} defaultValue="detail" aria-label="商品详情标签" onChange={onChange} />)
    ;(screen.getByRole('tab', { name: '详情' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: '参数' }).element()).toHaveFocus()
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ key: 'params' })
    await userEvent.keyboard('{ArrowLeft}')
    expect(screen.getByRole('tab', { name: '详情' }).element()).toHaveFocus()
    expect(onChange).toHaveBeenLastCalledWith({ key: 'detail' })
  })

  it('越界回绕：焦点在最后一项按 ArrowRight 回绕到第一项，在第一项按 ArrowLeft 回绕到最后一项，都触发 onChange', async () => {
    const onChange = vi.fn()
    const screen = await render(<Tabs items={ITEMS} defaultValue="reviews" aria-label="商品详情标签" onChange={onChange} />)
    ;(screen.getByRole('tab', { name: '评价' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: '详情' }).element()).toHaveFocus()
    expect(onChange).toHaveBeenLastCalledWith({ key: 'detail' })
    await userEvent.keyboard('{ArrowLeft}')
    expect(screen.getByRole('tab', { name: '评价' }).element()).toHaveFocus()
    expect(onChange).toHaveBeenLastCalledWith({ key: 'reviews' })
  })

  it('Home/End 跳到首/尾项，同样是自动激活的一部分：触发 onChange（与 TabBar 的 Home/End 不触发不同）', async () => {
    const onChange = vi.fn()
    const screen = await render(<Tabs items={ITEMS} defaultValue="params" aria-label="商品详情标签" onChange={onChange} />)
    ;(screen.getByRole('tab', { name: '参数' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{End}')
    expect(screen.getByRole('tab', { name: '评价' }).element()).toHaveFocus()
    expect(onChange).toHaveBeenLastCalledWith({ key: 'reviews' })
    await userEvent.keyboard('{Home}')
    expect(screen.getByRole('tab', { name: '详情' }).element()).toHaveFocus()
    expect(onChange).toHaveBeenLastCalledWith({ key: 'detail' })
  })

  it('激活后 roving tabindex 跟随新选中项', async () => {
    const screen = await render(<Tabs items={ITEMS} defaultValue="detail" aria-label="商品详情标签" onChange={() => {}} />)
    ;(screen.getByRole('tab', { name: '详情' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: '参数' }).element().getAttribute('tabindex')).toBe('0')
    expect(screen.getByRole('tab', { name: '详情' }).element().getAttribute('tabindex')).toBe('-1')
  })

  it('竖向：aria-orientation="vertical"，ArrowDown/ArrowUp 移动焦点并选中', async () => {
    const onChange = vi.fn()
    const VERTICAL_ITEMS = [
      { key: 'fruit', label: '新鲜水果' },
      { key: 'veg', label: '时令蔬菜' },
      { key: 'meat', label: '肉禽蛋品' },
    ]
    const screen = await render(<Tabs orientation="vertical" items={VERTICAL_ITEMS} defaultValue="fruit" aria-label="商品分类" onChange={onChange} />)
    expect(screen.getByRole('tablist').element().getAttribute('aria-orientation')).toBe('vertical')
    ;(screen.getByRole('tab', { name: '新鲜水果' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('tab', { name: '时令蔬菜' }).element()).toHaveFocus()
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ key: 'veg' })
    await userEvent.keyboard('{ArrowUp}')
    expect(screen.getByRole('tab', { name: '新鲜水果' }).element()).toHaveFocus()
    expect(onChange).toHaveBeenLastCalledWith({ key: 'fruit' })
  })

  it('横向 tab 的真实可交互元素纵向触控热区至少 44px（内容 42px，hit-area-min-y 扩展后达标）', async () => {
    const screen = await render(<Tabs items={ITEMS} defaultValue="detail" aria-label="商品详情标签" onChange={() => {}} />)
    const tabEl = screen.getByRole('tab', { name: '详情' }).element()
    expectHitBoxHits(tabEl, verticalOnlyHitBox(tabEl, touchMinPx()))
  })

  it('相邻横向 tab 的触控热区没有重叠（贴边等分列，hit-area-min-y 只在纵向扩展）', async () => {
    const screen = await render(<Tabs items={ITEMS} defaultValue="detail" aria-label="商品详情标签" onChange={() => {}} />)
    const min = touchMinPx()
    const first = verticalOnlyHitBox(screen.getByRole('tab', { name: '详情' }).element(), min)
    const second = verticalOnlyHitBox(screen.getByRole('tab', { name: '参数' }).element(), min)
    const overlap = boxesOverlap(first, second)
    expect(overlap).toBe(false)
  })
})

describe('SegmentedFilter 交互（不是 tablist：task-12-rulings.md 裁决 3，每项是真正的 button）', () => {
  const ITEMS = [
    { key: 'default', label: '综合' },
    { key: 'price', label: '价格', sortable: true },
    { key: 'sales', label: '销量', sortable: true },
  ]

  it('点击不同项：切到它并把排序状态复位为 default', async () => {
    const onChange = vi.fn()
    const screen = await render(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'default', order: 'default' }} onChange={onChange} />)
    await screen.getByRole('button', { name: '价格' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ key: 'price', order: 'ascending' })
  })

  it('aria-pressed 反映选中状态', async () => {
    const screen = await render(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'default', order: 'default' }} onChange={() => {}} />)
    await expect.element(screen.getByRole('button', { name: '综合' })).toHaveAttribute('aria-pressed', 'true')
    await expect.element(screen.getByRole('button', { name: '价格' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('聚焦后按 Enter 触发（原生 button 天生可键盘激活）', async () => {
    const onChange = vi.fn()
    const screen = await render(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'default', order: 'default' }} onChange={onChange} />)
    ;(screen.getByRole('button', { name: '价格' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{Enter}')
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ key: 'price', order: 'ascending' })
  })

  it('聚焦后按 Space 也能触发', async () => {
    const onChange = vi.fn()
    const screen = await render(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'default', order: 'default' }} onChange={onChange} />)
    ;(screen.getByRole('button', { name: '价格' }).element() as HTMLElement).focus()
    await userEvent.keyboard(' ')
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ key: 'price', order: 'ascending' })
  })

  it('排序循环：default→ascending→descending→ascending，可访问名称精确随之变化（无障碍名称是单一 sr-only 文本节点，不含浏览器在元素边界插入的多余空格）', async () => {
    const onChange = vi.fn()
    const screen = await render(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'price', order: 'default' }} onChange={onChange} />)

    await screen.getByRole('button', { name: '价格' }).click()
    expect(onChange).toHaveBeenLastCalledWith({ key: 'price', order: 'ascending' })
    await expect.element(screen.getByRole('button', { name: '价格，升序' })).toBeInTheDocument()

    await screen.getByRole('button', { name: '价格，升序' }).click()
    expect(onChange).toHaveBeenLastCalledWith({ key: 'price', order: 'descending' })
    await expect.element(screen.getByRole('button', { name: '价格，降序' })).toBeInTheDocument()

    await screen.getByRole('button', { name: '价格，降序' }).click()
    expect(onChange).toHaveBeenLastCalledWith({ key: 'price', order: 'ascending' })
    await expect.element(screen.getByRole('button', { name: '价格，升序' })).toBeInTheDocument()
    expect(onChange).toHaveBeenCalledTimes(3)
    const selected = screen.getByRole('button', { name: '价格，升序' }).element()
    expect(selected.querySelectorAll('.icon-brand')).toHaveLength(1)
    const arrows = selected.querySelector('.ddmc-sort-arrows')!
    expect(arrows.getBoundingClientRect().width).toBe(12)
    expect(arrows.getBoundingClientRect().height).toBe(12)
    expect(getComputedStyle(arrows).gap).toBe('0.75px')
  })

  it('点击当前选中且不可排序的项：不触发 onChange（原地不动）', async () => {
    const onChange = vi.fn()
    const screen = await render(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'default', order: 'default' }} onChange={onChange} />)
    await screen.getByRole('button', { name: '综合' }).click()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('切到另一项会打断可排序项的循环：升序状态下点击别的项，排序状态复位为 default', async () => {
    const onChange = vi.fn()
    const screen = await render(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'price', order: 'ascending' }} onChange={onChange} />)
    await screen.getByRole('button', { name: '销量' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ key: 'sales', order: 'ascending' })
  })

  it('真实可交互元素纵向触控热区至少 44px（内容 42px，hit-area-min-y 扩展后达标）', async () => {
    const screen = await render(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'default', order: 'default' }} onChange={() => {}} />)
    const el = screen.getByRole('button', { name: '综合' }).element()
    expectHitBoxHits(el, verticalOnlyHitBox(el, touchMinPx()))
  })

  it('相邻分段的触控热区没有重叠（等宽分段贴边排列，hit-area-min-y 只在纵向扩展）', async () => {
    const screen = await render(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'default', order: 'default' }} onChange={() => {}} />)
    const min = touchMinPx()
    const first = verticalOnlyHitBox(screen.getByRole('button', { name: '综合' }).element(), min)
    const second = verticalOnlyHitBox(screen.getByRole('button', { name: '价格' }).element(), min)
    const overlap = boxesOverlap(first, second)
    expect(overlap).toBe(false)
  })
})

describe('Input 交互（task-13-rulings.md 13a 裁决 1/3）', () => {
  it('输入触发 onChange，携带新值（非受控）', async () => {
    const onChange = vi.fn()
    const screen = await render(<Input aria-label="搜索" onChange={onChange} />)
    await screen.getByRole('textbox', { name: '搜索' }).fill('有机')
    expect(onChange).toHaveBeenLastCalledWith({ value: '有机' })
    await expect.element(screen.getByRole('textbox', { name: '搜索' })).toHaveValue('有机')
  })

  it('受控模式：输入触发 onChange，但调用方不更新 value 时展示值保持不变', async () => {
    const onChange = vi.fn()
    const screen = await render(<Input value="苹果" aria-label="搜索" onChange={onChange} />)
    await screen.getByRole('textbox', { name: '搜索' }).fill('香蕉')
    expect(onChange).toHaveBeenLastCalledWith({ value: '香蕉' })
    await expect.element(screen.getByRole('textbox', { name: '搜索' })).toHaveValue('苹果')
  })

  it('清除按钮：点击清空值、调用 onChange({ value: \'\' })、焦点回到输入框', async () => {
    const onChange = vi.fn()
    const screen = await render(<Input defaultValue="有机鸡蛋" aria-label="搜索" onChange={onChange} />)
    const clearButton = screen.getByRole('button', { name: '清除' })
    await clearButton.click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ value: '' })
    await expect.element(screen.getByRole('textbox', { name: '搜索' })).toHaveValue('')
    await expect.element(screen.getByRole('textbox', { name: '搜索' })).toHaveFocus()
  })

  it('空值时不渲染清除按钮', async () => {
    const screen = await render(<Input aria-label="搜索" onChange={() => {}} />)
    await expect.element(screen.getByRole('button', { name: '清除' })).not.toBeInTheDocument()
  })

  it('disabled 时不渲染清除按钮，输入框原生 disabled', async () => {
    const screen = await render(<Input disabled defaultValue="有机鸡蛋" aria-label="搜索" onChange={() => {}} />)
    await expect.element(screen.getByRole('button', { name: '清除' })).not.toBeInTheDocument()
    await expect.element(screen.getByRole('textbox', { name: '搜索' })).toBeDisabled()
  })

  it('无障碍名称取自 aria-label', async () => {
    const screen = await render(<Input aria-label="门牌号" onChange={() => {}} />)
    await expect.element(screen.getByRole('textbox', { name: '门牌号' })).toBeInTheDocument()
  })

  it('清除按钮触控热区至少 44×44（视觉图标仍是 16px，靠 hit-area-min 伪元素四周对称扩展）', async () => {
    const screen = await render(
      <div style={PROBE_WRAPPER_STYLE}>
        <Input defaultValue="有机鸡蛋" aria-label="搜索" onChange={() => {}} />
      </div>,
    )
    const el = screen.getByRole('button', { name: '清除' }).element()
    expectHitBoxHits(el, symmetricHitBox(el, touchMinPx()))
  })
})

describe('TextArea 交互（task-13-rulings.md 13a 裁决 1/3/4）', () => {
  it('输入触发 onChange，携带新值（非受控）', async () => {
    const onChange = vi.fn()
    const screen = await render(<TextArea aria-label="备注" onChange={onChange} />)
    await screen.getByRole('textbox', { name: '备注' }).fill('联系不上我时放家门口')
    expect(onChange).toHaveBeenLastCalledWith({ value: '联系不上我时放家门口' })
    await expect.element(screen.getByRole('textbox', { name: '备注' })).toHaveValue('联系不上我时放家门口')
  })

  it('清除按钮：点击清空值、调用 onChange({ value: \'\' })、焦点回到输入框', async () => {
    const onChange = vi.fn()
    const screen = await render(<TextArea defaultValue="联系不上我时放家门口" aria-label="备注" onChange={onChange} />)
    const clearButton = screen.getByRole('button', { name: '清除' })
    await clearButton.click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ value: '' })
    await expect.element(screen.getByRole('textbox', { name: '备注' })).toHaveValue('')
    await expect.element(screen.getByRole('textbox', { name: '备注' })).toHaveFocus()
  })

  it('空值时不渲染清除按钮', async () => {
    const screen = await render(<TextArea aria-label="备注" onChange={() => {}} />)
    await expect.element(screen.getByRole('button', { name: '清除' })).not.toBeInTheDocument()
  })

  it('disabled 时不渲染清除按钮，输入框原生 disabled', async () => {
    const screen = await render(<TextArea disabled defaultValue="联系不上我时放家门口" aria-label="备注" onChange={() => {}} />)
    await expect.element(screen.getByRole('button', { name: '清除' })).not.toBeInTheDocument()
    await expect.element(screen.getByRole('textbox', { name: '备注' })).toBeDisabled()
  })

  it('无障碍名称取自 aria-label', async () => {
    const screen = await render(<TextArea aria-label="配送备注" onChange={() => {}} />)
    await expect.element(screen.getByRole('textbox', { name: '配送备注' })).toBeInTheDocument()
  })

  it('字数统计随输入变化，且通过 aria-describedby 关联到 textarea', async () => {
    const screen = await render(<TextArea showCount maxLength={50} aria-label="备注" onChange={() => {}} />)
    const textarea = screen.getByRole('textbox', { name: '备注' })
    await expect.element(screen.getByText('0/50')).toBeInTheDocument()
    const describedBy = textarea.element().getAttribute('aria-describedby')
    expect(describedBy).toBeTruthy()
    expect(document.getElementById(describedBy!)?.textContent).toBe('0/50')

    await textarea.fill('你好')
    await expect.element(screen.getByText('2/50')).toBeInTheDocument()
  })

  it('清除按钮触控热区至少 44×44（视觉图标仍是 16px，靠 hit-area-min 伪元素四周对称扩展；按钮自身已是 absolute 定位，不额外叠加 relative）', async () => {
    const screen = await render(
      <div style={PROBE_WRAPPER_STYLE}>
        <TextArea defaultValue="联系不上我时放家门口" aria-label="备注" onChange={() => {}} />
      </div>,
    )
    const el = screen.getByRole('button', { name: '清除' }).element()
    expectHitBoxHits(el, symmetricHitBox(el, touchMinPx()))
  })
})

describe('Keyboard（仅用于原型示意：task-13-rulings.md 13a 裁决 6）', () => {
  it('暴露成单个 role="img" 元素，无障碍名称"键盘（示意）"', async () => {
    const screen = await render(<Keyboard />)
    await expect.element(screen.getByRole('img', { name: '键盘（示意）' })).toBeInTheDocument()
  })

  it('不可聚焦：容器本身与内部都没有可以被 Tab 到的元素', async () => {
    const screen = await render(
      <>
        <button>前一个可聚焦元素</button>
        <Keyboard />
        <button>后一个可聚焦元素</button>
      </>,
    )
    ;(screen.getByRole('button', { name: '前一个可聚焦元素' }).element() as HTMLElement).focus()
    await userEvent.tab()
    // Tab 应该直接跳到"后一个"，中间没有任何键盘内部元素能被聚焦到
    await expect.element(screen.getByRole('button', { name: '后一个可聚焦元素' })).toHaveFocus()
  })

  it('内部不包含任何 <button>', async () => {
    const screen = await render(<Keyboard />)
    expect(screen.container.querySelectorAll('button').length).toBe(0)
  })

  it('role="img" 的容器内部标了 aria-hidden（图片语义之外，内部对无障碍树不可见）', async () => {
    const screen = await render(<Keyboard />)
    const img = screen.getByRole('img', { name: '键盘（示意）' }).element()
    expect(img.querySelector('[aria-hidden="true"]')).not.toBeNull()
  })

  it('mode="upper"（默认）渲染大写字母键', async () => {
    const screen = await render(<Keyboard mode="upper" />)
    await expect.element(screen.getByText('Q', { exact: true })).toBeInTheDocument()
  })

  it('mode="lower" 渲染小写字母键', async () => {
    const screen = await render(<Keyboard mode="lower" />)
    await expect.element(screen.getByText('q', { exact: true })).toBeInTheDocument()
  })

  it('mode="symbol" 渲染数字/符号键', async () => {
    const screen = await render(<Keyboard mode="symbol" />)
    await expect.element(screen.getByText('1', { exact: true })).toBeInTheDocument()
  })
})

// Track E（final-review.md I8：「截图列表手工维护」「1209 行注释声称新契约自动被纳入，实际不是」）：
// 以前这里是一份手写的 [kebabName, demos] 数组——28 个条目、28 行 `import { xDemos } from
// '../../src/x/index.js'`，新增一个契约必须记得同时改两处，忘了改不会有任何测试变红（旧注释「以后
// 新增契约都会自动被纳入截图基准」是假的，components.test.tsx 原 1209 行）。改成直接从 `contracts`
// 派生：`contracts`（`../../src/index.js`，与 `packages/ui/src/contracts.ts` 是同一份数组）是
// node-safe 清单生成脚本、`pnpm manifest`、页面校验器都依赖其完整性的注册表，新组件不登记进去，
// `pnpm manifest`/`check:pages` 等一大票既有测试早就会先坏掉——这里复用同一个事实来源，因此这次
// 「新增契约自动被纳入截图基准」的说法是真的。
//
// `ANTD_WRAPPER_SCREENSHOT_FILES`（`../screenshot-registry.js`）是唯一还需要手工列出的例外：这
// 7 个契约的组件用到 antd-mobile（通过 `DeviceProvider`/`Sheet`/`Toast` 等），各自在
// `overlays.test.tsx`/`swiper.test.tsx`/`infinite-scroll.test.tsx` 起了自己的截图循环——单一来源，
// `screenshot-completeness.test.ts` 从同一个文件 import，不再各自维护一份列表，见该文件顶部注释。
const demoSets: Array<[string, Demo[]]> = contracts
  .filter((contract) => !(contract.name in ANTD_WRAPPER_SCREENSHOT_FILES))
  .map((contract) => [contract.source.split('/').at(-1)!, demos[contract.name] ?? []])

describe('组件示例截图基准（参考机型视口（layout.screen），每个契约的每个示例）', () => {
  for (const [kebabName, demoList] of demoSets) {
    for (const demo of demoList.filter((d) => !(kebabName === 'notice-bar' && d.name === 'marquee'))) { // marquee 示例会动，专用截图用例在文件末尾（先停在第 0 帧）
      it(`${kebabName}：${demo.name}`, async () => {
        await page.viewport(DEVICE.width, DEVICE.height)
        // Track E（final-review.md I7，「Button flake」）：screenshot 的目标（`screen.locator`指向
        // vitest-browser-react 自动创建的外层 container，一个普通 block `<div>`）如果直接包一个
        // 内联级的 demo 根节点（比如 `Button`/`Tag`/`Badge` 这类根元素是裸 `<button>`/`<span>`、
        // 没有自己的 `display:block` 的组件），container 给这个内联级子节点排版时会按 CSS2.1 §10.8
        // 起一个"支柱"（strut：一个用容器自己继承来的 font/line-height 撑出来的、内容为空的占位
        // 行内盒）——支柱的高度只取决于 container 继承到的 line-height，跟 demo 根节点自己的盒子
        // 无关；container 是否曾经 import 过 antd-mobile（body 的 font-size 13px vs 浏览器默认
        // 16px）会改变这个继承值，进而让 container 的 auto 高度跟着抖几像素，即使 demo 根节点自己
        // 的渲染结果一像素不差（fix-wave.md 点名的"Button flake"正是这个支柱的高度在变，不是
        // Button 组件本身在变）。
        //
        // 修复：包一层显式 `lineHeight: 0` 的 `<div>`——支柱的高度定义直接取自这个新容器"自己"的
        // line-height（不是从 body 继承来的那个可变值），钉死成 0 后，支柱对行盒高度的贡献恒为
        // 0（半行距公式 `(line-height − 字体自然行高) / 2` 在 `line-height:0` 时变成一个很大的
        // 负值，行盒最终高度由 demo 根节点自己的盒子决定，支柱不再贡献任何高度），因此不管 body 的
        // line-height/font-size 环境如何，这层支柱都不再是一个变量——与上面 `styles.css` 的
        // `:root body` 规则互为补充：body 规则负责"两边环境最终收敛成同一份排版值"，这层
        // `lineHeight: 0` 负责"即使还没收敛，body 的 line-height 也不会经由支柱泄漏进截图尺寸"。
        //
        // 特意不用 `display:flex`（flex 容器同样能消灭支柱，因为 flex 会把全部子节点"块级化"、
        // 不再产生行内格式化上下文）：flex 容器同时会把 `align-items` 的默认值 `stretch` 套用到
        // 每个子节点——`Button`/`Tag`/`Badge` 这类根节点没有自己的 `width`（原本作为 inline-block
        // 靠"收缩到内容"取宽度）会被拉伸到跟容器一样宽（设备宽度 layout.screen.width 的整条通栏），实测
        // `button-primary-medium` 会从一个左对齐的窄"购买"胶囊变成撑满整行的绿色横条——这不是
        // strut 的问题，是 flex 布局本身对"没有显式宽度的子节点"的处理方式，跟`Input`/`StatusBar`/
        // `Notification` 这类没有显式 `w-full`、纯靠 block 布局"自动填满"取得全宽的组件形成正面
        // 冲突（`align-items:flex-start` 能保住前者但会反过来把后者缩窄）。保留 `<div>` 的默认
        // `display:block` 不变，只加一个不参与布局宽度计算的 `lineHeight`，两类组件的宽度行为都
        // 不受影响。
        const screen = await render(<div style={{ lineHeight: 0 }}>{demo.render()}</div>)
        await expect.element(screen.locator).toMatchScreenshot(`${kebabName}-${demo.name}`)
      })
    }
  }
})

// 组件暗黑模式 D4（docs/superpowers/plans/2026-10-09-dark-mode.md D4）：同一个示例在暗黑模式下的截图基准，与浅色同一套结构——
// 同一视口（layout.screen）、同一取景（外层 lineHeight: 0 的 <div>，截 vitest-browser-react 的 container），只是这层 <div> 写
// data-theme="dark"（与页面根节点、设备容器写主题的做法相同）并铺上页面底（bg-page，夜间 #0C0C0C）。基准名在浅色名后加 -dark，
// 浅色基准一张不变。
describe('组件示例暗色截图基准（data-theme="dark"，参考机型视口（layout.screen），每个契约的每个示例）', () => {
  for (const [kebabName, demoList] of demoSets) {
    for (const demo of demoList.filter((d) => !(kebabName === 'notice-bar' && d.name === 'marquee'))) { // marquee 示例会动，专用截图用例在文件末尾（先停在第 0 帧）
      it(`${kebabName}：${demo.name}（暗色）`, async () => {
        await page.viewport(DEVICE.width, DEVICE.height)
        const screen = await render(
          <div data-theme="dark" className="bg-page" style={{ lineHeight: 0 }}>
            {demo.render()}
          </div>,
        )
        await expect.element(screen.locator).toMatchScreenshot(`${kebabName}-${demo.name}-dark`)
      })
    }
  }
})

// 接手 T12：import 写在这里而不是文件头，不挪动上面各行的行号（各 rules.md 按行号引用本文件）
import { NavBar } from '../../src/nav-bar/NavBar.js'

// 接手 T12（提单页按帧补齐）：NoticeBar 新类型 white 的计算样式（NavBar 的 titleSize 已于 2026-10-27 移除）。期望值取自
// docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/inventory.md §1.1（文件 AJikPirZmrpaP59L6Gqhnn，帧 25720:188895）。
describe('NoticeBar type="white"（Figma 通知条 10139:52293「左边=icon+文字信息, 右边=关闭, 颜色=白色」，帧实例 25720:188906）', () => {
  it('白底 r=12、内边距 9、高 34；图标与文字间距 3、文字与关闭间距 9；文字 12/14/400 #00B740；Notice 图标 #00B740；关闭图标 #808080', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(
      <div style={{ width: '372px' }}>
        <NoticeBar type="white" iconName="Notice" text="开启消息通知，及时获取订单配送信息" onClose={() => {}} />
      </div>,
    )
    const bar = screen.container.querySelector('[data-ddmc-component="NoticeBar"]') as HTMLElement
    const s = getComputedStyle(bar)
    expect(s.backgroundColor).toBe('rgb(255, 255, 255)')
    expect(s.borderTopLeftRadius).toBe('12px')
    expect([s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft]).toEqual(['9px', '9px', '9px', '9px'])
    expect(bar.getBoundingClientRect().height).toBeCloseTo(34, 0)
    const text = screen.getByText('开启消息通知，及时获取订单配送信息', { exact: true }).element()
    const t = getComputedStyle(text)
    expect([t.fontSize, t.lineHeight, t.fontWeight, t.color]).toEqual(['12px', '14px', '400', 'rgb(0, 183, 64)'])
    const icon = bar.querySelector('[data-ddmc-component="Icon"]') as HTMLElement
    expect(getComputedStyle(icon).color).toBe('rgb(0, 183, 64)')
    expect(text.getBoundingClientRect().left - icon.getBoundingClientRect().right, '图标与文字间距 3（I25720:188906;4566:38519 gap 3）').toBeCloseTo(3, 0)
    const close = screen.getByRole('button', { name: '关闭通知' }).element()
    expect(getComputedStyle(close).color).toBe('rgb(128, 128, 128)')
    expect(close.getBoundingClientRect().left - text.getBoundingClientRect().right, '文字与关闭间距 9（I25720:188906;4566:38509 gap 9）').toBeCloseTo(9, 0)
  })
})

// 2026-10-27：titleSize 移除后，标题只有 16/18/500 一档（设计负责人决定）
describe('NavBar 标题字号（唯一一档 16/18/500）', () => {
  it('标题 16/18/500；不再有 large 档', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(<NavBar title="确认订单" />)
    const t = getComputedStyle(screen.getByText('确认订单', { exact: true }).element())
    expect([t.fontSize, t.lineHeight, t.fontWeight]).toEqual(['16px', '18px', '500'])
  })
})

// 接手 T13（订单详情页按帧补齐）：NoticeBar 新类型（现为 white-neutral + close-first，原 white-button）与 NavBar 右侧客服图标 showService 的计算样式。期望值取自
// docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/inventory.md §1.2（文件 AJikPirZmrpaP59L6Gqhnn，帧 25708:175995）。
describe('NoticeBar type="white-neutral" + layout="close-first"（Figma 通知条 10079:54927「左边=关闭+文字信息, 右边=按钮, 颜色=白色」，帧实例 25708:176002）', () => {
  it('白底 r=12、内边距 6/9、高 36；关闭在左 #999999、与文字间距 3；文字 14/16/400 #333333；左组与按钮间距 9；按钮 24 高、渐变 gradient.brand、左右 9、12/14/400 白', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(
      <div style={{ width: '372px' }}>
        <NoticeBar type="white-neutral" layout="close-first" text="开启消息通知，及时获取订单配送信息" actionText="去开启" onActionPress={() => {}} onClose={() => {}} />
      </div>,
    )
    const bar = screen.container.querySelector('[data-ddmc-component="NoticeBar"]') as HTMLElement
    const s = getComputedStyle(bar)
    expect(s.backgroundColor).toBe('rgb(255, 255, 255)')
    expect(s.borderTopLeftRadius).toBe('12px')
    expect([s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft]).toEqual(['6px', '9px', '6px', '9px'])
    expect(bar.getBoundingClientRect().height).toBeCloseTo(36, 0)
    const close = screen.getByRole('button', { name: '关闭通知' }).element()
    const text = screen.getByText('开启消息通知，及时获取订单配送信息', { exact: true }).element()
    expect(getComputedStyle(close).color, '关闭图标 #999999（I25708:176002;4566:38500;1041:23656）').toBe('rgb(153, 153, 153)')
    expect(text.getBoundingClientRect().left - close.getBoundingClientRect().right, '关闭与文字间距 3（I25708:176002;4566:38506 gap 3）').toBeCloseTo(3, 0)
    const t = getComputedStyle(text)
    expect([t.fontSize, t.lineHeight, t.fontWeight, t.color]).toEqual(['14px', '16px', '400', 'rgb(51, 51, 51)'])
    const action = screen.getByRole('button', { name: '去开启' }).element()
    const pill = action.firstElementChild as HTMLElement
    const p = getComputedStyle(pill)
    expect(pill.getBoundingClientRect().height).toBeCloseTo(24, 0)
    expect(p.backgroundImage).toContain('rgb(36, 214, 78)')
    expect([p.paddingLeft, p.paddingRight]).toEqual(['9px', '9px'])
    expect([p.fontSize, p.lineHeight, p.fontWeight, p.color]).toEqual(['12px', '14px', '400', 'rgb(255, 255, 255)'])
    expect(pill.getBoundingClientRect().right, '按钮靠右（与右内边距 9 对齐）').toBeCloseTo(bar.getBoundingClientRect().right - 9, 0)
  })
})

describe('NavBar showService（订单详情标题栏 25708:176038 右侧 Headphones 24，25708:176044）', () => {
  it('右侧画出客服图标（24×24、#1A1A1A），有 onServicePress 时是名为「客服」的按钮，没有时不可交互', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const withHandler = await render(<NavBar title="订单详情" showService onServicePress={() => {}} />)
    const button = withHandler.getByRole('button', { name: '客服' }).element()
    const icon = button.querySelector('[data-ddmc-component="Icon"]') as HTMLElement
    const r = icon.getBoundingClientRect()
    expect([Math.round(r.width), Math.round(r.height)]).toEqual([24, 24])
    expect(getComputedStyle(icon).color).toBe('rgb(26, 26, 26)')
    await withHandler.unmount()
    const without = await render(<NavBar title="订单详情" showService />)
    expect(without.getByRole('button', { name: '客服' }).elements()).toHaveLength(0)
    expect(without.container.querySelector('[data-part="service"] [data-ddmc-component="Icon"]'), '图标仍然画出').toBeTruthy()
  })
})

describe('NavBar 交互、触控热区与高度', () => {
  it('各种配置高度一致：都等于组件值 nav-bar.height（44），不再随内容塌陷', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const expected = Number.parseFloat(values.navBar.height)
    const configs = [
      { label: '标准（有返回图标）', node: <NavBar title="商品详情" showCart badge={{ count: 3 }} showShare onBack={() => {}} /> },
      { label: '无左操作（以前会塌到 18px）', node: <NavBar leftAction="none" title="账号设置" /> },
    ]
    for (const { label, node } of configs) {
      const screen = await render(node)
      const bar = screen.container.querySelector('[data-ddmc-component="NavBar"]') as HTMLElement
      expect(bar.getBoundingClientRect().height, `${label} 的高度`).toBeCloseTo(expected, 0)
      await screen.unmount()
    }
  })

  it('左返回、右分享/购物车/客服的热区纵向都达到 size-touch-min，右侧相邻热区不重叠', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const min = touchMinPx()
    const screen = await render(
      <div style={PROBE_WRAPPER_STYLE}>
        <NavBar title="商品详情" showShare showCart showService onBack={() => {}} onSharePress={() => {}} onCartPress={() => {}} onServicePress={() => {}} />
      </div>,
    )
    const back = screen.getByRole('button', { name: '返回' }).element()
    expectHitBoxHits(back, pinnedHitBox(back, min, 'end'))

    const share = screen.getByRole('button', { name: '分享' }).element()
    const cart = screen.getByRole('button', { name: '购物车' }).element()
    const service = screen.getByRole('button', { name: '客服' }).element()
    const boxes = [share, cart, service].map((el) => verticalOnlyHitBox(el, min))
    for (const [i, el] of [share, cart, service].entries()) expectHitBoxHits(el, boxes[i]!)
    expect(boxesOverlap(boxes[0]!, boxes[1]!), '分享与购物车的热区不应重叠').toBe(false)
    expect(boxesOverlap(boxes[1]!, boxes[2]!), '购物车与客服的热区不应重叠').toBe(false)
  })

  it('点击与键盘都能触发回调', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const onBack = vi.fn()
    const onCartPress = vi.fn()
    const onSharePress = vi.fn()
    const onServicePress = vi.fn()
    const screen = await render(
      <NavBar title="商品详情" showShare showCart showService onBack={onBack} onSharePress={onSharePress} onCartPress={onCartPress} onServicePress={onServicePress} />,
    )
    await screen.getByRole('button', { name: '返回' }).click()
    await screen.getByRole('button', { name: '分享' }).click()
    await screen.getByRole('button', { name: '购物车' }).click()
    await screen.getByRole('button', { name: '客服' }).click()
    expect([onBack, onSharePress, onCartPress, onServicePress].map((fn) => fn.mock.calls.length)).toEqual([1, 1, 1, 1])

    const back = screen.getByRole('button', { name: '返回' }).element() as HTMLElement
    back.focus()
    await userEvent.keyboard('{Enter}')
    expect(onBack, '键盘 Enter 也应触发返回').toHaveBeenCalledTimes(2)
  })
})

// 2026-10-28（liujiayuan 的决定）：通知条「重要」类型文字浅色改深黄棕（notice-bar.important-text，#8A650F），原警示黄在浅黄底上对比度只有约 1.7:1；
// 夜间仍是警示黄（深底上深棕字看不清）。写在文件末尾，不挪动上面各行的行号（各 rules.md 按行号引用本文件）。
describe('NoticeBar type="important"：文字对比度（notice-bar.important-text）', () => {
  const channel = (v: number) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const luminance = (rgb: string) => {
    const [r, g, b] = rgb.match(/\d+/g)!.map(Number) as [number, number, number]
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
  }
  const contrast = (a: string, b: string) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
    return (hi + 0.05) / (lo + 0.05)
  }

  it('浅色：文字 #8A650F、与浅黄底的对比度不低于 4.5:1；关闭前的图标与文字同色', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(
      <div style={{ width: '372px' }}>
        <NoticeBar type="important" text="请在截止时间前完成支付" iconName="Notice" closable={false} />
      </div>,
    )
    const bar = screen.container.querySelector('[data-ddmc-component="NoticeBar"]') as HTMLElement
    const text = getComputedStyle(bar).color
    expect(text).toBe('rgb(138, 101, 15)')
    expect(contrast(text, getComputedStyle(bar).backgroundColor), '文字与底的对比度').toBeGreaterThanOrEqual(4.5)
    const icon = bar.querySelector('[data-ddmc-component="Icon"]') as HTMLElement
    expect(getComputedStyle(icon).color, '图标跟随文字色').toBe(text)
  })

  it('夜间：文字仍是警示黄 #FFB51C（不是深棕）', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(
      <div data-theme="dark" className="bg-page" style={{ width: '372px' }}>
        <NoticeBar type="important" text="请在截止时间前完成支付" iconName="Notice" closable={false} />
      </div>,
    )
    const bar = screen.container.querySelector('[data-ddmc-component="NoticeBar"]') as HTMLElement
    expect(getComputedStyle(bar).color).toBe('rgb(255, 181, 28)')
  })
})

// 2026-10-28（liujiayuan 的决定）：通知条文案溢出时停顿滚动（开头停 → 匀速滚到末尾 → 末尾停 → 瞬间复位，循环）；
// 没溢出、或开了「减少动态效果」时与原来一样（省略号）。写在文件末尾，import 也放在这里，不挪动上面各行的行号（各 rules.md 按行号引用本文件）。
import { NOTICE_BAR_MARQUEE_HOLD_MS, NOTICE_BAR_MARQUEE_ROUNDS, NOTICE_BAR_MARQUEE_SPEED_PX_PER_S } from '../../src/token-values.js'

describe('NoticeBar 文案溢出时停顿滚动（跑马灯）', () => {
  const LONG = '12:06前您可在「我的订单」中追加商品，满 99 元免运费，更多优惠活动请前往活动页查看'
  const OTHER_LONG = '您有一张即将到期的优惠券，请在 24 小时内前往「我的优惠券」使用，过期将自动作废不予补发'
  const barOf = (container: HTMLElement) => container.querySelector('[data-ddmc-component="NoticeBar"]') as HTMLElement
  const textOf = (bar: HTMLElement) => bar.querySelector('span.min-w-0') as HTMLElement
  const marqueeOf = (bar: HTMLElement) => bar.querySelector('[data-marquee]') as HTMLElement | null

  it('文案溢出：出现 data-marquee，只有 1 个动画；关键帧位移 = 文字宽 − 可视宽，时长 = 2×停顿 + 位移÷速度；开头与末尾各停顿', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(
      <div style={{ width: '240px' }}>
        <NoticeBar text={LONG} onClose={() => {}} />
      </div>,
    )
    const bar = barOf(screen.container)
    await expect.poll(() => marqueeOf(bar)).not.toBeNull()
    const text = marqueeOf(bar)!
    const inner = text.querySelector('.notice-bar-text__inner') as HTMLElement
    const animations = inner.getAnimations()
    expect(animations).toHaveLength(1)
    const distance = inner.offsetWidth - text.clientWidth
    expect(distance).toBeGreaterThan(0)
    const timing = animations[0]!.effect!.getComputedTiming()
    const total = 2 * NOTICE_BAR_MARQUEE_HOLD_MS + (distance / NOTICE_BAR_MARQUEE_SPEED_PX_PER_S) * 1000
    expect(Number(timing.duration)).toBeCloseTo(total, -1)
    expect(timing.iterations, '滚完设计变量规定的轮数就停，不无限循环').toBe(NOTICE_BAR_MARQUEE_ROUNDS)
    const frames = (animations[0]!.effect as KeyframeEffect).getKeyframes()
    expect(frames.map((f) => f.transform)).toEqual(['translateX(0px)', 'translateX(0px)', `translateX(-${distance}px)`, `translateX(-${distance}px)`])
    expect(frames.map((f) => Number(f.offset))[1]).toBeCloseTo(NOTICE_BAR_MARQUEE_HOLD_MS / total, 3)
    expect(getComputedStyle(text).textOverflow, '滚动时不再画省略号').toBe('clip')
  })

  it('文案没溢出：没有 data-marquee、没有动画，仍是省略号样式，文字是外层 span 的直接文本', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(<NoticeBar text="您有新的系统消息" onClose={() => {}} />)
    const bar = barOf(screen.container)
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    expect(marqueeOf(bar)).toBeNull()
    const text = textOf(bar)
    expect(text.getAnimations({ subtree: true })).toHaveLength(0)
    expect(getComputedStyle(text).textOverflow).toBe('ellipsis')
    expect(text.querySelector('.notice-bar-text__inner')).toBeNull()
    expect(text.textContent).toBe('您有新的系统消息')
  })

  it('开了「减少动态效果」：不滚动，一直是省略号', async () => {
    const original = window.matchMedia.bind(window)
    const spy = vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => {
      const real = original(query)
      return query.includes('prefers-reduced-motion') ? ({ ...real, matches: true, addEventListener: () => {}, removeEventListener: () => {} } as MediaQueryList) : real
    })
    try {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await render(
        <div style={{ width: '240px' }}>
          <NoticeBar text={LONG} onClose={() => {}} />
        </div>,
      )
      const bar = barOf(screen.container)
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
      expect(marqueeOf(bar)).toBeNull()
      const text = textOf(bar)
      expect(text.getAnimations({ subtree: true })).toHaveLength(0)
      expect(getComputedStyle(text).textOverflow).toBe('ellipsis')
      expect(text.scrollWidth, '文字确实比可视宽度长（才是被省略号截断）').toBeGreaterThan(text.clientWidth)
    } finally {
      spy.mockRestore()
    }
  })

  it('容器变宽到放得下：动画被取消，data-marquee 去掉，退回省略号样式', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(
      <div data-wrap style={{ width: '240px' }}>
        <NoticeBar text={LONG} onClose={() => {}} />
      </div>,
    )
    const bar = barOf(screen.container)
    await expect.poll(() => marqueeOf(bar)).not.toBeNull()
    ;(screen.container.querySelector('[data-wrap]') as HTMLElement).style.width = '1200px'
    await expect.poll(() => marqueeOf(bar)).toBeNull()
    expect(textOf(bar).getAnimations({ subtree: true })).toHaveLength(0)
    expect(getComputedStyle(textOf(bar)).textOverflow).toBe('ellipsis')
  })

  it('文案变化：重新量、只剩 1 个动画（旧动画不叠加），位移按新文字算', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(
      <div style={{ width: '240px' }}>
        <NoticeBar text={LONG} onClose={() => {}} />
      </div>,
    )
    const bar = barOf(screen.container)
    await expect.poll(() => marqueeOf(bar)).not.toBeNull()
    await screen.rerender(
      <div style={{ width: '240px' }}>
        <NoticeBar text={OTHER_LONG} onClose={() => {}} />
      </div>,
    )
    await expect.poll(() => (marqueeOf(bar)?.textContent ?? '') === OTHER_LONG).toBe(true)
    const text = marqueeOf(bar)!
    const inner = text.querySelector('.notice-bar-text__inner') as HTMLElement
    await expect.poll(() => inner.getAnimations()).toHaveLength(1)
    const distance = inner.offsetWidth - text.clientWidth
    const frames = (inner.getAnimations()[0]!.effect as KeyframeEffect).getKeyframes()
    expect(frames[2]!.transform).toBe(`translateX(-${distance}px)`)
  })
})

describe('NoticeBar 跑马灯：滚完停下、字体加载后重量', () => {
  const LONG = '12:06前您可在「我的订单」中追加商品，满 99 元免运费，更多优惠活动请前往活动页查看'
  const barOf = (container: HTMLElement) => container.querySelector('[data-ddmc-component="NoticeBar"]') as HTMLElement
  const marqueeOf = (bar: HTMLElement) => bar.querySelector('[data-marquee]') as HTMLElement | null

  it('完整滚完设置的轮数后停在开头：data-marquee 变 done，没有动画，退回省略号（内层不再是 inline-block），文字不变', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(
      <div style={{ width: '240px' }}>
        <NoticeBar text={LONG} onClose={() => {}} />
      </div>,
    )
    const bar = barOf(screen.container)
    await expect.poll(() => marqueeOf(bar)?.getAttribute('data-marquee')).toBe('true')
    const text = marqueeOf(bar)!
    const inner = text.querySelector('.notice-bar-text__inner') as HTMLElement
    const [animation] = inner.getAnimations()
    expect(animation).toBeDefined()
    animation!.finish() // 直接跳到最后一轮的终点，等同于滚满了 NOTICE_BAR_MARQUEE_ROUNDS 轮
    await expect.poll(() => text.getAttribute('data-marquee')).toBe('done')
    expect(inner.getAnimations(), '滚完就没有在跑的动画了').toHaveLength(0)
    expect(getComputedStyle(text).textOverflow, '滚完恢复省略号').toBe('ellipsis')
    expect(getComputedStyle(inner).display, '内层退回行内元素，才能被省略号截断').toBe('inline')
    expect(text.textContent).toBe(LONG)
    expect(inner.getBoundingClientRect().left, '停在开头：左缘与可视区左缘对齐').toBeCloseTo(text.getBoundingClientRect().left, 0)
  })

  it('滚完之后换了文案：重新滚满轮数（data-marquee 回到 true，只有 1 个动画）', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(
      <div style={{ width: '240px' }}>
        <NoticeBar text={LONG} onClose={() => {}} />
      </div>,
    )
    const bar = barOf(screen.container)
    await expect.poll(() => marqueeOf(bar)?.getAttribute('data-marquee')).toBe('true')
    marqueeOf(bar)!.querySelector('.notice-bar-text__inner')!.getAnimations()[0]!.finish()
    await expect.poll(() => marqueeOf(bar)?.getAttribute('data-marquee')).toBe('done')
    await screen.rerender(
      <div style={{ width: '240px' }}>
        <NoticeBar text={`${LONG}，请在今日 24 点前完成支付`} onClose={() => {}} />
      </div>,
    )
    await expect.poll(() => marqueeOf(bar)?.getAttribute('data-marquee')).toBe('true')
    const inner = marqueeOf(bar)!.querySelector('.notice-bar-text__inner') as HTMLElement
    await expect.poll(() => inner.getAnimations()).toHaveLength(1)
  })

  it('字体加载完成（document.fonts 的 loadingdone）会重新量：文字被撑宽到溢出时开始滚动，缩回去又退回省略号', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(
      <div data-wrap style={{ width: '300px' }}>
        <NoticeBar text="您有一条新的系统消息，请及时查看" onClose={() => {}} />
      </div>,
    )
    const bar = barOf(screen.container)
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    expect(marqueeOf(bar), '一开始放得下，不滚动').toBeNull()
    // 模拟「字体晚到、文字变宽」：容器宽度没变（ResizeObserver 不会触发），只有字体加载完成事件
    const textSpan = bar.querySelector('.notice-bar-text') as HTMLElement
    textSpan.style.fontSize = '40px'
    document.fonts.dispatchEvent(new Event('loadingdone'))
    await expect.poll(() => marqueeOf(bar)).not.toBeNull()
    textSpan.style.fontSize = ''
    document.fonts.dispatchEvent(new Event('loadingdone'))
    await expect.poll(() => marqueeOf(bar)).toBeNull()
  })
})

// marquee 示例会动，截图循环（上面两处）行内排除了它，这里用专用用例：等动画挂上，再暂停并停在第 0 帧（开头停顿的那一刻）截图，画面才稳定。
describe('NoticeBar marquee 示例截图基准（动画停在第 0 帧）', () => {
  const marquee = demos.NoticeBar!.find((d) => d.name === 'marquee')!
  for (const dark of [false, true]) {
    it(`notice-bar：marquee${dark ? '（暗色）' : ''}`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await render(
        dark ? (
          <div data-theme="dark" className="bg-page" style={{ lineHeight: 0 }}>
            {marquee.render()}
          </div>
        ) : (
          <div style={{ lineHeight: 0 }}>{marquee.render()}</div>
        ),
      )
      await expect.poll(() => screen.container.querySelector('[data-marquee]')).not.toBeNull()
      for (const a of document.getAnimations()) {
        a.pause()
        a.currentTime = 0
      }
      await expect.element(screen.locator).toMatchScreenshot(dark ? 'notice-bar-marquee-dark' : 'notice-bar-marquee', {
        // 截图默认会把动画「关掉」：无限循环的动画回到初始状态，有限轮数的会直接跳到终点（= 滚完、恢复省略号）。
        // 这里已经手动暂停在第 0 帧，要拍的就是这一帧，所以让截图别再动动画
        screenshotOptions: { animations: 'allow' },
      })
    })
  }
})

// 复核补充（2026-10-28）：跑马灯的三条核心行为守卫 + 缺浏览器能力时不崩。
describe('NoticeBar 跑马灯：运行中切换「减少动态效果」、卸载清理、末尾对齐、缺能力时降级', () => {
  const LONG = '12:06前您可在「我的订单」中追加商品，满 99 元免运费，更多优惠活动请前往活动页查看'
  const barOf = (container: HTMLElement) => container.querySelector('[data-ddmc-component="NoticeBar"]') as HTMLElement
  const marqueeOf = (bar: HTMLElement) => bar.querySelector('[data-marquee]') as HTMLElement | null

  /** 可控的「减少动态效果」偏好：收集 change 监听器，测试里手动触发 */
  function controllableReducedMotion() {
    const original = window.matchMedia.bind(window)
    const state = { matches: false, listeners: new Set<() => void>() }
    const spy = vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => {
      if (!query.includes('prefers-reduced-motion')) return original(query)
      return {
        get matches() {
          return state.matches
        },
        media: query,
        addEventListener: (_: string, fn: () => void) => state.listeners.add(fn),
        removeEventListener: (_: string, fn: () => void) => state.listeners.delete(fn),
      } as unknown as MediaQueryList
    })
    const fire = (matches: boolean) => {
      state.matches = matches
      for (const fn of [...state.listeners]) fn()
    }
    return { state, fire, restore: () => spy.mockRestore() }
  }

  it('运行中把「减少动态效果」打开：立刻停下并退回省略号；再关掉：重新滚动', async () => {
    const motion = controllableReducedMotion()
    try {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await render(
        <div style={{ width: '240px' }}>
          <NoticeBar text={LONG} onClose={() => {}} />
        </div>,
      )
      const bar = barOf(screen.container)
      await expect.poll(() => marqueeOf(bar)).not.toBeNull()
      motion.fire(true)
      await expect.poll(() => marqueeOf(bar)).toBeNull()
      expect(document.getAnimations()).toHaveLength(0)
      motion.fire(false)
      await expect.poll(() => marqueeOf(bar)).not.toBeNull()
      expect(document.getAnimations()).toHaveLength(1)
    } finally {
      motion.restore()
    }
  })

  it('卸载：动画取消，偏好监听器移除，不留空转的动画', async () => {
    const motion = controllableReducedMotion()
    try {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await render(
        <div style={{ width: '240px' }}>
          <NoticeBar text={LONG} onClose={() => {}} />
        </div>,
      )
      await expect.poll(() => marqueeOf(barOf(screen.container))).not.toBeNull()
      expect(document.getAnimations()).toHaveLength(1)
      expect(motion.state.listeners.size).toBe(1)
      screen.unmount()
      expect(document.getAnimations()).toHaveLength(0)
      expect(motion.state.listeners.size).toBe(0)
    } finally {
      motion.restore()
    }
  })

  it('滚到末尾停顿段：文字右缘与可视区右缘对齐（不是用实现里的同一个公式重算）', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(
      <div style={{ width: '240px' }}>
        <NoticeBar text={LONG} onClose={() => {}} />
      </div>,
    )
    const bar = barOf(screen.container)
    await expect.poll(() => marqueeOf(bar)).not.toBeNull()
    const text = marqueeOf(bar)!
    const inner = text.querySelector('.notice-bar-text__inner') as HTMLElement
    const animation = inner.getAnimations()[0]!
    const total = Number(animation.effect!.getComputedTiming().duration)
    animation.pause()
    animation.currentTime = total * 0.99 // 末尾停顿段
    expect(Math.abs(inner.getBoundingClientRect().right - text.getBoundingClientRect().right)).toBeLessThanOrEqual(1)
    animation.currentTime = 0 // 开头停顿段：左缘对齐
    expect(Math.abs(inner.getBoundingClientRect().left - text.getBoundingClientRect().left)).toBeLessThanOrEqual(1)
  })

  it('浏览器没有 ResizeObserver：保持静态省略号，不抛错', async () => {
    vi.stubGlobal('ResizeObserver', undefined)
    try {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await render(
        <div style={{ width: '240px' }}>
          <NoticeBar text={LONG} onClose={() => {}} />
        </div>,
      )
      const bar = barOf(screen.container)
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
      expect(bar.isConnected).toBe(true)
      expect(marqueeOf(bar)).toBeNull()
      expect(getComputedStyle(bar.querySelector('span.min-w-0') as HTMLElement).textOverflow).toBe('ellipsis')
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('浏览器没有 Element.animate：保持静态省略号，不抛错', async () => {
    const original = Object.getOwnPropertyDescriptor(Element.prototype, 'animate')!
    Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true, writable: true })
    try {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await render(
        <div style={{ width: '240px' }}>
          <NoticeBar text={LONG} onClose={() => {}} />
        </div>,
      )
      const bar = barOf(screen.container)
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
      expect(bar.isConnected).toBe(true)
      expect(marqueeOf(bar)).toBeNull()
      expect(getComputedStyle(bar.querySelector('span.min-w-0') as HTMLElement).textOverflow).toBe('ellipsis')
    } finally {
      Object.defineProperty(Element.prototype, 'animate', original)
    }
  })
})

// 2026-12-03（设计负责人确认以设计稿为准）：标题栏图标位置对齐 Figma AJikPirZmrpaP59L6Gqhnn 25708:142893「顶部操作」——
// 返回、分享等入口是 32×32 的点击帧（距边 9），里面的 24 图标再内缩 4，所以图标距屏幕边 13px；右侧两个图标的点击帧间距 12，图标之间 20。
// 写在文件末尾，不挪动上面各行的行号（各 rules.md 按行号引用本文件）。
describe('NavBar 图标位置（设计稿 25708:142893）', () => {
  it('返回图标距左边 13px、右侧最后一个图标距右边 13px、右侧图标之间相距 20px', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(<NavBar title="商品详情" showShare showCart onBack={() => {}} onSharePress={() => {}} onCartPress={() => {}} />)
    const bar = screen.container.querySelector('[data-ddmc-component="NavBar"]') as HTMLElement
    const barBox = bar.getBoundingClientRect()
    const iconBox = (name: string) =>
      (screen.getByRole('button', { name }).element().querySelector('[data-ddmc-component="Icon"]') as HTMLElement).getBoundingClientRect()
    const back = iconBox('返回')
    const share = iconBox('分享')
    const cart = iconBox('购物车')
    expect(back.left - barBox.left, '返回图标距左边').toBeCloseTo(13, 0)
    expect(barBox.right - cart.right, '最右图标距右边').toBeCloseTo(13, 0)
    expect(cart.left - share.right, '分享与购物车图标的间距').toBeCloseTo(20, 0)
    expect(back.width, '图标仍是 24').toBeCloseTo(24, 0)
  })

  it('购物车角标相对图标的位置不变：右上角外凸 4px', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(<NavBar title="商品详情" showCart badge={{ count: 3 }} onCartPress={() => {}} />)
    const button = screen.getByRole('button', { name: '购物车' }).element()
    const icon = (button.querySelector('[data-ddmc-component="Icon"]') as HTMLElement).getBoundingClientRect()
    const badge = (button.querySelector('.ddmc-nav-bar-badge') as HTMLElement).getBoundingClientRect()
    expect(icon.top - badge.top, '角标上沿比图标上沿高').toBeCloseTo(4, 0)
    expect(badge.right - icon.right, '角标右沿比图标右沿多出').toBeCloseTo(4, 0)
  })
})
