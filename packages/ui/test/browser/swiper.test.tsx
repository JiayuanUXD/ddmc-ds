// 独立文件（不放进 components.test.tsx，也不放进 overlays.test.tsx）：components.test.tsx 里的
// 20+ 个组件全部是自研组件，从未 import 过 antd-mobile；根因排查发现，antd-mobile 的 ESM 入口
// （node_modules/antd-mobile/es/index.js 第一行 `import './global'`）会无条件把
// es/global/global.css 挂到当前页面的 <head>，这份样式表里有 `body { font-family: var(
// --adm-font-family); font-size: var(--adm-font-size-main); color: var(--adm-color-text); }`——
// 一旦这个 <style> 被注入过一次，就会一直留在 components.test.tsx 那个共享的浏览器页面里
// （不会随组件卸载而移除），后续所有仍然依赖从 body 继承排版的断言都会受影响。实测：把 Swiper 的
// 契约示例接进 components.test.tsx 共用的那个"每个契约每个示例截图一次"循环（哪怕只加 2 个用例、
// 跟视觉/交互完全无关的两个 dummy it() 不会触发）后，该文件里一批完全不相关组件
// （badge/button/tag 等）的截图基准会随机测不准（量出来的高度比基准矮几像素——单独用 -t 过滤跑
// Swiper 或跑那几个"变矮"的组件时永远正常，只有整份文件一起跑、且文件里出现过 antd-mobile 组件时
// 才会出现）；moved 到独立文件后，components.test.tsx 完全不受影响。overlays.test.tsx 本来就是
// Sheet/Toast/Dialog/Menu 专属文件，同样会触发这个 global.css 副作用，但那个文件里没有"纯自研
// 组件"跟它混在一起，从未暴露过这个问题——Swiper 分独立文件是同一个道理，不是巧合。
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import type { CSSProperties } from 'react'
import { values } from '@ddmc-ds/tokens'
import { Swiper } from '../../src/swiper/Swiper.js'
import type { SwiperRef } from '../../src/swiper/Swiper.js'
import { swiperDemos } from '../../src/swiper/index.js'

// 参考机型（layout.screen；设计负责人 2026-09-30 决定 D-7 起为 390×844）：视口一律从设计变量取，不写死数字（守卫：tools/structure/test/device-viewport.test.ts）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

