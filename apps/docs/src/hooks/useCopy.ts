// 复制到剪贴板（评审 I5）：文档站里「点一下复制、按钮上提示结果」的统一实现——代码块的复制、头部的「复制为 Markdown」与
// 「源码」、设计变量行的复制。结果（已复制 / 复制失败）保持 COPY_FEEDBACK_MS 毫秒后自己回到 idle。
// 只接住剪贴板这一步的失败（浏览器拒绝授权、没有剪贴板接口）。要复制的文字由调用方先算好再传进来：算的时候出错是程序错误，
// 要照常抛出来，不能被当成「复制失败」吞掉。
import { useCallback, useEffect, useRef, useState } from 'react'

export type CopyState = 'idle' | 'done' | 'failed'

/** 复制结果（已复制 / 复制失败）保持多久再回到初始状态，毫秒（原来设计变量行的复制按钮用的就是这个时长） */
export const COPY_FEEDBACK_MS = 1500

export function useCopy(): { state: CopyState; copy: (text: string) => Promise<void> } {
  const [state, setState] = useState<CopyState>('idle')
  const timer = useRef<number | undefined>(undefined)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      window.clearTimeout(timer.current)
    }
  }, [])

  const copy = useCallback(async (text: string) => {
    let next: CopyState
    try {
      await navigator.clipboard.writeText(text)
      next = 'done'
    } catch {
      next = 'failed'
    }
    if (!mounted.current) return
    setState(next)
    // 再点一次就重新计时：先清掉上一次的
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setState('idle'), COPY_FEEDBACK_MS)
  }, [])

  return { state, copy }
}
