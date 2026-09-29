// 在加载队列里排队拿一个名额：wanted 为真时排队，轮到了 granted 才变真——要加载的东西（预览 iframe）只在 granted 时挂载；
// 加载完调用 onLoad，把名额让给排在后面的（挂载的东西留着）。wanted 变假或卸载时归还名额（还在排队就是取消排队），granted
// 同时复位：挂载永远跟着名额走，再想加载要重新排队（任务 9 评审 Minor 1：拿到名额的标记从不复位的话，想加载 → 不想 → 又想，
// 第二次会不排队就直接挂载，绕过上限）。
import { useCallback, useEffect, useRef, useState } from 'react'
import type { LoadQueue } from './load-queue.js'

export interface LoadSlot {
  /** 拿到名额了：这时才挂载要加载的东西 */
  granted: boolean
  /** 加载完（iframe 的 load 事件）时调用，归还名额；可以重复调用 */
  onLoad: () => void
}

export function useLoadSlot(queue: LoadQueue, wanted: boolean): LoadSlot {
  const [granted, setGranted] = useState(false)
  const release = useRef<() => void>(undefined)

  useEffect(() => {
    if (!wanted) return
    const releaseSlot = queue.enqueue(() => setGranted(true))
    release.current = releaseSlot
    return () => {
      releaseSlot()
      setGranted(false)
    }
  }, [queue, wanted])

  const onLoad = useCallback(() => release.current?.(), [])
  // wanted 刚变假的那一次渲染里，副作用的清理还没跑、granted 还没复位：这时也不能挂载
  return { granted: wanted && granted, onLoad }
}
