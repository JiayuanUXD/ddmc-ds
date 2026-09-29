// 搜索入口（方案 §6）：全局 ⌘K / Ctrl+K 监听，弹窗与索引第一次打开时才按需加载；关闭后焦点回到打开前的位置。
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

const SearchDialog = lazy(() => import('./SearchDialog.js').then((m) => ({ default: m.SearchDialog })))

export function useSearchLauncher(): { open: () => void; element: ReactNode } {
  const [isOpen, setOpen] = useState(false)
  const returnFocus = useRef<HTMLElement | null>(null)

  const open = useCallback(() => {
    // 弹窗已经开着（又按了一次 ⌘K）：此时焦点在弹窗自己的输入框里，不能把它记成「关闭后要回去的地方」
    if (isOpen) return
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setOpen(true)
  }, [isOpen])
  const close = useCallback(() => {
    setOpen(false)
    returnFocus.current?.focus()
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        open()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  const element = isOpen ? (
    <Suspense fallback={null}>
      <SearchDialog onClose={close} />
    </Suspense>
  ) : null
  return { open, element }
}
