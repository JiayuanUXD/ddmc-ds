// 窄屏抽屉（方案 §3.4）：左侧目录收进这里，它是窄屏下唯一的站内导航，所以做成真正的模态：原生 <dialog>，
// 用 showModal() 打开（与搜索弹窗同一套做法）。抽屉之外的文档整体惰性——Tab 出不去、读屏也只读得到抽屉；
// Esc 由浏览器交给最上层的对话框（cancel 事件），⌘K 搜索开在抽屉上面时一次 Esc 只关搜索；遮罩是 ::backdrop。
// 点遮罩、点「关闭目录」按钮、按 Esc 都能关。打开时焦点放到目录里的当前项（没有就第一个链接）；抽屉卸载后
// （Esc、点目录项、点遮罩、视口变宽……）焦点回到打开它的按钮。抽屉开着的时候底下的页面不能滚（遗留问题 L10），卸载时恢复。
import { Xmark } from '@gravity-ui/icons'
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { DocsIcon } from '../icons/DocsIcon.js'

export interface DrawerProps {
  onClose: () => void
  children?: ReactNode
}

/** 对同一个根元素的锁按次数记：第一次锁住时记下原来的取值并改写，最后一次解开才还原。两处锁重叠（抽屉开着时又开了别的模态、或者两次锁的解锁顺序颠倒）
 * 不会把「已经被第一处锁改成 hidden」的值当成原来的取值记下来，也不会第一个解开就放开另一处还在要的锁 */
const pageScrollLocks = new WeakMap<HTMLElement, { count: number; restore: () => void }>()

/** 锁住底下页面的滚动，返回解锁函数（遗留问题 L10；解锁函数只算一次，重复调用不会多减）。原生模态 <dialog> 只让抽屉之外的文档惰性，并不拦页面自己的
 * 滚动：滚轮、触摸在遮罩上滑动照样带着底下的页面走。给 <html> 加 overflow: hidden——它的溢出设置管的就是视口的滚动。最后一处锁解开时还原成
 * 锁之前的内联取值，不是一律清空；内联样式全部清空以后浏览器会留下一个空的 style 属性，一并去掉。
 * 经典的（占位的）滚动条一旦被锁掉就消失，页面会一下子变宽一个滚动条的宽度，所以补一段同宽的右内边距，页面不跳；覆盖式滚动条
 * （macOS 的默认设置、手机）不占位，宽度是 0，什么都不补。两个参数只是为了测试能换成假的 <html> 与视口宽度 */
export function lockPageScroll(root: HTMLElement = document.documentElement, viewportWidth: number = window.innerWidth): () => void {
  let lock = pageScrollLocks.get(root)
  if (!lock) {
    const { overflow, paddingRight } = root.style
    const scrollbarWidth = viewportWidth - root.clientWidth
    root.style.overflow = 'hidden'
    if (scrollbarWidth > 0) root.style.paddingRight = `${scrollbarWidth}px`
    lock = {
      count: 0,
      restore: () => {
        root.style.overflow = overflow
        root.style.paddingRight = paddingRight
        if (root.getAttribute('style') === '') root.removeAttribute('style')
      },
    }
    pageScrollLocks.set(root, lock)
  }
  lock.count += 1
  const held = lock
  let released = false
  return () => {
    if (released) return
    released = true
    held.count -= 1
    if (held.count === 0) {
      held.restore()
      pageScrollLocks.delete(root)
    }
  }
}

export function Drawer({ onClose, children }: DrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => lockPageScroll(), [])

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
        // 遮罩是 <dialog> 的 ::backdrop，点在遮罩上事件的目标是 <dialog> 元素本身；但抽屉盒子里没落在里面那层上的地方，目标也是 <dialog>
        // 本身——右边缘那条 1px 的边框就画在 <dialog> 上（见 shell.css）。所以光看目标不够，还要看指针落点：在抽屉的盒子外面才算点遮罩。
        // 盒子的右沿、下沿不含在里面（再挪一个像素就已经是遮罩了）。
        const dialog = dialogRef.current
        if (!dialog || event.target !== dialog) return
        const box = dialog.getBoundingClientRect()
        const { clientX: x, clientY: y } = event
        if (x < box.left || x >= box.right || y < box.top || y >= box.bottom) close()
      }}
    >
      <div className="docs-drawer-inner">
        <div className="docs-drawer-header">
          <button type="button" className="docs-icon-button" aria-label="关闭目录" onClick={close}>
            <DocsIcon icon={Xmark} size={16} />
          </button>
        </div>
        <div className="docs-drawer-panel">{children}</div>
      </div>
    </dialog>
  )
}
