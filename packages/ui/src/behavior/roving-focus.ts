// 阶段 3 修复轮 Track C（fix-wave.md「Track C」、final-review.md minor「3 份 wrapIndex 拷贝」）：
// Tabs/TabBar/Menu 各自维护一份 wrapIndex，SelectButton 单独维护语义等价但签名不同的
// nextEnabledIndex（多一个"跳过禁用项"的维度）。这里收口成一份实现 + 一个共享的 `useRovingFocus`
// hook，四个组件迁移后从各自模块里"重新导出"这两个纯函数（签名、路径都不变，既有单测不用改）。
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useRef } from 'react'

/**
 * 从 `from` 按 `direction`（+1/-1）移动一步，越界回绕；`length` 为 0 时返回 -1（没有可移动的目标）。
 * 不考虑禁用——禁用态跳过见 `nextEnabledIndex`。
 */
export function wrapIndex(length: number, from: number, direction: 1 | -1): number {
  if (length === 0) return -1
  return ((from + direction) % length + length) % length
}

/**
 * 从 `from` 按 `direction` 找下一个未禁用的下标，越界回绕、跳过禁用项；全部禁用时原地不动（返回
 * `from`，不是 -1——与 `wrapIndex` 长度为 0 时的"没有目标"不是同一种情况：这里数组非空，只是每一项
 * 都不能落脚，行为上等价于"这次按键没有找到更好的落点，留在原地"）。`disabledFlags` 为空数组时
 * （n===0）循环体不会执行，直接返回 `from`，与"全部禁用"是同一个兜底分支。
 */
export function nextEnabledIndex(disabledFlags: boolean[], from: number, direction: 1 | -1): number {
  const n = disabledFlags.length
  for (let step = 1; step <= n; step++) {
    const idx = (((from + direction * step) % n) + n) % n
    if (!disabledFlags[idx]) return idx
  }
  return from
}

/**
 * 方向键映射：
 * - `horizontal`（默认）：ArrowRight 前进、ArrowLeft 后退——Tabs（横向）、TabBar。
 * - `vertical`：ArrowDown 前进、ArrowUp 后退——Tabs（竖向）、Menu。
 * - `both`：ArrowRight/ArrowDown 都前进，ArrowLeft/ArrowUp 都后退——SelectButton（组件本身没有
 *   横竖概念，两组方向键等价）。
 */
export type RovingFocusOrientation = 'horizontal' | 'vertical' | 'both'

export interface UseRovingFocusOptions {
  /** 总条目数 */
  length: number
  /** 默认 'horizontal' */
  orientation?: RovingFocusOrientation
  /** 每项是否禁用（跳过）；不传视为全部启用。长度应等于 length。 */
  disabledFlags?: boolean[]
  /** 是否支持 Home/End 跳首/尾启用项；默认 true */
  homeEnd?: boolean
}

export interface UseRovingFocusResult<T extends HTMLElement = HTMLElement> {
  /** 传给每个可聚焦元素的 ref 回调：`ref={itemRef(index)}` */
  itemRef: (index: number) => (el: T | null) => void
  /** 命令式聚焦某个下标对应的 DOM 节点（如浮层打开时聚焦第一项） */
  focusIndex: (index: number) => void
  /** 读取某个下标当前的 DOM 节点，不聚焦（如 Menu 把它交给 `useOverlayFocus` 的 `getInitialFocus`，
   * 由后者决定何时真正调用 focus()，见 overlay-focus.ts） */
  getItem: (index: number) => T | null
  /**
   * 键盘事件处理：识别到方向键/Home/End 且存在有效目标时，`preventDefault`、把 DOM 焦点移到目标节点，
   * 返回目标下标；不是导航键、或没有可移动的目标（如长度为 0）时什么都不做，返回 `undefined`。
   *
   * 是否要连带"提交"（调用 onChange/触发选中）由调用方决定——这正是 Tabs/SelectButton
   * （自动激活：移动焦点即提交）与 TabBar/Menu（手动激活：方向键只移动焦点，Enter/Space 才提交）
   * 的分界线，这个 hook 只负责"移动到哪、把 DOM 焦点放过去"，不替调用方决定要不要提交
   * （fix-wave.md「Before You Begin」点名的例子：Menu 的自动/手动激活规则不应该被共享 hook 强行改变）。
   */
  handleKeyDown: (e: ReactKeyboardEvent<T> | KeyboardEvent, currentIndex: number) => number | undefined
}

function step(length: number, from: number, direction: 1 | -1, disabledFlags: boolean[] | undefined): number {
  if (length === 0) return -1
  if (!disabledFlags) return wrapIndex(length, from, direction)
  return nextEnabledIndex(disabledFlags, from, direction)
}

function firstEnabledIndex(length: number, disabledFlags: boolean[] | undefined): number {
  if (!disabledFlags) return length > 0 ? 0 : -1
  const idx = disabledFlags.findIndex((d) => !d)
  return idx
}

function lastEnabledIndex(length: number, disabledFlags: boolean[] | undefined): number {
  if (!disabledFlags) return length > 0 ? length - 1 : -1
  for (let i = disabledFlags.length - 1; i >= 0; i--) {
    if (!disabledFlags[i]) return i
  }
  return -1
}

/**
 * Tabs/TabBar/Menu/SelectButton 共用的 roving tabindex 键盘导航：方向键在一组条目间移动 DOM 焦点，
 * 越界回绕，可选跳过禁用项与 Home/End。不管理 `tabIndex={0|-1}` 这份 React 状态本身（谁是"当前可
 * Tab 到的一项"仍由各组件自己的 `activeIndex`/`current` 派生——那份状态与"要不要在移动的同时提交"
 * 强相关，留在组件里比抽进 hook 更清楚），只管理 DOM refs 与"按键→目标下标→focus()"这一段。
 */
export function useRovingFocus<T extends HTMLElement = HTMLElement>({
  length,
  orientation = 'horizontal',
  disabledFlags,
  homeEnd = true,
}: UseRovingFocusOptions): UseRovingFocusResult<T> {
  const refs = useRef<Array<T | null>>([])

  function itemRef(index: number) {
    return (el: T | null): void => {
      refs.current[index] = el
    }
  }

  function focusIndex(index: number): void {
    refs.current[index]?.focus()
  }

  function getItem(index: number): T | null {
    return refs.current[index] ?? null
  }

  const forwardKeys = orientation === 'vertical' ? ['ArrowDown'] : orientation === 'both' ? ['ArrowRight', 'ArrowDown'] : ['ArrowRight']
  const backwardKeys = orientation === 'vertical' ? ['ArrowUp'] : orientation === 'both' ? ['ArrowLeft', 'ArrowUp'] : ['ArrowLeft']

  function handleKeyDown(e: ReactKeyboardEvent<T> | KeyboardEvent, currentIndex: number): number | undefined {
    let target: number | undefined
    if (forwardKeys.includes(e.key)) target = step(length, currentIndex, 1, disabledFlags)
    else if (backwardKeys.includes(e.key)) target = step(length, currentIndex, -1, disabledFlags)
    else if (homeEnd && e.key === 'Home') target = firstEnabledIndex(length, disabledFlags)
    else if (homeEnd && e.key === 'End') target = lastEnabledIndex(length, disabledFlags)
    if (target === undefined || target === -1) return undefined
    e.preventDefault()
    focusIndex(target)
    return target
  }

  return { itemRef, focusIndex, getItem, handleKeyDown }
}
