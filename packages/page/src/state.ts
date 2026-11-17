// 状态应用（需求 4）：切换到某个状态时，变量重置为「初始值 + 该状态的 vars」，patch 与 overlay
// 整体替换（不是与当前运行时状态合并）——一个状态描述的是一份完整的页面快照，不是叠加在当前状态上的
// 差量。stateName省略时先使用config.defaultState；未配置默认命名状态时保持初始变量、无patch/浮层。
import type { PageConfig } from './schema.js'

export interface AppliedState {
  vars: Record<string, unknown>
  /** 按楼层 id 分组的 props 覆盖；默认态没有 patch，给空对象而不是 undefined，方便调用方直接展开 */
  patch: Record<string, Record<string, unknown>>
  /** 该状态要打开的浮层名；未声明则不打开任何浮层 */
  overlay?: string
}

export function applyState(config: PageConfig, stateName?: string): AppliedState {
  stateName = stateName ?? config.defaultState
  const baseVars = { ...(config.vars ?? {}) }
  if (stateName === undefined) return { vars: baseVars, patch: {} }
  const state = config.states?.[stateName]
  if (!state) throw new Error(`未知状态：${stateName}`)
  return {
    vars: { ...baseVars, ...(state.vars ?? {}) },
    patch: state.patch ?? {},
    overlay: state.overlay,
  }
}

/** 按楼层 id 把 patch 浅合并进原始 props（合并发生在引用解析之前：patch 里的值也可以是引用，
 * 与楼层自身声明的 props 一起统一解析，见 PageView.tsx） */
export function applyPatch(props: Record<string, unknown> | undefined, patch: Record<string, unknown> | undefined): Record<string, unknown> {
  if (!patch) return props ?? {}
  return { ...(props ?? {}), ...patch }
}
