import { describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { badgeDemos } from '../../src/badge/index.js'
import { Button } from '../../src/button/Button.js'
import { buttonDemos } from '../../src/button/index.js'
import { CartButton } from '../../src/cart-button/CartButton.js'
import { cartButtonDemos } from '../../src/cart-button/index.js'
import { cellDemos } from '../../src/cell/index.js'
import { frenzyPriceTagDemos } from '../../src/frenzy-price-tag/index.js'
import { homeIndicatorDemos } from '../../src/home-indicator/index.js'
import { iconDemos } from '../../src/icon/index.js'
import { LocationBar } from '../../src/location-bar/LocationBar.js'
import { locationBarDemos } from '../../src/location-bar/index.js'
import { navBarDemos } from '../../src/nav-bar/index.js'
import { Notification } from '../../src/notification/Notification.js'
import { notificationDemos } from '../../src/notification/index.js'
import { NoticeBar } from '../../src/notice-bar/NoticeBar.js'
import { noticeBarDemos } from '../../src/notice-bar/index.js'
import { Pressable } from '../../src/pressable/Pressable.js'
import { pressableDemos } from '../../src/pressable/index.js'
import { priceTextTagDemos } from '../../src/price-text-tag/index.js'
import { productImageTagDemos } from '../../src/product-image-tag/index.js'
import { QuantityControl } from '../../src/quantity-control/QuantityControl.js'
import { quantityControlDemos } from '../../src/quantity-control/index.js'
import { SelectButton } from '../../src/select-button/SelectButton.js'
import { selectButtonDemos } from '../../src/select-button/index.js'
import { squircleDemos } from '../../src/squircle/index.js'
import { statusBarDemos } from '../../src/status-bar/index.js'
import { Stepper } from '../../src/stepper/Stepper.js'
import { stepperDemos } from '../../src/stepper/index.js'
import { Switch } from '../../src/switch/Switch.js'
import { switchDemos } from '../../src/switch/index.js'
import { TabBar } from '../../src/tab-bar/TabBar.js'
import { tabBarDemos } from '../../src/tab-bar/index.js'
import { tagDemos } from '../../src/tag/index.js'
import { titleTagDemos } from '../../src/title-tag/index.js'
import type { Demo } from '../../src/contract/index.js'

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

  it('state="disabled" 时点击不触发 onPress（原生 disabled 按钮本身就不派发 click）', async () => {
    const onPress = vi.fn()
    const screen = await render(<CartButton state="disabled" onPress={onPress} />)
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
})

describe('QuantityControl 交互', () => {
  it('点击加号：非受控时展示值 +1，并以变化后的值调用 onChange', async () => {
    const onChange = vi.fn()
    const screen = await render(<QuantityControl defaultValue={3} onChange={onChange} />)
    await screen.getByRole('button', { name: '增加' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(4)
    await expect.element(screen.getByText('4')).toBeInTheDocument()
  })

  it('点击减号：非受控时展示值 -1，并以变化后的值调用 onChange', async () => {
    const onChange = vi.fn()
    const screen = await render(<QuantityControl defaultValue={3} onChange={onChange} />)
    await screen.getByRole('button', { name: '减少' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(2)
    await expect.element(screen.getByText('2')).toBeInTheDocument()
  })

  it('聚焦后按 Enter/Space 触发加号（原生 button 天生可聚焦、可键盘激活）', async () => {
    const onChange = vi.fn()
    const screen = await render(<QuantityControl defaultValue={3} onChange={onChange} />)
    ;(screen.getByRole('button', { name: '增加' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{Enter}')
    expect(onChange).toHaveBeenCalledExactlyOnceWith(4)
    ;(screen.getByRole('button', { name: '增加' }).element() as HTMLElement).focus()
    await userEvent.keyboard(' ')
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange).toHaveBeenLastCalledWith(5)
  })

  it('到达 min 时减号原生 disabled，强制点击不触发 onChange，且不越界', async () => {
    const onChange = vi.fn()
    const screen = await render(<QuantityControl value={1} min={1} onChange={onChange} />)
    await screen.getByRole('button', { name: '减少' }).click({ force: true })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('到达 max 时加号原生 disabled，强制点击不触发 onChange，且不越界', async () => {
    const onChange = vi.fn()
    const screen = await render(<QuantityControl value={999} max={999} onChange={onChange} />)
    await screen.getByRole('button', { name: '增加' }).click({ force: true })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('受控模式：点击后 onChange 被调用，但调用方不更新 value 时展示值保持不变（真正受控，不维护内部状态）', async () => {
    const onChange = vi.fn()
    const screen = await render(<QuantityControl value={3} onChange={onChange} />)
    await screen.getByRole('button', { name: '增加' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(4)
    await expect.element(screen.getByText('3')).toBeInTheDocument()
  })

  it('step 越过边界时钳制到 max 才调用 onChange，不是原始越界值', async () => {
    const onChange = vi.fn()
    const screen = await render(<QuantityControl defaultValue={8} step={5} max={10} onChange={onChange} />)
    await screen.getByRole('button', { name: '增加' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(10)
  })
})

describe('Stepper 交互', () => {
  it('点击加号（大，默认 size）：展示值 +1，onChange 收到变化后的值', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper defaultValue={3} onChange={onChange} />)
    await screen.getByRole('button', { name: '增加' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(4)
    await expect.element(screen.getByText('4')).toBeInTheDocument()
  })

  it('点击减号（小）：展示值 -1', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper size="small" defaultValue={3} onChange={onChange} />)
    await screen.getByRole('button', { name: '减少' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(2)
    await expect.element(screen.getByText('2')).toBeInTheDocument()
  })

  it('聚焦后按 Enter/Space 触发按钮', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper defaultValue={3} onChange={onChange} />)
    ;(screen.getByRole('button', { name: '增加' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{Enter}')
    expect(onChange).toHaveBeenCalledExactlyOnceWith(4)
    ;(screen.getByRole('button', { name: '减少' }).element() as HTMLElement).focus()
    await userEvent.keyboard(' ')
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange).toHaveBeenLastCalledWith(3)
  })

  it('无法减少态（到达 min）：减号原生 disabled，强制点击不触发 onChange', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper value={1} min={1} onChange={onChange} />)
    await screen.getByRole('button', { name: '减少' }).click({ force: true })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('无法增加态（到达 max）：加号原生 disabled，强制点击不触发 onChange', async () => {
    const onChange = vi.fn()
    const screen = await render(<Stepper value={10} max={10} onChange={onChange} />)
    await screen.getByRole('button', { name: '增加' }).click({ force: true })
    expect(onChange).not.toHaveBeenCalled()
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
    expect(onChange).toHaveBeenCalledExactlyOnceWith(10)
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

describe('Switch 交互', () => {
  it('点击切换选中态并调用 onChange(!checked)', async () => {
    const onChange = vi.fn()
    const screen = await render(<Switch aria-label="消息通知" onChange={onChange} />)
    await screen.getByRole('switch', { name: '消息通知' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(true)
  })

  it('聚焦后按 Enter 切换（原生 button 天生可聚焦、可键盘激活）', async () => {
    const onChange = vi.fn()
    const screen = await render(<Switch aria-label="消息通知" onChange={onChange} />)
    ;(screen.getByRole('switch', { name: '消息通知' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{Enter}')
    expect(onChange).toHaveBeenCalledExactlyOnceWith(true)
  })

  it('聚焦后按 Space 切换', async () => {
    const onChange = vi.fn()
    const screen = await render(<Switch aria-label="消息通知" onChange={onChange} />)
    ;(screen.getByRole('switch', { name: '消息通知' }).element() as HTMLElement).focus()
    await userEvent.keyboard(' ')
    expect(onChange).toHaveBeenCalledExactlyOnceWith(true)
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

  it('关闭：触控热区至少 44×44（视觉图标仍是 16px，靠 padding+负 margin 扩展热区）', async () => {
    const onClose = vi.fn()
    const screen = await render(<NoticeBar text="文案" onClose={onClose} />)
    const rect = screen.getByRole('button', { name: '关闭通知' }).element().getBoundingClientRect()
    expect(rect.width).toBeGreaterThanOrEqual(44)
    expect(rect.height).toBeGreaterThanOrEqual(44)
  })

  it('CTA：点击触发 onAction', async () => {
    const onAction = vi.fn()
    const screen = await render(<NoticeBar text="文案" actionText="去续费" onAction={onAction} />)
    await screen.getByRole('button', { name: '去续费' }).click()
    expect(onAction).toHaveBeenCalledTimes(1)
  })

  it('CTA：聚焦后按 Enter/Space 触发 onAction', async () => {
    const onAction = vi.fn()
    const screen = await render(<NoticeBar text="文案" actionText="去续费" onAction={onAction} />)
    ;(screen.getByRole('button', { name: '去续费' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{Enter}')
    expect(onAction).toHaveBeenCalledTimes(1)
    ;(screen.getByRole('button', { name: '去续费' }).element() as HTMLElement).focus()
    await userEvent.keyboard(' ')
    expect(onAction).toHaveBeenCalledTimes(2)
  })

  it('CTA：没有 onAction 时不是按钮，也不能被聚焦（mockup 场景，文案仍画出）', async () => {
    const screen = await render(<NoticeBar text="文案" actionText="去续费" />)
    await expect.element(screen.getByRole('button', { name: '去续费' })).not.toBeInTheDocument()
    await expect.element(screen.getByText('去续费')).toBeInTheDocument()
    const holder = screen.getByText('去续费').element().parentElement as HTMLElement
    holder.focus()
    expect(document.activeElement).not.toBe(holder)
  })

  it('CTA：触控热区高度至少 44（视觉胶囊仍是 28px 高，靠外层透明包裹扩展纵向热区；宽度已由内边距天然 ≥44，不需要额外扩展）', async () => {
    const onAction = vi.fn()
    const screen = await render(<NoticeBar text="文案" actionText="去续费" onAction={onAction} />)
    const rect = screen.getByRole('button', { name: '去续费' }).element().getBoundingClientRect()
    expect(rect.height).toBeGreaterThanOrEqual(44)
    expect(rect.width).toBeGreaterThanOrEqual(44)
  })

  it('CTA 与关闭同时出现：两个触控热区不重叠，关闭热区仍 ≥44×44（Task 9 复审：左侧热区只扩到行间距，其余补到右侧）', async () => {
    const screen = await render(<NoticeBar type="green-card" text="文案" actionText="去续费" onAction={vi.fn()} onClose={vi.fn()} />)
    const cta = screen.getByRole('button', { name: '去续费' }).element().getBoundingClientRect()
    const close = screen.getByRole('button', { name: '关闭通知' }).element().getBoundingClientRect()
    expect(close.left, `关闭热区左缘 ${close.left} 越过了 CTA 右缘 ${cta.right}`).toBeGreaterThanOrEqual(cta.right - 0.01)
    expect(close.width).toBeGreaterThanOrEqual(44)
    expect(close.height).toBeGreaterThanOrEqual(44)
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

  it('触控热区至少 44×44', async () => {
    const onClose = vi.fn()
    const screen = await render(<Notification text="文案" closable onClose={onClose} />)
    const rect = screen.getByRole('button', { name: '关闭通知' }).element().getBoundingClientRect()
    expect(rect.width).toBeGreaterThanOrEqual(44)
    expect(rect.height).toBeGreaterThanOrEqual(44)
  })
})

describe('TabBar 交互', () => {
  const ITEMS = [
    { key: 'home', label: '首页', icon: 'Home' as const },
    { key: 'category', label: '分类', icon: 'Category' as const },
    { key: 'cart', label: '购物车', icon: 'Cart' as const },
    { key: 'mine', label: '我的', icon: 'User' as const },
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
  // 普通 tab 一样参与 onChange/roving tabindex，不需要单独的回调（底部导航.tsx:344-353 同一个
  // onTabChange）。
  it('variant "ai"：点击触发 onChange({ key })，与其它 tab 走同一套回调', async () => {
    const onChange = vi.fn()
    const items = [...ITEMS.slice(0, 2), { key: 'ai', label: 'AI', variant: 'ai' as const }, ...ITEMS.slice(2)]
    const screen = await render(<TabBar items={items} defaultValue="home" onChange={onChange} />)
    await screen.getByRole('tab', { name: 'AI' }).click()
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ key: 'ai' })
  })
})

describe('LocationBar 交互', () => {
  // fix round 1（P3-R19）：地址按钮不再有覆盖用的静态 aria-label="查看收货地址"，无障碍名称改
  // 从可见内容（视觉隐藏的"收货地址："前缀 + 地址文案 + 站点文案）算出——按正则匹配地址文案，
  // 断言"名称包含地址"，不依赖具体拼接出的完整字符串（浏览器合并空白的方式不是这里要测的东西）。
  const ADDRESS_NAME = /张建创业工坊/

  it('点击地址区域触发 onAddressClick', async () => {
    const onAddressClick = vi.fn()
    const screen = await render(<LocationBar onAddressClick={onAddressClick} />)
    await screen.getByRole('button', { name: ADDRESS_NAME }).click()
    expect(onAddressClick).toHaveBeenCalledTimes(1)
  })

  it('聚焦地址区域后按 Enter 触发 onAddressClick（原生 button 天生可聚焦、可键盘激活）', async () => {
    const onAddressClick = vi.fn()
    const screen = await render(<LocationBar onAddressClick={onAddressClick} />)
    ;(screen.getByRole('button', { name: ADDRESS_NAME }).element() as HTMLElement).focus()
    await userEvent.keyboard('{Enter}')
    expect(onAddressClick).toHaveBeenCalledTimes(1)
  })

  it('无障碍名称包含可见地址文案（WCAG 2.5.3 label-in-name）', async () => {
    const screen = await render(<LocationBar onAddressClick={() => {}} />)
    const name = screen.getByRole('button', { name: ADDRESS_NAME }).element().getAttribute('aria-label')
    // 不应该再有单独的 aria-label 覆盖；这里再次确认属性本身缺席，名称完全来自内容
    expect(name).toBeNull()
  })

  it('没有 onAddressClick 时地址区域不是按钮，也不能被聚焦', async () => {
    const screen = await render(<LocationBar />)
    await expect.element(screen.getByRole('button', { name: ADDRESS_NAME })).not.toBeInTheDocument()
    const icon = screen.container.querySelector('[data-ddmc-component="Icon"]') as HTMLElement
    const holder = icon.parentElement as HTMLElement
    holder.focus()
    expect(document.activeElement).not.toBe(holder)
  })

  it('点击消息图标触发 onMessageClick', async () => {
    const onMessageClick = vi.fn()
    const screen = await render(<LocationBar onMessageClick={onMessageClick} />)
    await screen.getByRole('button', { name: '消息' }).click()
    expect(onMessageClick).toHaveBeenCalledTimes(1)
  })

  it('没有 onMessageClick 时消息图标不是按钮', async () => {
    const screen = await render(<LocationBar />)
    await expect.element(screen.getByRole('button', { name: '消息' })).not.toBeInTheDocument()
  })

  it('福利中心装饰图形不可交互：aria-hidden，显式 focus() 后不会成为 activeElement', async () => {
    const screen = await render(<LocationBar onAddressClick={() => {}} onMessageClick={() => {}} />)
    const decoration = screen.container.querySelector('[aria-hidden]') as HTMLElement
    expect(decoration).toBeTruthy()
    decoration.focus()
    expect(document.activeElement).not.toBe(decoration)
  })

  it('触控热区：地址区域与消息图标的真实可交互元素都至少 44×44', async () => {
    const screen = await render(<LocationBar onAddressClick={() => {}} onMessageClick={() => {}} />)
    const addressRect = screen.getByRole('button', { name: ADDRESS_NAME }).element().getBoundingClientRect()
    expect(addressRect.height).toBeGreaterThanOrEqual(44)
    const messageRect = screen.getByRole('button', { name: '消息' }).element().getBoundingClientRect()
    expect(messageRect.width).toBeGreaterThanOrEqual(44)
    expect(messageRect.height).toBeGreaterThanOrEqual(44)
  })

  it('相邻可交互目标的触控热区没有重叠（地址区域 vs 消息图标）', async () => {
    const screen = await render(<LocationBar onAddressClick={() => {}} onMessageClick={() => {}} />)
    const addressRect = screen.getByRole('button', { name: ADDRESS_NAME }).element().getBoundingClientRect()
    const messageRect = screen.getByRole('button', { name: '消息' }).element().getBoundingClientRect()
    const overlap =
      addressRect.right > messageRect.left && messageRect.right > addressRect.left && addressRect.bottom > messageRect.top && messageRect.bottom > addressRect.top
    expect(overlap).toBe(false)
  })
})

const demoSets: Array<[string, Demo[]]> = [
  ['button', buttonDemos],
  ['pressable', pressableDemos],
  ['tag', tagDemos],
  ['title-tag', titleTagDemos],
  ['product-image-tag', productImageTagDemos],
  ['frenzy-price-tag', frenzyPriceTagDemos],
  ['price-text-tag', priceTextTagDemos],
  ['cell', cellDemos],
  ['nav-bar', navBarDemos],
  ['notice-bar', noticeBarDemos],
  ['notification', notificationDemos],
  ['status-bar', statusBarDemos],
  ['home-indicator', homeIndicatorDemos],
  ['icon', iconDemos],
  ['squircle', squircleDemos],
  ['badge', badgeDemos],
  ['cart-button', cartButtonDemos],
  ['quantity-control', quantityControlDemos],
  ['stepper', stepperDemos],
  ['select-button', selectButtonDemos],
  ['switch', switchDemos],
  ['tab-bar', tabBarDemos],
  ['location-bar', locationBarDemos],
]

// final-fix E3（架构方案 §5.5「每个示例自动截图」）：以前只截每个契约的第一个示例，现在遍历每个
// 契约的每一个示例——新增示例、以后新增契约都会自动被纳入截图基准，不需要再手动往数组里加一行。
// Icon、Squircle 之前完全没有基准图（不在旧的手写数组里），这里一并补上。
describe('组件示例截图基准（375 宽视口，每个契约的每个示例）', () => {
  for (const [kebabName, demos] of demoSets) {
    for (const demo of demos) {
      it(`${kebabName}：${demo.name}`, async () => {
        await page.viewport(375, 812)
        const screen = await render(<>{demo.render()}</>)
        await expect.element(screen.locator).toMatchScreenshot(`${kebabName}-${demo.name}`)
      })
    }
  }
})
