// 阶段 3 修复轮 Track C（fix-wave.md「Track C」、final-review.md minor「3 个 document 级 Escape
// 监听器、没有浮层栈」）：Dialog/Menu/ImageViewer 各自在 document 上挂一个 keydown 监听器判断
// `e.key === 'Escape'` 就调用自己的 onClose——互相不知道对方的存在。当两层浮层同时打开（如 Dialog
// 内部一个按钮弹出 Menu），按一次 Escape 会把两个监听器都触发，两层同时关掉；正确行为是只关最上面
// 那一层。改成一个模块级栈：每个可见的浮层把自己的 onEscape 压栈，document 上只挂*一个*共享监听器，
// Escape 触发时只调用栈顶的回调。
import { useEffect, useRef } from 'react'

let stack: Array<{ id: number; onEscape: () => void }> = []
let nextId = 1
let listenerAttached = false

function handleDocumentKeyDown(e: KeyboardEvent): void {
  if (e.key !== 'Escape') return
  const top = stack.at(-1)
  top?.onEscape()
}

function ensureListener(): void {
  if (listenerAttached) return
  document.addEventListener('keydown', handleDocumentKeyDown)
  listenerAttached = true
}

/** 压入一个新的浮层（成为新的栈顶），返回一个不透明 id，`popOverlay` 时原样传回 */
function pushOverlay(onEscape: () => void): number {
  ensureListener()
  const id = nextId++
  stack.push({ id, onEscape })
  return id
}

/** 按 id 移除——不假设它在栈顶（浮层可能不按开启顺序的逆序关闭，如中间那层先被业务逻辑关掉） */
function popOverlay(id: number): void {
  stack = stack.filter((entry) => entry.id !== id)
}

/**
 * 注册一个"按 Escape 时调用 onEscape"，但只有当这个浮层是当前最上层可见浮层时才真正调用
 * （`visible=false` 时完全不注册）。`onEscape` 允许每次渲染都是新的函数引用——存进 ref、effect 只
 * 依赖 `visible`，避免因为调用方传入内联箭头函数而不必要地反复退栈/入栈。
 */
export function useEscape(visible: boolean, onEscape: () => void): void {
  const onEscapeRef = useRef(onEscape)
  onEscapeRef.current = onEscape

  useEffect(() => {
    if (!visible) return
    const id = pushOverlay(() => onEscapeRef.current())
    return () => popOverlay(id)
  }, [visible])
}
