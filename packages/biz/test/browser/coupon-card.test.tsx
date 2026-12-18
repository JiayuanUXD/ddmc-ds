import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { DeviceProvider } from '@ddmc-ds/ui'
import { CouponAmount } from '../../src/coupon-card/CouponAmount.js'
import { CouponCard } from '../../src/coupon-card/CouponCard.js'
import inactiveMemberBadge from '../../src/coupon-card/assets/member-inactive.svg'
import { demos } from '../../src/coupon-card/coupon-card.demos.js'
const base = { amount: '7', threshold: '满 109 元使用', title: '这是优惠券名称', expiry: '有效期至 2026-12-31 23:59' }

describe('优惠券整理', () => {
  it.each(demos)('$name：券本体保持浅色，页面背景独立切换主题', async demo => {
    const screen = await render(<div className="flex flex-col gap-12">
      {(['light', 'dark'] as const).map(theme => <div key={theme} data-testid={'page-' + theme} data-theme={theme} className="bg-page">{demo.render()}</div>)}
    </div>)
    const lightPage = screen.container.querySelector<HTMLElement>('[data-testid="page-light"]')!
    const darkPage = screen.container.querySelector<HTMLElement>('[data-testid="page-dark"]')!
    expect(getComputedStyle(darkPage).backgroundColor).not.toBe(getComputedStyle(lightPage).backgroundColor)
    const colors = (page: HTMLElement) => {
      const card = page.querySelector<HTMLElement>('[data-ddmc-component="CouponCard"]')!
      return [card, ...card.querySelectorAll<HTMLElement>('*')].map(element => {
        const style = getComputedStyle(element)
        return [style.color, style.backgroundColor, style.backgroundImage, style.borderColor, style.boxShadow]
      })
    }
    expect(colors(darkPage)).toEqual(colors(lightPage))
    expect(getComputedStyle(darkPage.querySelector('[data-part="coupon-body"]')!).backgroundColor).toBe('rgb(255, 255, 255)')
  })
  it.each(['member-use', 'member-expanded'])('%s：会员券详情可展开和收起', async name => {
    const screen = await render(demos.find(demo => demo.name === name)!.render())
    if (name === 'member-use') expect(screen.container.querySelector('[data-part="coupon-body"]')!.getBoundingClientRect().height).toBe(99)
    await screen.getByRole('button', { name: '限指定商品可用', exact: true }).click()
    const details = screen.getByText('限指定商品可用；有效期、门槛和适用商品以券面及结算页提示为准。', { exact: true })
    await expect.element(details).toBeVisible()
    await screen.getByRole('button', { name: '详细信息', exact: true }).click()
    await expect.element(details).not.toBeInTheDocument()
  })
  it('范围支持鼠标与键盘展开收起，按钮分别触发', async () => {
    const press = vi.fn(), change = vi.fn()
    const screen = await render(<DeviceProvider size="content"><div className="px-9 py-24"><CouponCard {...base} scope="全场通用" scopeDetails="限指定商品，不可叠加" onScopeChange={change} onButtonPress={press} /></div></DeviceProvider>)
    const action = screen.container.querySelector<HTMLButtonElement>('[data-part="coupon-action"] button')!
    const scope = screen.container.querySelector<HTMLElement>('[data-part="coupon-scope"]')!
    expect(action.dataset.ddmcComponent).toBe('Button')
    const actionRect = action.getBoundingClientRect()
    const scopeRect = scope.getBoundingClientRect()
    expect(actionRect.height).toBe(26)
    // 44px 热区的上下边缘均可点到券操作，且不与下方范围行重叠。
    for (const delta of [-21, 21]) {
      const hit = action.ownerDocument.elementFromPoint(actionRect.x + actionRect.width / 2, actionRect.y + actionRect.height / 2 + delta)
      expect(action.contains(hit)).toBe(true)
    }
    const body = screen.container.querySelector<HTMLElement>('[data-part="coupon-body"]')!.getBoundingClientRect()
    expect(body.height).toBe(99)
    expect(Math.abs(actionRect.y + actionRect.height / 2 - (body.y + body.height / 2))).toBeLessThanOrEqual(1)
    expect(actionRect.y + actionRect.height / 2 + 22).toBeLessThanOrEqual(scopeRect.y)
    for (const hitArea of scope.querySelectorAll<HTMLElement>('[data-part^="coupon-scope-hit-"]')) {
      const rect = hitArea.getBoundingClientRect()
      expect(rect.height).toBe(44)
      expect(rect.width).toBeGreaterThanOrEqual(44)
      for (const delta of [-21, 21]) {
        expect(scope.contains(scope.ownerDocument.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2 + delta))).toBe(true)
      }
    }
    await screen.getByRole('button', { name: '全场通用' }).click()
    await expect.element(screen.getByText('限指定商品，不可叠加')).toBeVisible()
    expect(change).toHaveBeenLastCalledWith({ expanded: true })
    await userEvent.keyboard('{Enter}')
    await expect.element(screen.getByText('限指定商品，不可叠加')).not.toBeInTheDocument()
    await screen.getByRole('button', { name: '去使用' }).click()
    expect(press).toHaveBeenCalledOnce()
  })
  it('内联详情只发一次状态事件；新版提单范围可展开收起', async () => {
    const change = vi.fn(), press = vi.fn()
    const screen = await render(<DeviceProvider size="content"><div className="p-24"><CouponCard {...base} scope="全场通用" scopeDetails="适用范围详情" onScopeChange={change} onScopePress={press} /></div></DeviceProvider>)
    await screen.getByRole('button', { name: '全场通用' }).click()
    expect(change).toHaveBeenCalledOnce()
    expect(press).not.toHaveBeenCalled()
    await screen.unmount()
    const checkout = await render(<CouponCard {...base} scene="checkout" scope="全场通用" scopeDetails="适用范围详情" defaultScopeExpanded onScopeChange={vi.fn()} stackable />)
    await expect.element(checkout.getByText('适用范围详情')).toBeVisible()
    await checkout.getByRole('button', { name: '详细信息', exact: true }).click()
    await expect.element(checkout.getByText('适用范围详情')).not.toBeInTheDocument()
    await expect.element(checkout.getByText('可叠加')).toBeVisible()
  })
  it.each((['regular', 'member'] as const).flatMap(type => (['reduction', 'discount', 'gift', 'delivery', 'exchange', 'packaging', 'hidden'] as const).map(kind => ({ type, kind }))))('提单 $type / $kind 的选中图标统一使用绿色', async ({ type, kind }) => {
    const screen = await render(<DeviceProvider size="content"><div className="p-24"><CouponCard {...base} type={type} kind={kind} scene="checkout" selected onSelect={vi.fn()} /></div></DeviceProvider>)
    const checkbox = screen.getByRole('checkbox').element()
    const mark = checkbox.querySelector<HTMLElement>('[aria-hidden]')!
    const image = mark.querySelector<HTMLImageElement>('img')!
    await vi.waitFor(() => expect(image.complete && image.naturalWidth > 0).toBe(true))
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 24
    const context = canvas.getContext('2d')!
    context.drawImage(image, 0, 0)
    expect([...context.getImageData(6, 12, 1, 1).data]).toEqual([0, 183, 64, 255])
    await expect.element(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true')
  })
  it('新版提单保留红金券面，展示支付标签、折角和独立不可用原因', async () => {
    const screen = await render(<DeviceProvider size="content"><div className="px-9 pb-24"><CouponCard {...base} scene="checkout" scope="全场通用" paymentLabel="支付宝代金券" bestOffer selected onSelect={vi.fn()} /></div></DeviceProvider>)
    expect(screen.container.querySelector('[data-part="coupon-body"]')!.getBoundingClientRect().height).toBe(125)
    expect(screen.container.querySelector('[data-ddmc-component="Tag"]')!.getBoundingClientRect().height).toBe(20)
    const value = screen.container.querySelector<HTMLElement>('[data-part="coupon-value"]')!
    expect(getComputedStyle(value).color).toBe('rgb(255, 49, 51)')
    const corners = screen.container.querySelectorAll<HTMLImageElement>('[data-part="coupon-best-offer"] img')
    expect(corners).toHaveLength(2)
    for (const [index, image] of [...corners].entries()) {
      await vi.waitFor(() => expect(image.complete && image.naturalWidth > 0).toBe(true))
      expect(image.getBoundingClientRect().width).toBe(index === 0 ? 9 : 12)
      expect(image.getBoundingClientRect().height).toBe(index === 0 ? 26 : 20)
    }
    await expect.element(screen.getByText('本单最优')).toBeVisible()
    await screen.unmount()
    const unavailable = await render(<DeviceProvider size="content"><div className="px-9 pb-24"><CouponCard {...base} type="member" memberBadge scene="checkout" scope="全场通用" unavailableReason="没有指定商品" /></div></DeviceProvider>)
    const reason = unavailable.container.querySelector('[data-part="coupon-unavailable-reason"]')!
    const body = unavailable.container.querySelector('[data-part="coupon-body"]')!
    expect(body.contains(reason)).toBe(false)
    expect(getComputedStyle(unavailable.container.querySelector('[data-part="coupon-value"]')!).color).toBe('rgb(179, 179, 179)')
    expect(reason.getBoundingClientRect().top).toBe(body.getBoundingClientRect().bottom)
    await expect.element(unavailable.getByRole('checkbox')).not.toBeInTheDocument()
    const badge = unavailable.container.querySelector<HTMLImageElement>('img[alt="绿卡"]')!
    await vi.waitFor(() => expect(badge.complete && badge.naturalWidth > 0).toBe(true))
    expect(badge.getAttribute('src')).toBe(inactiveMemberBadge)
  })
  it.each(['default', 'large'] as const)('待膨胀券%s：按钮间距按稿6px，各自44px热区互不遮挡', async textSize => {
    const expand = vi.fn(), use = vi.fn(), scope = vi.fn()
    const screen = await render(<DeviceProvider size="content"><div className="p-24"><CouponCard {...base} type="member" textSize={textSize} button="expand" scope="全场通用" scopeDetails="膨胀券详情" onButtonPress={expand} onUsePress={use} onScopeChange={scope} /></div></DeviceProvider>)
    const buttons = screen.container.querySelectorAll<HTMLButtonElement>('[data-part="coupon-actions"] button')
    expect([...buttons].map(button => button.textContent?.trim())).toEqual(['立即膨胀', '去使用'])
    const top = buttons[0]!.getBoundingClientRect(), bottom = buttons[1]!.getBoundingClientRect()
    const body = screen.container.querySelector('[data-part="coupon-body"]')!.getBoundingClientRect()
    const height = textSize === 'large' ? 28 : 26
    expect(top.height).toBe(height)
    expect(bottom.height).toBe(height)
    expect(bottom.top - top.bottom).toBe(6)
    expect((top.top + bottom.bottom) / 2).toBe(body.top + body.height / 2)
    if (textSize === 'default') {
      expect(top.width).toBeGreaterThanOrEqual(69)
      expect(top.width).toBeLessThan(71)
      expect(bottom.width).toBe(top.width)
    }
    for (const [index, button] of [...buttons].entries()) {
      expect(button.dataset.ddmcComponent).toBe('Button')
      const rect = button.getBoundingClientRect()
      const hitTop = index === 0 ? rect.bottom - 44 : rect.top
      for (const y of [hitTop + 1, hitTop + 43]) expect(button.contains(document.elementFromPoint(rect.x + rect.width / 2, y))).toBe(true)
    }
    // 6px可见间隙保持中性，不让下按钮的热区盖住上按钮。
    const between = document.elementFromPoint(top.x + top.width / 2, top.bottom + 3)
    expect([...buttons].some(button => button.contains(between))).toBe(false)
    await screen.getByRole('button', { name: '去使用' }).click()
    expect(use).toHaveBeenCalledOnce()
    expect(expand).not.toHaveBeenCalled()
    const scopeRow = screen.container.querySelector<HTMLElement>('[data-part="coupon-scope"]')!
    const scopeRect = scopeRow.getBoundingClientRect()
    expect(scopeRow.contains(document.elementFromPoint(scopeRect.right - 6, scopeRect.top + scopeRect.height / 2))).toBe(true)
    await userEvent.click(scopeRow.lastElementChild!)
    expect(scope).toHaveBeenCalledWith({ expanded: true })
    await screen.getByRole('button', { name: '立即膨胀' }).click()
    expect(expand).toHaveBeenCalledOnce()
    expect(use).toHaveBeenCalledOnce()
  })
  it.each(['member-expand', 'used', 'expired', 'voided'])('%s：虚线贯穿右侧，状态戳背景透明', async name => {
    const screen = await render(demos.find(d => d.name === name)!.render())
    const content = screen.container.querySelector('[data-part="coupon-content"]')!.getBoundingClientRect()
    const line = screen.container.querySelector('[data-part="coupon-scope-divider"]')!.getBoundingClientRect()
    expect(line.left - content.left).toBe(9)
    expect(content.right - line.right).toBe(9)
    if (name !== 'member-expand') {
      const image = screen.container.querySelector<HTMLImageElement>('[data-part="coupon-control"] img')!
      await vi.waitFor(() => expect(image.complete && image.naturalWidth > 0).toBe(true))
      expect(image.naturalWidth).toBe(144)
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 144
      const ctx = canvas.getContext('2d')!; ctx.drawImage(image, 0, 0)
      expect(ctx.getImageData(0, 0, 1, 1).data[3]).toBe(0)
      expect(ctx.getImageData(72, 100, 1, 1).data[3]).toBe(0)
      expect([...ctx.getImageData(0, 0, 144, 144).data].filter((_, index) => index % 4 === 3).some(alpha => alpha > 0)).toBe(true)
    }
  })
  it('待膨胀示例直接使用不膨胀，膨胀成功后保留去使用', async () => {
    const screen = await render(demos.find(d => d.name === 'member-expand')!.render())
    await screen.getByRole('button', { name: '去使用' }).click()
    await expect.element(screen.getByText('适用商品', { exact: true })).toBeVisible()
    await expect.element(screen.getByRole('button', { name: '立即膨胀' })).toBeVisible()
    expect(screen.container.querySelector('img[alt="已膨胀"]')).toBeNull()
    await screen.getByRole('button', { name: '立即膨胀' }).click()
    await expect.element(screen.getByRole('button', { name: '立即膨胀' })).not.toBeInTheDocument()
    await expect.element(screen.getByRole('button', { name: '去使用' })).toBeVisible()
    expect(screen.container.querySelector('img[alt="已膨胀"]')).not.toBeNull()
  })
  it('领取示例会变为去使用，去使用显示商品', async () => {
    const screen = await render(demos.find(d => d.name === 'regular-claim')!.render())
    await screen.getByRole('button', { name: '立即领取' }).click()
    await screen.getByRole('button', { name: '去使用' }).click()
    await expect.element(screen.getByText('适用商品', { exact: true })).toBeVisible()
  })
  it('提单使用checkbox语义，键盘切换；不可用券无操作', async () => {
    const screen = await render(demos.find(d => d.name === 'checkout')!.render())
    const checkbox = screen.getByRole('checkbox')
    await expect.element(checkbox).toHaveAttribute('aria-checked', 'true')
    await checkbox.click()
    await expect.element(checkbox).toHaveAttribute('aria-checked', 'false')
    await userEvent.keyboard(' ')
    await expect.element(checkbox).toHaveAttribute('aria-checked', 'true')
    await screen.unmount()
    const unavailable = await render(<CouponCard {...base} scene="checkout" unavailableReason="此券仅限指定时段可用" onSelect={vi.fn()} onButtonPress={vi.fn()} />)
    await expect.element(unavailable.getByRole('checkbox')).not.toBeInTheDocument()
    await expect.element(unavailable.getByRole('button')).not.toBeInTheDocument()
  })
  it.each((['regular', 'member'] as const).flatMap(type => [false, true].map(stackable => ({ type, stackable }))))('$type 数量与可叠加角标使用对应配色，多张保留9px叠层', async ({ type, stackable }) => {
    const screen = await render(<DeviceProvider size="content"><CouponCard {...base} type={type} count={stackable ? undefined : 6} stackable={stackable} /></DeviceProvider>)
    const corner = screen.container.querySelector<HTMLElement>('[data-part="coupon-corner"]')!
    expect(corner.textContent).toBe(stackable ? '可叠加' : '6 张')
    expect(getComputedStyle(corner).color).toBe(type === 'member' ? 'rgb(149, 89, 49)' : 'rgb(255, 49, 51)')
    if (type === 'member') { expect(getComputedStyle(corner).backgroundImage).toBe('none'); expect(getComputedStyle(corner).backgroundColor).toBe('rgb(255, 249, 232)') }
    else expect(getComputedStyle(corner).backgroundColor).not.toBe('rgba(0, 0, 0, 0)')
    const stack = screen.container.querySelector('[data-part="coupon-stack"]')
    if (stackable) expect(stack).toBeNull()
    else expect(stack!.getBoundingClientRect().height).toBe(9)
  })
  it.each([['100', 36], ['999', 36], ['1000', 36], ['8888', 36], ['10000', 32], ['88888', 28]] as const)('金额%s按实际宽度选%s档，不按位数缩小', async (amount, size) => {
    const screen = await render(<DeviceProvider size="content"><CouponCard {...base} amount={amount} /></DeviceProvider>)
    await document.fonts.ready
    const number = screen.container.querySelector<HTMLElement>('[data-part="coupon-amount-number"]')!
    await vi.waitFor(() => expect(getComputedStyle(number).fontSize).toBe(size + 'px'))
    const row = screen.container.querySelector('[data-part="coupon-amount-row"]')!.getBoundingClientRect()
    const available = screen.container.querySelector('[data-part="coupon-amount"]')!.getBoundingClientRect()
    expect(row.width).toBeLessThanOrEqual(available.width)
    expect(number.textContent).toBe(amount)
  })
  it('金额随容器宽度和内容变化重新选档，变宽后恢复36', async () => {
    const screen = await render(<div style={{ width: 84, paddingInline: 9 }}><CouponAmount amount="8888" kind="reduction" /></div>)
    await document.fonts.ready
    const number = screen.container.querySelector<HTMLElement>('[data-part="coupon-amount-number"]')!
    const host = screen.container.firstElementChild as HTMLElement
    await vi.waitFor(() => expect(getComputedStyle(number).fontSize).toBe('28px'))
    host.style.width = '110px'
    await vi.waitFor(() => expect(getComputedStyle(number).fontSize).toBe('36px'))
    host.style.width = '84px'
    await vi.waitFor(() => expect(getComputedStyle(number).fontSize).toBe('28px'))
    await screen.rerender(<div style={{ width: 84, paddingInline: 9 }}><CouponAmount amount="1000" kind="reduction" /></div>)
    await vi.waitFor(() => expect(getComputedStyle(number).fontSize).toBe('32px'))
  })
  it.each(['standard', 'popup', 'checkout'] as const)('%s长标题完整换行，券身随内容增高', async scene => {
    const title = '指定品牌精选商品专享优惠券及使用范围说明，较长标题继续完整显示'
    const screen = await render(<DeviceProvider size="content"><div style={{ width: 390 }}><CouponCard {...base} scene={scene} amount="100" title={title} /></div></DeviceProvider>)
    const el = screen.container.querySelector<HTMLElement>('[data-part="coupon-title"]')!
    expect(el.textContent).toBe(title)
    expect(el.getBoundingClientRect().height).toBeGreaterThan(parseFloat(getComputedStyle(el).lineHeight))
    expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth)
    expect(getComputedStyle(el).textOverflow).not.toBe('ellipsis')
  })
  it.each(['light', 'dark'] as const)('%s：全部示例本地素材完整，内容不横向溢出', async theme => {
    for (const demo of demos) {
      const screen = await render(<div data-theme={theme}>{demo.render()}</div>)
      await document.fonts.ready
      const root = screen.container.querySelector<HTMLElement>('[data-ddmc-component="CouponCard"]')!
      const device = root.closest<HTMLElement>('[data-ddmc-device]')!
      expect(device.scrollWidth, demo.name).toBeLessThanOrEqual(device.clientWidth + 1)
      for (const image of root.querySelectorAll('img')) {
        await vi.waitFor(() => expect(image.complete && image.naturalWidth > 0, `${demo.name}: ${image.src}`).toBe(true))
        expect(image.src).not.toContain('figma.com')
        expect(image.getBoundingClientRect().width).toBeGreaterThan(0)
      }
      await screen.unmount()
    }
  })
})
