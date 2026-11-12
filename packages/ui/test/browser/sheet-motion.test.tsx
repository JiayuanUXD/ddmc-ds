import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { DeviceProvider, Sheet } from '../../src/index.js'

function Harness({ onClose = () => {} }: { onClose?: () => void }) {
  const [visible, setVisible] = useState(true)
  return <DeviceProvider><Sheet visible={visible} title="动效测试" height="max85" onClose={() => { onClose(); setVisible(false) }}><div>内容</div></Sheet></DeviceProvider>
}

/**
 * 等面板进入动画结束，并保证 useSheetMotion 已把「可接手手势」置位。
 *
 * 不能轮询 `playState === 'finished'`：playState 随时间轴实时计算，一过终点就是 finished；
 * 而 useSheetMotion 是在该动画的 `finished` Promise 回调里置位的，这个 Promise 要等到终点之后的
 * 下一次动画帧才 resolve。中间这一帧左右（机器越忙越长）发手势会被丢弃：onClose 不触发、
 * getAnimations().at(-1) 还是 500ms 的进入动画。Promise 回调按注册顺序执行，hook 先注册，
 * 所以这里 await 同一个 `finished`，返回时它的回调一定已经跑完。
 * 动画由 effect 创建，所以先等它出现：空列表上的 every() 恒为 true。
 */
async function settledPanel() {
  await expect.poll(() => document.querySelector('.ddmc-sheet-body')).not.toBeNull()
  const body = document.querySelector<HTMLElement>('.ddmc-sheet-body')!
  await expect.poll(() => body.getAnimations().length).toBeGreaterThan(0)
  await Promise.all(body.getAnimations().map((animation) => animation.finished))
  return body
}

function touch(target: Element, type: string, y: number, time: number) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperties(event, {
    touches: { value: type === 'touchend' || type === 'touchcancel' ? [] : [{ clientX: 100, clientY: y }] },
    timeStamp: { value: time },
  })
  target.dispatchEvent(event)
}

