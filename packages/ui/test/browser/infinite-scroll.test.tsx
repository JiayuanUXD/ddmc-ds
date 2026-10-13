// 独立文件（不放进 components.test.tsx）：同 swiper.test.tsx 顶部注释——antd-mobile 的 ESM 入口
// 会给整个共享页面注入 es/global/global.css（覆盖 body 排版），一旦在 components.test.tsx 那个跑
// 300+ 个纯自研组件用例的共享页面上下文里出现过 antd-mobile 组件，会让该文件里一批完全不相关组件
// 的截图基准随机测不准，实测由 Swiper 复现、拆成独立文件后消失，这里直接沿用同一个结论，不重新验证。
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { values } from '@ddmc-ds/tokens'
import { InfiniteScroll } from '../../src/infinite-scroll/InfiniteScroll.js'
import { infiniteScrollContract, infiniteScrollDemos } from '../../src/infinite-scroll/index.js'

// 参考机型（layout.screen；设计负责人 2026-09-30 决定 D-7 起为 390×844）：视口一律从设计变量取，不写死数字（守卫：tools/structure/test/device-viewport.test.ts）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

/** 一个真实可滚动的容器（固定高度 + overflow-y:auto + 足够多的内容撑出滚动条），模拟设备容器内部
 * 页面自己的滚动区域（`packages/blocks/src/templates/secondary/index.tsx` 的
 * `overflow-x-hidden overflow-y-auto` 内容区同一种结构）——`InfiniteScroll` 放在内容末尾，不是
 * 包住内容，与 antd-mobile 自己的用法一致。 */
function ScrollHost({ hasMore, loadMore }: { hasMore: boolean; loadMore: () => Promise<void> }) {
  return (
    <div data-testid="scroll-container" style={{ height: 300, overflowY: 'auto' }}>
      {Array.from({ length: 50 }, (_, i) => (
        <div key={i} style={{ height: 40 }}>
          第 {i + 1} 行
        </div>
      ))}
      <InfiniteScroll hasMore={hasMore} loadMore={loadMore} />
    </div>
  )
}

