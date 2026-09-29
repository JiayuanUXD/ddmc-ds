// 锚点深链接（方案 Review Focus 2）：路由的 hash 指向的元素往往在按需加载的正文里，要等它出现再滚过去；
// 最多等 HASH_WAIT_MS，超时就放弃（不报错，停在页面顶部）。
// 换页（路径变了）时先回到顶部：整页随窗口滚动、左侧目录吸顶，用户常在页面中段点目录里的另一项，
// 不重置的话新页面会停在旧页面的滚动位置上；带锚点的换页在这之后再滚到锚点。
import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'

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
  const { pathname, hash } = useLocation()
  const previousPathname = useRef(pathname)

  // 必须写在下面那个 effect 前面：同一次提交里先回到顶部，再滚到锚点，顺序反了会把锚点滚没。
  // 首次挂载不动（刷新页面时浏览器自己会还原滚动位置）。
  useEffect(() => {
    if (previousPathname.current === pathname) return
    previousPathname.current = pathname
    window.scrollTo(0, 0)
  }, [pathname])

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
    observer.observe(document.body, { childList: true, subtree: true })
    const timer = window.setTimeout(() => observer.disconnect(), HASH_WAIT_MS)
    return () => {
      observer.disconnect()
      window.clearTimeout(timer)
    }
  }, [pathname, hash])
}