describe('Sheet 动效与手势', () => {
  it('滚动滑块宽 3px、#B3B3B3，高度按内容比例计算，底部位置正确', async () => {
    await render(<DeviceProvider><Sheet visible title="滚动条" height="max85" onClose={() => {}}><div style={{ height: 1600 }}>长内容</div></Sheet></DeviceProvider>)
    const body = await settledPanel()
    const content = body.querySelector<HTMLElement>('.ddmc-sheet-content')!
    const track = body.querySelector<HTMLElement>('.ddmc-sheet-scrollbar')!
    const thumb = body.querySelector<HTMLElement>('.ddmc-sheet-scrollbar-thumb')!
    await expect.poll(() => track.hidden).toBe(false)
    expect(thumb.getBoundingClientRect().width).toBe(3)
    expect(thumb.getBoundingClientRect().height).toBeCloseTo(track.clientHeight * content.clientHeight / content.scrollHeight, 0)
    expect(getComputedStyle(thumb).backgroundColor).toBe('rgb(179, 179, 179)')
    content.scrollTop = content.scrollHeight
    await expect.poll(() => Math.abs(thumb.getBoundingClientRect().bottom - track.getBoundingClientRect().bottom)).toBeLessThan(1)
  })

  it('快速关闭后重新打开会中断退出，最终保持展开', async () => {
    const view = (visible: boolean) => <DeviceProvider><Sheet visible={visible} title="快速开关" onClose={() => {}}>内容</Sheet></DeviceProvider>
    const screen = await render(view(true))
    await settledPanel()
    await screen.rerender(view(false))
    await screen.rerender(view(true))
    const body = await settledPanel()
    expect(getComputedStyle(body).visibility).toBe('visible')
    expect(getComputedStyle(body).translate.split(' ').every((part) => Number.parseFloat(part) === 0)).toBe(true)
  })

  it('系统要求减少动态效果时，直接到达最终状态', async () => {
    const original = window.matchMedia.bind(window)
    const spy = vi.spyOn(window, 'matchMedia').mockImplementation((query) => query === '(prefers-reduced-motion: reduce)' ? { ...original(query), matches: true } : original(query))
    try {
      await render(<Harness />)
      const body = await settledPanel()
      expect(body.getAnimations()[0]!.effect!.getTiming().duration).toBe(0)
        expect(getComputedStyle(body).translate.split(' ').every((part) => Number.parseFloat(part) === 0)).toBe(true)
    } finally { spy.mockRestore() }
  })

  it('面板与蒙层分别使用规范的进入/退出时间和曲线，退出完成前保留面板', async () => {
    const screen = await render(<Harness />)
    const body = document.querySelector<HTMLElement>('.ddmc-sheet-body')!
    await expect.poll(() => body.getAnimations().length).toBeGreaterThan(0)
    const enter = body.getAnimations()[0]!.effect!.getTiming()
    expect(enter.duration).toBe(500)
    expect(enter.easing).toBe('cubic-bezier(0.32, 0.72, 0, 1)')
    const mask = body.parentElement!.querySelector<HTMLElement>('.adm-mask')!
    expect(mask.getAnimations()[0]!.effect!.getTiming().duration).toBe(350)
    await settledPanel()
    await screen.getByRole('button', { name: '关闭' }).click()
    await expect.poll(() => body.getAnimations()[0]?.effect?.getTiming().duration).toBe(300)
    expect(mask.getAnimations()[0]!.effect!.getTiming().duration).toBe(150)
    expect(getComputedStyle(body).visibility).toBe('visible')
    await expect.poll(() => getComputedStyle(body).visibility).toBe('hidden')
  })

  it('下拉不足阈值以 240ms 临界阻尼回位；取消不关闭', async () => {
    const onClose = vi.fn()
    await render(<Harness onClose={onClose} />)
    const body = await settledPanel()
    const header = body.querySelector('.ddmc-sheet-header')!
    touch(header, 'touchstart', 100, 0)
    touch(header, 'touchmove', 180, 500)
    touch(header, 'touchend', 180, 600)
    expect(onClose).not.toHaveBeenCalled()
    expect(body.getAnimations().at(-1)!.effect!.getTiming().duration).toBe(240)
    await expect.poll(() => getComputedStyle(body).translate).toBe('0px')
    touch(header, 'touchstart', 100, 1000)
    touch(header, 'touchmove', 270, 1500)
    touch(header, 'touchcancel', 270, 1600)
    expect(onClose).not.toHaveBeenCalled()
  })

  it.each([{ distance: 151, elapsed: 1000 }, { distance: 40, elapsed: 40 }])('距离或速度达到阈值时关闭：$distance px / $elapsed ms', async ({ distance, elapsed }) => {
    const onClose = vi.fn()
    await render(<Harness onClose={onClose} />)
    const body = await settledPanel()
    const header = body.querySelector('.ddmc-sheet-header')!
    touch(header, 'touchstart', 100, 0)
    touch(header, 'touchmove', 100 + distance, elapsed)
    touch(header, 'touchend', 100 + distance, elapsed + 1)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('内容未滚到顶部时不接管下拉，回到顶部后才可关闭', async () => {
    const onClose = vi.fn()
    await render(<Harness onClose={onClose} />)
    const body = await settledPanel()
    const content = body.querySelector<HTMLElement>('.ddmc-sheet-content')!
    Object.defineProperty(content, 'scrollTop', { value: 80, writable: true })
    touch(content, 'touchstart', 100, 0)
    touch(content, 'touchmove', 300, 1000)
    touch(content, 'touchend', 300, 1001)
    expect(onClose).not.toHaveBeenCalled()
    content.scrollTop = 0
    touch(content, 'touchstart', 100, 2000)
    touch(content, 'touchmove', 251, 3000)
    touch(content, 'touchend', 251, 3001)
    expect(onClose).toHaveBeenCalledOnce()
  })
})
