// 窄屏抽屉（方案 §3.4）：左侧目录收进这里，它是窄屏下唯一的站内导航，所以做成真正的模态：原生 <dialog>，
// 用 showModal() 打开（与搜索弹窗同一套做法）。抽屉之外的文档整体惰性——Tab 出不去、读屏也只读得到抽屉；
// Esc 由浏览器交给最上层的对话框（cancel 事件），⌘K 搜索开在抽屉上面时一次 Esc 只关搜索；遮罩是 ::backdrop。
// 点遮罩、点「关闭目录」按钮、按 Esc 都能关。打开时焦点放到目录里的当前项（没有就第一个链接）；抽屉卸载后
// （Esc、点目录项、点遮罩、视口变宽……）焦点回到打开它的按钮。
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { ShellIcon } from './ShellIcon.js'

export interface DrawerProps {
  onClose: () => void
  children?: ReactNode
}

export function Drawer({ onClose, children }: DrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    // 打开抽屉的按钮：showModal() 之前焦点还在它上面
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (!dialog.open) dialog.showModal()
    // showModal() 默认把焦点给第一个可聚焦的元素（关闭按钮）；改成当前目录项，没有当前项就第一个目录链接
    const target = dialog.querySelector<HTMLElement>('a[aria-current="page"]') ?? dialog.querySelector<HTMLElement>('a')
    target?.focus()
    return () => {
      // 浏览器只在 dialog.close() 时替我们还原焦点；这里是被卸载，自己还回去。按钮已经不在了（视口变宽、
      // 跳到没有目录的页面）就算了
      if (opener?.isConnected) opener.focus()
    }
  }, [])

  const close = () => {
    dialogRef.current?.close()
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      className="docs-drawer"
      aria-label="目录"
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={(event) => {
        // 点在 <dialog> 元素本身上的只可能是遮罩：抽屉盒子里全是内容，没有空白（见 shell.css）
        if (event.target === dialogRef.current) close()
      }}
    >
      <div className="docs-drawer-inner">
        <div className="docs-drawer-header">
          <button type="button" className="docs-icon-button" aria-label="关闭目录" onClick={close}>
            <ShellIcon name="Close" size={24} />
          </button>
        </div>
        <div className="docs-drawer-panel">{children}</div>
      </div>
    </dialog>
  )
}
