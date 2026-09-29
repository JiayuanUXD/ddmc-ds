// 进入视口才挂载（方案 §5.2「示例预览」）：一页十几个示例时，不一次开十几个 iframe。进入视口一次后保持挂载。
import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'

export function useInView<T extends Element>(): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element || inView) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setInView(true)
        observer.disconnect()
      }
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [inView])

  return [ref, inView]
}
