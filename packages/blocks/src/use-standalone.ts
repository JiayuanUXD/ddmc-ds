import { useLayoutEffect, useState, type RefObject } from 'react'

/**
 * 楼层是否脱离页面骨架单独展示（组件示例、截图基准）。
 * 叠放、零高度这类依赖页面上下文的排版只在页面里启用，单独展示时按正常排版。
 */
export function useStandalone(ref: RefObject<HTMLElement | null>): boolean {
  const [standalone, setStandalone] = useState(false)
  useLayoutEffect(() => {
    setStandalone(!ref.current?.closest('[data-ddmc-template]'))
  }, [ref])
  return standalone
}