describe('InfiniteScroll（无限滚动，task-13-rulings.md 13b 裁决 4）', () => {
  it('hasMore 为 true 时展示"加载中…"', async () => {
    await render(<InfiniteScroll hasMore loadMore={() => new Promise(() => {})} />)
    await expect.element(page.getByText('加载中…')).toBeInTheDocument()
  })

  it('hasMore 为 false 时展示"没有更多了"', async () => {
    await render(<InfiniteScroll hasMore={false} loadMore={() => new Promise(() => {})} />)
    await expect.element(page.getByText('没有更多了')).toBeInTheDocument()
  })

  it('观测标记直接落在 antd 渲染的真实 DOM 上（antd 自己会转发 data-*，不需要占位元素）', async () => {
    const screen = await render(<InfiniteScroll hasMore loadMore={() => new Promise(() => {})} />)
    const marker = screen.container.querySelector(`[data-ddmc-component="${infiniteScrollContract.name}"]`)
    expect(marker).not.toBeNull()
    expect(marker!.getAttribute('data-ddmc-version')).toBe(infiniteScrollContract.version)
  })

  it('滚动到"设备容器内部"这个滚动容器接近底部时触发 loadMore（不是靠 window 滚动）', async () => {
    const loadMore = vi.fn(() => new Promise<void>(() => {}))
    const screen = await render(<ScrollHost hasMore loadMore={loadMore} />)
    const container = screen.getByTestId('scroll-container').element()

    // 先证明"不是靠 window"：只在 window 上派发滚动事件，容器本身没有真的滚动，loadMore 不应该被调用
    // （antd-mobile 的 getScrollParent 会在 DOM 树上一路向上找到这个 overflow-y:auto 的容器就停下，
    // 根本不会给 window 注册滚动监听）。
    window.dispatchEvent(new Event('scroll'))
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(loadMore).not.toHaveBeenCalled()

    // 再滚动这个容器本身到底部，loadMore 应该被调用
    container.scrollTop = container.scrollHeight
    await expect.poll(() => loadMore.mock.calls.length).toBeGreaterThan(0)
  })

  it('loadMore 失败（reject）时展示失败文案与重试按钮，点击重试后重新调用 loadMore（Task 13b 复审：已交付的失败分支必须有测试）', async () => {
    const loadMore = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error('network'))
      .mockImplementation(() => new Promise<void>(() => {}))
    const screen = await render(<ScrollHost hasMore loadMore={loadMore} />)
    const container = screen.getByTestId('scroll-container').element()

    container.scrollTop = container.scrollHeight
    await expect.poll(() => loadMore.mock.calls.length).toBe(1)
    await expect.element(page.getByText('加载失败')).toBeInTheDocument()

    await screen.getByRole('button', { name: '重新加载' }).click()
    await expect.poll(() => loadMore.mock.calls.length).toBe(2)
  })

  it('hasMore 为 false 时，滚动到容器底部也不会触发 loadMore', async () => {
    const loadMore = vi.fn(() => new Promise<void>(() => {}))
    const screen = await render(<ScrollHost hasMore={false} loadMore={loadMore} />)
    const container = screen.getByTestId('scroll-container').element()

    container.scrollTop = container.scrollHeight
    await new Promise((resolve) => setTimeout(resolve, 200))

    expect(loadMore).not.toHaveBeenCalled()
    await expect.element(page.getByText('没有更多了')).toBeInTheDocument()
  })

  it('loadMore 完成（resolve）后，hasMore 变为 false 时文案从"加载中…"切换为"没有更多了"', async () => {
    let resolveLoad: (() => void) | undefined
    const loadMore = vi.fn(() => new Promise<void>((resolve) => (resolveLoad = resolve)))
    function Host() {
      // 用一个真正会触发一次加载、再切换 hasMore 的宿主，模拟"加载完最后一页"这个真实流程
      const [hasMore, setHasMore] = useState(true)
      const handleLoadMore = async () => {
        await loadMore()
        setHasMore(false)
      }
      return <ScrollHost hasMore={hasMore} loadMore={handleLoadMore} />
    }
    const screen = await render(<Host />)
    const container = screen.getByTestId('scroll-container').element()

    await expect.element(page.getByText('加载中…')).toBeInTheDocument()
    container.scrollTop = container.scrollHeight
    await expect.poll(() => loadMore.mock.calls.length).toBeGreaterThan(0)

    resolveLoad?.()
    await expect.element(page.getByText('没有更多了')).toBeInTheDocument()
  })
})

// final-fix E3（架构方案 §5.5「每个示例自动截图」）：InfiniteScroll 的两个示例都是纯 hasMore 驱动的
// 同步文案，不涉及任何异步/滚动触发，截图是确定的（见 infinite-scroll.demos.tsx 顶部注释）。
describe('组件示例截图基准（参考机型视口（layout.screen），每个契约的每个示例）', () => {
  for (const demo of infiniteScrollDemos) {
    it(`infinite-scroll：${demo.name}`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      // Track E（final-review.md I7）：见 packages/ui/test/browser/components.test.tsx 同名
      // describe block 顶部注释。
      const screen = await render(<div style={{ lineHeight: 0 }}>{demo.render()}</div>)
      await expect.element(screen.locator).toMatchScreenshot(`infinite-scroll-${demo.name}`)
    })
  }
})

// 组件暗黑模式 D4（docs/superpowers/plans/2026-10-09-dark-mode.md D4）：同一个示例在暗黑模式下的截图基准，与浅色同一套结构——
// 同一视口（layout.screen）、同一取景（外层 lineHeight: 0 的 <div>，截 vitest-browser-react 的 container），只是这层 <div> 写
// data-theme="dark"（与页面根节点、设备容器写主题的做法相同）并铺上页面底（bg-page，夜间 #0C0C0C）。基准名在浅色名后加 -dark，
// 浅色基准一张不变。
describe('组件示例暗色截图基准（data-theme="dark"，参考机型视口（layout.screen），每个契约的每个示例）', () => {
  for (const demo of infiniteScrollDemos) {
    it(`infinite-scroll：${demo.name}（暗色）`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await render(
        <div data-theme="dark" className="bg-page" style={{ lineHeight: 0 }}>
          {demo.render()}
        </div>,
      )
      await expect.element(screen.locator).toMatchScreenshot(`infinite-scroll-${demo.name}-dark`)
    })
  }
})