describe('Swiper 交互（task-13-rulings.md 13b 裁决 2）', () => {
  function slides(n: number) {
    return Array.from({ length: n }, (_, i) => <div key={i}>幻灯片{i + 1}</div>)
  }

  it('轮播容器语义：role=region + aria-roledescription=carousel + 无障碍名称', async () => {
    const screen = await render(<Swiper aria-label="首页头图轮播">{slides(3)}</Swiper>)
    const region = screen.getByRole('region', { name: '首页头图轮播' })
    await expect.element(region).toBeInTheDocument()
    expect(region.element().getAttribute('aria-roledescription')).toBe('carousel')
  })

  it('每张幻灯片语义：role=group + aria-roledescription=slide + "第 N 张，共 M 张"', async () => {
    const screen = await render(<Swiper aria-label="首页头图轮播">{slides(3)}</Swiper>)
    await expect.element(screen.getByRole('group', { name: '第 1 张，共 3 张' })).toBeInTheDocument()
    await expect.element(screen.getByRole('group', { name: '第 2 张，共 3 张' })).toBeInTheDocument()
    await expect.element(screen.getByRole('group', { name: '第 3 张，共 3 张' })).toBeInTheDocument()
    const groups = screen.container.querySelectorAll('[role="group"]')
    expect(groups.length).toBe(3)
    for (const g of groups) expect(g.getAttribute('aria-roledescription')).toBe('slide')
  })

  it('图片原生拖拽被阻止，让鼠标手势继续交给轮播处理', async () => {
    const screen = await render(
      <Swiper aria-label="可拖动轮播">
        <img alt="第一张" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10'/%3E" />
        <div>第二张</div>
      </Swiper>,
    )
    const event = new DragEvent('dragstart', { bubbles: true, cancelable: true })
    screen.getByRole('img', { name: '第一张' }).element().dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
  })

  it('只有 1 张幻灯片时不显示指示点', async () => {
    const screen = await render(<Swiper aria-label="商品主图">{slides(1)}</Swiper>)
    expect(screen.container.querySelectorAll('.adm-page-indicator-dot').length).toBe(0)
  })

  it('幻灯片内容没有固有宽高时也能撑满高度（role=group 包装层不能打断 antd 的 height:100% 百分比链路）', async () => {
    // antd-mobile 的 Swiper 默认 --height:auto，由 .adm-swiper-track/-track-inner/-slide/-item
    // 逐层 height:100% 向下传递、最终由内容自己的固有高度撑起来；调用方可以用 style 显式覆盖
    // --height 拿到一个确定的高度。这里给一个没有固有尺寸的纯色 div（不是 <img>），验证
    // Swiper 包装出的 role=group 节点没有在这条百分比链路中间断开——如果断开，无论外层
    // --height 设成多少，这个 div 都会因为拿不到可解析的百分比参照对象而塌缩成 0 高度。
    const screen = await render(
      <Swiper aria-label="首页头图轮播" style={{ '--height': '200px' } as CSSProperties}>
        <div className="h-full w-full" data-testid="plain-slide" />
      </Swiper>,
    )
    const rect = screen.getByTestId('plain-slide').element().getBoundingClientRect()
    expect(rect.height).toBeGreaterThan(190)
  })

  it('ref.swipeTo 编程式切换：触发 onIndexChange，指示点与当前幻灯片的 active 状态跟着变化', async () => {
    const onIndexChange = vi.fn()
    const swiperRef: { current: SwiperRef | null } = { current: null }
    const screen = await render(
      <Swiper ref={swiperRef} aria-label="首页头图轮播" onIndexChange={onIndexChange}>
        {slides(3)}
      </Swiper>,
    )

    swiperRef.current!.swipeTo(1)
    await expect.poll(() => onIndexChange.mock.calls.at(-1)?.[0]?.index).toBe(1)

    const dots = screen.container.querySelectorAll('.adm-page-indicator-dot')
    expect(dots.length).toBe(3)
    await expect.poll(() => Array.from(dots).indexOf(screen.container.querySelector('.adm-page-indicator-dot-active')!)).toBe(1)

    await expect
      .poll(() => screen.container.querySelector('.adm-swiper-slide-active [role="group"]')?.getAttribute('aria-label'))
      .toBe('第 2 张，共 3 张')
  })

  it('ref.swipeNext/swipePrev 依次切换', async () => {
    const onIndexChange = vi.fn()
    const swiperRef: { current: SwiperRef | null } = { current: null }
    await render(
      <Swiper ref={swiperRef} aria-label="首页头图轮播" onIndexChange={onIndexChange}>
        {slides(3)}
      </Swiper>,
    )
    // antd-mobile 的 swipeNext/swipePrev 靠读取当前弹簧动画的实时位置换算下一个目标索引（swiper.js
    // 的 swipeNext：Math.round(position.get() / 100) + 1）——弹簧从 0 过渡到 100 需要真实时间
    // （tension:200/friction:30 的 useSpring），紧接着连续调用两次会读到还没转到位的旧值，第二次
    // 算出的目标与第一次相同（变成静默的空操作，不会再触发 onIndexChange）。每次调用之间等弹簧
    // 落定，才是"连续调用两次 swipeNext 应该前进两格"这个断言在真实动画时序下的正确验证方式。
    async function waitForSettle() {
      await new Promise((resolve) => setTimeout(resolve, 400))
    }

    swiperRef.current!.swipeNext()
    await expect.poll(() => onIndexChange.mock.calls.at(-1)?.[0]?.index).toBe(1)
    await waitForSettle()
    swiperRef.current!.swipeNext()
    await expect.poll(() => onIndexChange.mock.calls.at(-1)?.[0]?.index).toBe(2)
    await waitForSettle()
    swiperRef.current!.swipePrev()
    await expect.poll(() => onIndexChange.mock.calls.at(-1)?.[0]?.index).toBe(1)
  })

  // 自动播放的两条用例用假时钟（只换 setTimeout/clearTimeout：antd-mobile 的自动播放就是一串 window.setTimeout，弹簧动画走的
  // requestAnimationFrame 保持真实）。原来用真实的 250ms 间隔：渲染完自动播放就开始计时，而悬停要经过「浏览器 → Vitest → Playwright → 浏览器」
  // 一圈才真正派发到页面上（空闲时约 40ms），执行机忙时这一圈超过 250ms，悬停生效之前已经翻了页（2026-10-14：expected '第 2 张，共 3 张'
  // to be '第 1 张，共 3 张'；本机制造负载时跑整个 ui 浏览器项目稳定复现）。换成假时钟后时间只在用例自己拨表时才走，悬停、聚焦花多久都不会翻页。
  // 间隔取得远大于等待的上限：假时钟开着时 expect.poll 每重试一次会把假时钟拨快一个轮询间隔（Vitest 的实现，默认 50ms），
  // 等 AUTOPLAY_WAIT.timeout 毫秒最多拨快这么多，到不了一个自动播放间隔，等待期间不会翻页。
  const AUTOPLAY_INTERVAL = 60_000
  const AUTOPLAY_WAIT = { timeout: 10_000 }
  function fakeAutoplayClock() {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    onTestFinished(() => {
      vi.useRealTimers()
    })
  }
  /** 自动播放排着下一张：antd-mobile 每翻一张就排一个 setTimeout，暂停时它的 effect 清理函数把这个定时器清掉，恢复时再排上 */
  const autoplayScheduled = () => vi.getTimerCount() > 0

  it('autoplay 开启时悬停轮播区域会暂停自动播放，移出后恢复（antd-mobile 本身不提供这项能力，由本组件补充，见 rules.md）', async () => {
    fakeAutoplayClock()
    const screen = await render(
      <Swiper aria-label="首页头图轮播" autoplay autoplayInterval={AUTOPLAY_INTERVAL}>
        {slides(3)}
      </Swiper>,
    )
    // 断言"当前 active 幻灯片是否变化"，而不是监听 onIndexChange：悬停/离开发生在挂载之后，
    // 直接观察真实渲染出的 .adm-swiper-slide-active 元素，是测量真实交互效果，不是测量回调是否被调用。
    const activeLabel = () => screen.container.querySelector('.adm-swiper-slide-active [role="group"]')?.getAttribute('aria-label')
    expect(activeLabel()).toBe('第 1 张，共 3 张')
    // 自动播放定时器由 antd-mobile 的 effect 安排，挂载完成不保证 effect 已经执行。
    await expect.poll(autoplayScheduled, { ...AUTOPLAY_WAIT, message: '前提：挂载后自动播放已经排上了下一张' }).toBe(true)

    const region = screen.getByRole('region', { name: '首页头图轮播' })
    await userEvent.hover(region)
    // 悬停在 React 重新渲染之后才生效（暂停 → antd-mobile 的 effect 清掉定时器）：等它真的清掉，再拨过三个间隔
    await expect.poll(autoplayScheduled, { ...AUTOPLAY_WAIT, message: '悬停后自动播放暂停（排着的下一张被清掉）' }).toBe(false)
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL * 3)
    expect(activeLabel(), '悬停期间过了三个间隔也不翻页').toBe('第 1 张，共 3 张')

    await userEvent.unhover(region)
    await expect.poll(autoplayScheduled, { ...AUTOPLAY_WAIT, message: '移出后自动播放恢复（重新排上下一张）' }).toBe(true)
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL)
    await expect.poll(activeLabel, AUTOPLAY_WAIT).toBe('第 2 张，共 3 张')
    // 显式卸载：autoplay 的定时器要等组件卸载时才会被 effect 的清理函数取消（antd-mobile 的
    // useEffect cleanup），而 vitest-browser-react 的自动清理发生在"下一个测试开始前"
    // （beforeEach(cleanup)），不是"这个测试结束时"——在换回真实时钟之前卸载，排着的下一张跟着清掉。
    await screen.unmount()
  })

  it('自动播放开启时，键盘焦点进入轮播区域内部也会暂停', async () => {
    fakeAutoplayClock()
    const screen = await render(
      <Swiper aria-label="首页头图轮播" autoplay autoplayInterval={AUTOPLAY_INTERVAL}>
        <button>幻灯片 1 内的按钮</button>
        {slides(2).slice(1)}
      </Swiper>,
    )
    const activeLabel = () => screen.container.querySelector('.adm-swiper-slide-active [role="group"]')?.getAttribute('aria-label')
    expect(activeLabel()).toBe('第 1 张，共 2 张')
    await expect.poll(autoplayScheduled, { ...AUTOPLAY_WAIT, message: '前提：挂载后自动播放已经排上了下一张' }).toBe(true)

    const button = screen.getByRole('button', { name: '幻灯片 1 内的按钮' }).element() as HTMLElement
    button.focus()
    await expect.poll(autoplayScheduled, { ...AUTOPLAY_WAIT, message: '焦点进入后自动播放暂停（排着的下一张被清掉）' }).toBe(false)
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL * 3)
    expect(activeLabel(), '焦点在里面时过了三个间隔也不翻页').toBe('第 1 张，共 2 张')

    button.blur()
    await expect.poll(autoplayScheduled, { ...AUTOPLAY_WAIT, message: '焦点离开后自动播放恢复（重新排上下一张）' }).toBe(true)
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL)
    await expect.poll(activeLabel, AUTOPLAY_WAIT).toBe('第 2 张，共 2 张')
    await screen.unmount()
  })
})

