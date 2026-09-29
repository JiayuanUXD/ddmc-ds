// 断点（方案 §3.4）：媒体查询里不能用 var()，所以运行时读取 docs.breakpoint-* 的 CSS 变量取值拼查询。
import { useEffect, useMemo, useState } from 'react'

export function useMinWidth(cssVarName: string): boolean {
  const query = useMemo(() => {
    const value = getComputedStyle(document.documentElement).getPropertyValue(cssVarName).trim()
    return value ? `(min-width: ${value})` : null
  }, [cssVarName])
  const [matches, setMatches] = useState(() => (query ? window.matchMedia(query).matches : true))

  useEffect(() => {
    if (!query) return
    const media = window.matchMedia(query)
    const onChange = () => setMatches(media.matches)
    onChange()
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [query])

  return matches
}
