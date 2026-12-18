// 阶段 3 修复轮 Track C（fix-wave.md「Track C」、final-review.md minor「3 份 focus-return-via-
// setTimeout 拷贝」）：Dialog/Menu/ImageViewer 各自实现了一遍"打开时记录当前焦点→移入浮层→Tab/
// Shift+Tab 焦点陷阱（Dialog 独有）→关闭时用 setTimeout 宏任务归还焦点"，Sheet 完全没有。收口成一个
// hook，四者都迁移过去；"移入哪个元素"这件事各组件差异很大（Dialog 分输入类/反馈类、Menu 聚焦首个
// menuitem、ImageViewer 要等 antd 异步渲染完再聚焦关闭按钮、Sheet 是新写的），因此用一个
// `getInitialFocus` 回调交给调用方决定，hook 只负责"记录→重试直到找到→聚焦→注册 Tab 陷阱→归还"这套
// 通用骨架。
import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

// button:not([disabled]) 这一支选择器不检查 tabindex——roving tabindex 场景下（Menu 的非活跃菜单项）
// 未激活的 <button> 仍然满足这个选择器，即使它自己写了 tabIndex={-1}。原 Dialog 的
// FOCUSABLE_SELECTOR 只在最后一支用 `:not([tabindex="-1"])` 排除，覆盖不到前面几支——Dialog 自己没有
// 用到 roving tabindex 的按钮所以从没暴露过这个问题，但共享给 Menu 用就必须修正：查完选择器后再按
// DOM 属性 `tabIndex !== -1` 统一过滤一遍（对 Dialog 现有场景是空操作，所有按钮都没有设置负
// tabIndex，行为不变）。
const FOCUSABLE_SELECTOR = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]'

/** container 内当前真正可聚焦（含 roving tabindex 意义下"当前可 Tab 到"）的元素，按 DOM 顺序 */
export function focusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((el) => el.tabIndex !== -1)
}

export interface UseOverlayFocusOptions<T extends HTMLElement = HTMLElement> {
  /** 是否显示；false 时不生效（不记录、不聚焦、不注册陷阱），也不会占用 useEscape 之外的任何资源 */
  visible: boolean
  /** 焦点陷阱的边界容器：Tab/Shift+Tab 只在它内部的可聚焦元素间循环 */
  containerRef: RefObject<T | null>
  /**
   * 计算打开时应该聚焦的目标元素，在 `attempt` 时机（见 `retryFrames`）调用。返回 `null` 表示"这一帧
   * 还找不到，如果还有重试次数就再等一帧"——ImageViewer 需要这个：antd 的 Mask 要等自己的淡入
   * spring 的 onStart 回调才把内部 `active` 置真，紧跟着才渲染 footer/关闭按钮，从 visible 变 true
   * 到按钮出现之间有若干帧的异步延迟。Dialog/Menu/Sheet 不需要重试（目标在同一次提交里已经存在），
   * `retryFrames` 留默认值 0 即可。
   */
  getInitialFocus: () => HTMLElement | null
  /** 找到目标并调用 focus() 之后触发一次，可选（ImageViewer 用来顺带处理 antd 的 aria-hidden） */
  onFocused?: (target: HTMLElement) => void
  /** 找不到目标时的最大重试帧数（每次一个 requestAnimationFrame）；默认 0＝不重试 */
  retryFrames?: number
  /**
   * 额外触发"重新执行打开态聚焦"的依赖（如 `useDeviceContainer()` 的返回值——容器从
   * `document.body` 换成真实设备节点那一刻，卡片/菜单主体也跟着重新提交，需要重新聚焦一次）。
   * 语义与直接把这些值写进 `useEffect` 依赖数组一致。
   */
  deps?: unknown[]
}

/**
 * Dialog/Menu/ImageViewer/Sheet 共用的浮层焦点管理：打开时移入（`getInitialFocus`，必要时重试）、
 * Tab/Shift+Tab 在 `containerRef` 内循环（焦点陷阱）、关闭或卸载时把焦点还给打开前聚焦的元素。
 *
 * 不处理 Escape——Escape 属于浮层栈语义（同时开着两层时只有最上面那层响应），见
 * `behavior/escape-stack.ts` 的 `useEscape`，两个 hook 各自独立，一个浮层组件通常两个都要用。
 */
export function useOverlayFocus<T extends HTMLElement = HTMLElement>({
  visible,
  containerRef,
  getInitialFocus,
  onFocused,
  retryFrames = 0,
  deps = [],
}: UseOverlayFocusOptions<T>): void {
  const previouslyFocusedRef = useRef<HTMLElement | null>(null)
  const focusReturnTimer = useRef<number | undefined>(undefined)

  // 打开：记录当前聚焦元素，移入目标（必要时按 retryFrames 重试）。
  // 关闭（visible 变为 false，或组件卸载）：宏任务归还焦点——原因见 Dialog.tsx 原有注释：关闭动作
  // 常常来自点击一个本身不可聚焦的元素（遮罩、菜单外部区域），浏览器对这次点击自己的默认动作会把
  // 焦点挪到 document.body，可能晚于这里同步执行的 cleanup，把刚恢复好的焦点又冲掉；宏任务确保这里
  // 的 focus() 最后生效。
  useEffect(() => {
    if (!visible) return
    // 连续关闭/重新打开时，前一次的焦点归还不能覆盖新浮层的输入焦点。
    window.clearTimeout(focusReturnTimer.current)
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null

    let cancelled = false
    function attempt(framesLeft: number): void {
      if (cancelled) return
      const target = getInitialFocus()
      if (target) {
        // 浮层进入时可能还在视口外，聚焦不应滚动背景或外层预览 iframe。
        target.focus({ preventScroll: true })
        // Popup 保留的旧 DOM 可能还隐藏着；找到节点不等于已能聚焦。
        if (document.activeElement === target) {
          onFocused?.(target)
          return
        }
      }
      if (framesLeft <= 0) return
      requestAnimationFrame(() => attempt(framesLeft - 1))
    }
    attempt(retryFrames)

    return () => {
      cancelled = true
      const previous = previouslyFocusedRef.current
      if (!previous) return
      focusReturnTimer.current = window.setTimeout(() => previous.focus({ preventScroll: true }), 0)
    }
    // getInitialFocus/onFocused 是调用方每次渲染新建的闭包，不放进依赖——这个 effect 只应该在
    // visible 或调用方显式列出的 deps 变化时重新执行一次（与原 Dialog/Menu/ImageViewer 各自手写的
    // 依赖数组同一个考虑：container 稳定下来后要再聚焦一次，但不应该在每次无关重渲染时都重新聚焦）。
  }, [visible, ...deps])

  // Tab/Shift+Tab 焦点陷阱：只在 containerRef 内的可聚焦元素间循环，越过首尾时回绕。
  useEffect(() => {
    if (!visible) return

    function handleKeyDown(e: KeyboardEvent): void {
      if (e.key !== 'Tab') return
      const container = containerRef.current
      if (!container) return
      const focusables = focusableElements(container)
      if (focusables.length === 0) return
      const first = focusables[0]!
      const last = focusables.at(-1)!
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [visible, containerRef])
}
