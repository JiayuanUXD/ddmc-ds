// 窄屏抽屉（方案 §3.4）：左侧目录收进这里。点遮罩、按 Esc 关闭；打开时焦点移到抽屉上。
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

export interface DrawerProps {
  onClose: () => void
  children?: ReactNode
}

export function Drawer({ onClose, children }: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    panelRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <>
      <div className="docs-drawer-mask" aria-hidden="true" onClick={onClose} />
      <div ref={panelRef} className="docs-drawer" role="dialog" aria-modal="true" aria-label="目录" tabIndex={-1}>
        {children}
      </div>
    </>
  )
}
