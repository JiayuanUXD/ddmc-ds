// 动作执行器（共享接口 D 的 8 种，需求 3）。放在 core 之外：`toast`/`navigate` 调用 `showToast`，
// 来自 `@ddmc-ds/ui` 主入口，会间接引入 antd-mobile（裁决 1）。
//
// `runActions` 是纯粹按顺序折叠的求值：从当前 vars 开始逐个动作应用，`setState` 在折叠中途执行时
// 立刻用 `applyState` 把 vars/patch/overlay 整体替换成目标状态的快照，之后的动作接着在新快照上
// 继续生效——这样"多个动作、其中夹着一个 setState"无论 setState 在前在后都能得到正确结果，不需要
// 调用方自己处理这种顺序依赖。
import { showToast } from '@ddmc-ds/ui'
import { resolveRefs } from './refs.js'
import type { ContentSource } from './refs.js'
import type { Action } from './schema.js'
import { applyState } from './state.js'
import type { PageConfig } from './schema.js'

export interface ActionRunContext {
  config: PageConfig
  vars: Record<string, unknown>
  content: ContentSource
  /** 触发这批动作的事件载荷（若有），供动作参数里的 $event 引用解析 */
  event?: Record<string, unknown>
}

export interface ActionRunResult {
  vars: Record<string, unknown>
  /** 只有发生过 setState 时才给出（该状态的 patch，整体替换而非合并） */
  patch?: Record<string, Record<string, unknown>>
  /** undefined＝这批动作没有触碰浮层（调用方应保持原样）；null＝关闭；字符串＝打开/切换到该浮层 */
  overlay?: string | null
}

export function runActions(actions: readonly Action[], ctx: ActionRunContext): ActionRunResult {
  let vars = ctx.vars
  let patch: Record<string, Record<string, unknown>> | undefined
  let overlay: string | null | undefined

  for (const action of actions) {
    switch (action.action) {
      case 'set': {
        const value = resolveRefs(action.value, { content: ctx.content, vars, event: ctx.event })
        vars = { ...vars, [action.var]: value }
        break
      }
      case 'increment': {
        const by = action.by ?? 1
        vars = { ...vars, [action.var]: Number(vars[action.var] ?? 0) + by }
        break
      }
      case 'toggle':
        vars = { ...vars, [action.var]: !vars[action.var] }
        break
      case 'openOverlay':
        overlay = action.overlay
        break
      case 'closeOverlay':
        overlay = null
        break
      case 'toast':
        showToast(action.text)
        break
      case 'navigate':
        showToast(`将跳转到 ${action.to}`)
        break
      case 'setState': {
        const applied = applyState(ctx.config, action.state)
        vars = applied.vars
        patch = applied.patch
        overlay = applied.overlay ?? null
        break
      }
    }
  }

  return { vars, patch, overlay }
}
