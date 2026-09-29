// 锚点深链接（方案 Review Focus 2）：路由的 hash 指向的元素往往在按需加载的正文里，要等它出现（或者它的 id 补上）
// 再滚过去；最多等 HASH_WAIT_MS，超时就放弃（不报错，停在页面顶部）。再次导航到同一个地址（路径、锚点都没变，
// 比如在 ⌘K 里又选了同一个变量）也要重新滚过去，所以按 location.key 触发。
// 换页（路径变了）时先回到顶部：整页随窗口滚动、左侧目录吸顶，用户常在页面中段点目录里的另一项，不重置的话新页面
// 会停在旧页面的滚动位置上；带锚点的换页在这之后再滚到锚点。前进/后退（POP）不动，滚动位置留给浏览器还原。
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router'

const HASH_WAIT_MS = 5000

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
    const tryScroll = () => {
      const target = document.getElementById(id)
      if (!target) return false
      target.scrollIntoView({ block: 'start' })
      return true
    }
    if (tryScroll()) return
    const observer = new MutationObserver(() => {
      if (tryScroll()) observer.disconnect()
    })
    // 目标元素可能是后来才插进页面的（childList），也可能早就在页面里、id 是后来才补上的（id 属性变化）
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['id'] })
    const timer = window.setTimeout(() => observer.disconnect(), HASH_WAIT_MS)
    return () => {
      observer.disconnect()
      window.clearTimeout(timer)
    }
  }, [pathname, hash, key])
}
