// 进入视口附近才挂载（方案 §5.2「示例预览」）：一页十几个示例时，不一次开十几个 iframe。进入视口附近一次后保持挂载。
import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'

/** 「视口附近」：上下各多留半个视口的高度，预览在滚到眼前之前就开始加载，不会先看到一片空白。用百分比（相对视口大小），
 * 不写死像素。 */
const ROOT_MARGIN = '50% 0%'

export function useInView<T extends Element>(): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element || inView) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true)
          observer.disconnect()
        }
      },
      { rootMargin: ROOT_MARGIN },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [inView])

  return [ref, inView]
}
