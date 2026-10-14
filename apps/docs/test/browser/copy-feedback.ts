// 复制结果（已复制 / 复制失败）只保持 COPY_FEEDBACK_MS（1.5 秒，hooks/useCopy.ts）就自己回到初始文字。点击要走「浏览器 → Vitest → Playwright →
// 浏览器」一圈才回到用例里，执行机忙时这一圈加上断言去找按钮的时间会超过 1.5 秒：按钮已经变回去了，断言找不到「已复制」（2026-10-14 组件页
// 「复制浮层骨架（SheetTemplate）」实际出现过；用 Playwright 的 slowMo 把每次操作拖慢 1.6 秒即可稳定复现）。
//
// 要看这个短暂状态的用例，在点复制之前调用 holdCopyFeedback()：setTimeout 换成假时钟，复制结果一直停在那里；要看它回到初始状态，自己拨表
// （vi.advanceTimersByTime(COPY_FEEDBACK_MS)）。在页面加载完之后、点复制之前调用——加载过程里排下的定时器仍是真的（shouldClearNativeTimers：
// 假时钟期间清它们照样清得掉）；用例结束时换回真实时钟。
// 只换 setTimeout/clearTimeout：requestAnimationFrame、Promise 保持真实。假时钟开着时 expect.element/expect.poll 每重试一次会把假时钟拨快 50ms
// （Vitest 的实现），要重试 30 次都没等到才会被拨到回退；React 把「已复制」画出来的那次渲染排在这些重试之前，不会等不到。
import { onTestFinished, vi } from 'vitest'

export function holdCopyFeedback(): void {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldClearNativeTimers: true })
  onTestFinished(() => {
    vi.useRealTimers()
  })
}