// final-fix E3（架构方案 §5.5「每个示例自动截图」）：Swiper 的契约示例截图基准放在这个独立文件里
// （不是 components.test.tsx 共用的那个循环），原因见文件顶部的注释。
describe('组件示例截图基准（参考机型视口（layout.screen），每个契约的每个示例）', () => {
  for (const demo of swiperDemos) {
    it(`swiper：${demo.name}`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      // Track E（final-review.md I7）：见 packages/ui/test/browser/components.test.tsx 同名
      // describe block 顶部注释——`lineHeight: 0` 消灭 container 与内联级 demo 根节点之间的
      // "支柱"，不用 flex（会拉伸没有显式宽度的子节点）。
      const screen = await render(<div style={{ lineHeight: 0 }}>{demo.render()}</div>)
      await expect.element(screen.locator).toMatchScreenshot(`swiper-${demo.name}`)
    })
  }
})

// 组件暗黑模式 D4（docs/superpowers/plans/2026-10-09-dark-mode.md D4）：同一个示例在暗黑模式下的截图基准，与浅色同一套结构——
// 同一视口（layout.screen）、同一取景（外层 lineHeight: 0 的 <div>，截 vitest-browser-react 的 container），只是这层 <div> 写
// data-theme="dark"（与页面根节点、设备容器写主题的做法相同）并铺上页面底（bg-page，夜间 #0C0C0C）。基准名在浅色名后加 -dark，
// 浅色基准一张不变。
describe('组件示例暗色截图基准（data-theme="dark"，参考机型视口（layout.screen），每个契约的每个示例）', () => {
  for (const demo of swiperDemos) {
    it(`swiper：${demo.name}（暗色）`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await render(
        <div data-theme="dark" className="bg-page" style={{ lineHeight: 0 }}>
          {demo.render()}
        </div>,
      )
      await expect.element(screen.locator).toMatchScreenshot(`swiper-${demo.name}-dark`)
    })
  }
})
