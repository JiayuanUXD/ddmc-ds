// 锚点深链接（方案 Review Focus 2）：路由的 hash 指向的元素往往在按需加载的正文里，要等它出现（或者它的 id 补上）
// 再滚过去；最多等 HASH_WAIT_MS，超时就放弃（不报错，停在页面顶部）。再次导航到同一个地址（路径、锚点都没变，
// 比如在 ⌘K 里又选了同一个变量）也要重新滚过去，所以按 location.key 触发。
// 换页（路径变了）时先回到顶部：整页随窗口滚动、左侧目录吸顶，用户常在页面中段点目录里的另一项，不重置的话新页面
// 会停在旧页面的滚动位置上；带锚点的换页在这之后再滚到锚点。前进/后退（POP）不动，滚动位置留给浏览器还原。
//
// 目标出现之后版面还会变（跟进计划 F4，根治 component-page.test.tsx「后退到 #tokens」的偶发失败）：本页目录（≥ 1280）要等一帧才
// 出现，出现后把正文挤窄、上面的小节折行变高，目标被推下去几百像素；按需加载的内容后到也一样。浏览器的滚动锚定通常会补回来，但不保证
// （F2 报告 §10-1 量到过没补的那一次）。所以滚到目标之后继续「钉住」它：目标在文档里的位置变了（或页面高度变了）就重新定位一次，
// 直到用户自己动手——滚轮、触摸、按键、按下鼠标，或者别的代码把页面滚走了（目标在文档里没动、在视口里却动了）——就松开，不再拉回。
// 地址变了（换页、再点一次目录）由下一次 effect 重新开始。
// 钉住有上限（F4 评审 Minor 2）：① 窗口失去焦点（blur）就松开——焦点进了组件预览 iframe 时，iframe 里的输入不会冒泡到外层窗口，
// 上面那些输入事件接不到，用户在 iframe 里操作、iframe 变高也不该把页面拉回目标；切到别的窗口同理。② 版面连续 PIN_SETTLE_MS 没有
// 让目标挪位置就松开，不再一直挂着整棵 body 的 MutationObserver、ResizeObserver（页面里有持续变化的内容时会每帧量一次版面）。
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router'

const HASH_WAIT_MS = 5000
/** 目标定位以后，版面连续这么久（毫秒）没有让它挪位置就松开。取 3 秒：要等的是本页目录出现（下一帧）与按需内容后到——浏览器测试里
 * 按需加载最慢的总览页缩略图实测 2 秒多（test/browser/lazy-wait.ts），3 秒盖得住它又不至于长时间挂着观察器；之后再有的版面变化
 * 交给浏览器自己的滚动锚定。这是行为时长，不是样式数值，所以写成常量、不登记设计变量 */
export const PIN_SETTLE_MS = 3000
/** 位置比较的容差（像素）：小数像素的取整误差不算「动了」 */
const EPSILON = 1
/** 这些输入说明用户自己在操作页面（滚轮、触摸、按键、按下鼠标）：锚点不再钉住目标 */
const USER_INPUT_EVENTS = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const

/** hash 里的中文等字符会被百分号编码，取 id 前要解码；手写的地址里可能有孤立的「%」，解码会抛
 * URIError——在 effect 里抛出会让整棵树卸载，所以解不开就按原文当 id 用（找不到元素，照常超时放弃）。 */
function hashToId(hash: string): string {
  const raw = hash.slice(1)
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

export function useHashScroll(): void {
  const { pathname, hash, key } = useLocation()
  const navigationType = useNavigationType()
  const previousPathname = useRef(pathname)

  // 回到顶部用 layout effect：在浏览器绘制新页面之前就完成，不会有一帧停在旧页面的滚动位置上（router 用
  // startTransition 提交，passive effect 可能在绘制之后才执行）。layout effect 总是先于 passive effect，
  // 所以下面带锚点的滚动一定发生在回到顶部之后，顺序不会反。首次挂载不动（刷新页面时浏览器自己会还原滚动位置）。
  useLayoutEffect(() => {
    if (previousPathname.current === pathname) return
    previousPathname.current = pathname
    if (navigationType !== 'POP') window.scrollTo(0, 0)
  }, [pathname, navigationType])

  useEffect(() => {
    if (!hash) return
    const id = hashToId(hash)
    let released = false
    let frame = 0
    /** 上一次定位之后：目标在视口里的顶边、在文档里的位置、页面高度 */
    let placed: { top: number; documentTop: number; scrollHeight: number } | undefined

    const measure = (target: HTMLElement) => {
      const top = target.getBoundingClientRect().top
      return { top, documentTop: top + window.scrollY, scrollHeight: document.documentElement.scrollHeight }
    }
    let settleTimer = 0
    const place = (target: HTMLElement) => {
      target.scrollIntoView({ block: 'start' })
      placed = measure(target)
      // 每定位一次就重新计时：版面连续 PIN_SETTLE_MS 没有再让目标挪位置，就松开
      window.clearTimeout(settleTimer)
      settleTimer = window.setTimeout(release, PIN_SETTLE_MS)
    }
    /** DOM 或尺寸变了：目标第一次出现就滚过去；已经定位过的，目标在文档里挪了位置或页面高度变了就重新定位 */
    const check = () => {
      frame = 0
      if (released) return
      const target = document.getElementById(id)
      if (!target) return
      if (!placed) return place(target)
      const now = measure(target)
      if (Math.abs(now.documentTop - placed.documentTop) > EPSILON || now.scrollHeight !== placed.scrollHeight) place(target)
    }
    const scheduleCheck = () => {
      if (!frame) frame = requestAnimationFrame(check)
    }
    /** 有滚动：目标在文档里没动、在视口里动了，是有人把页面滚走了（用户或别的代码），松开；目标在文档里也动了，是版面变了，重新定位 */
    const onScroll = () => {
      if (released || !placed) return
      const target = document.getElementById(id)
      if (!target) return
      const now = measure(target)
      if (Math.abs(now.top - placed.top) <= EPSILON) return
      if (Math.abs(now.documentTop - placed.documentTop) <= EPSILON) release()
      else place(target)
    }

    const observer = new MutationObserver(scheduleCheck)
    // 目标元素可能是后来才插进页面的（childList），也可能早就在页面里、id 是后来才补上的（id 属性变化）
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['id'] })
    // 只改样式、不增删节点的版面变化（正文变窄）由尺寸变化接住
    const resize = new ResizeObserver(scheduleCheck)
    resize.observe(document.body)
    window.addEventListener('scroll', onScroll, { passive: true })
    for (const type of USER_INPUT_EVENTS) window.addEventListener(type, release, { capture: true, passive: true })
    window.addEventListener('blur', release)
    // 目标一直没出现：最多等 HASH_WAIT_MS，超时就放弃（不报错，停在原处）
    const timer = window.setTimeout(() => {
      if (!placed) release()
    }, HASH_WAIT_MS)

    function release() {
      if (released) return
      released = true
      observer.disconnect()
      resize.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      for (const type of USER_INPUT_EVENTS) window.removeEventListener(type, release, { capture: true })
      window.removeEventListener('blur', release)
      window.clearTimeout(timer)
      window.clearTimeout(settleTimer)
    }

    // 目标已经在页面里：马上滚过去（不等一帧）
    const target = document.getElementById(id)
    if (target) place(target)
    return release
  }, [pathname, hash, key])
}
