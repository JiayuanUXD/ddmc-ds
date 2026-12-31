// 动作执行器（共享接口 D 的 8 种，需求 3）。放在 core 之外：`toast`/`navigate` 调用 `showToast`，
// 来自 `@ddmc-ds/ui` 主入口，会间接引入 antd-mobile（裁决 1）。
//
// `runActions` 是纯粹按顺序折叠的求值：从当前 vars 开始逐个动作应用，`setState` 在折叠中途执行时
// 立刻用 `applyState` 把 vars/patch/overlay 整体替换成目标状态的快照，之后的动作接着在新快照上
// 继续生效——这样"多个动作、其中夹着一个 setState"无论 setState 在前在后都能得到正确结果，不需要
// 调用方自己处理这种顺序依赖。
//
// `runActions` 本身绝不抛异常（fix round 1 #2）：`set` 的 value 引用解析失败（`$mock`/`$asset`/
// `$var`）、`setState` 指向未声明的状态、`openOverlay` 指向未声明的浮层，都会被捕获并折算成
// `ActionRunResult.error`，序列在出错的那个动作处停下——出错动作之前已经生效的部分（`vars`/`patch`/
// `overlay` 的变化）保留，不回滚，出错动作本身和它之后的动作都不会执行。调用方（`PageView`）据此
// 通过 `onIssue` 上报，不会让异常从楼层的点击事件处理函数里逃出去炸掉整棵组件树。
import { showToast } from '@ddmc-ds/ui'
import { RefResolutionError, resolveRefs } from './refs.js'
import type { ContentSource } from './refs.js'
import type { Action, PageConfig } from './schema.js'
import { applyState } from './state.js'

export interface ActionRunContext {
  config: PageConfig
  vars: Record<string, unknown>
  content: ContentSource
  /** 触发这批动作的事件载荷（若有），供动作参数里的 $event 引用解析 */
  event?: Record<string, unknown>
  /** 宿主提供的跨页跳转回调；省略时回退为 showToast 轻提示。返回 true 表示宿主已接管切换并即将替换当前页面，调用方无需再向旧页面提交本地状态 */
  onNavigate?: (to: string, options?: { back: true }) => boolean | void
}

/** 运行时动作失败复用的错误编号：ref 解析失败几种（含 final-fix D2 新增的 E_MOCK_CYCLE）沿用
 * 校验器/refs.ts 的编号；未知状态/浮层是运行时特有场景；E_STATE_OVERLAY（final-fix D5）复用校验器
 * 静态检查同一件事时用的编号——状态自己的 overlay 字段指向不存在的浮层。 */
export type ActionRunErrorCode =
  | 'E_MOCK_MISSING'
  | 'E_MOCK_CYCLE'
  | 'E_ASSET_MISSING'
  | 'E_ASSET_PATH'
  | 'E_VAR_UNKNOWN'
  | 'E_STATE_UNKNOWN'
  | 'E_STATE_OVERLAY'
  | 'E_ACTION_TARGET'

export interface ActionRunError {
  /** 出错动作在这批动作数组里的下标；调用方已知前缀（如 `/slots/footer/0/on/add`），据此拼出精确的
   * JSON Pointer（如 `/slots/footer/0/on/add/1`） */
  index: number
  code: ActionRunErrorCode
  message: string
}

export interface ActionRunResult {
  vars: Record<string, unknown>
  /** 只有发生过 setState 时才给出（该状态的 patch，整体替换而非合并） */
  patch?: Record<string, Record<string, unknown>>
  /** undefined＝这批动作没有触碰浮层（调用方应保持原样）；null＝关闭；字符串＝打开/切换到该浮层 */
  overlay?: string | null
  /** 宿主 onNavigate 返回 true 接管跨页跳转时为 true；用于避免在 View Transition 截旧快照前抢先改写旧页面 DOM */
  navigated?: boolean
  /** 序列中途失败时给出；未给出＝全部动作都成功执行 */
  error?: ActionRunError
}

export function runActions(actions: readonly Action[], ctx: ActionRunContext): ActionRunResult {
  let vars = ctx.vars
  let patch: Record<string, Record<string, unknown>> | undefined
  let overlay: string | null | undefined
  let navigated = false
  let error: ActionRunError | undefined

  for (let index = 0; index < actions.length; index++) {
    const action = actions[index]!
    switch (action.action) {
      case 'set': {
        let value: unknown
        try {
          value = resolveRefs(action.value, { content: ctx.content, vars, event: ctx.event })
        } catch (e) {
          // resolveRefs 按自己的实现只会抛 RefResolutionError；万一冒出别的异常类型，
          // 说明是别处的 bug，不应该被这里悄悄吞掉伪装成一个引用错误。
          if (!(e instanceof RefResolutionError)) throw e
          error = { index, code: e.code, message: e.message }
          break
        }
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
        if (!ctx.config.overlays?.[action.overlay]) {
          error = { index, code: 'E_ACTION_TARGET', message: `浮层不存在：${action.overlay}` }
          break
        }
        overlay = action.overlay
        break
      case 'closeOverlay':
        overlay = null
        break
      case 'toast':
        showToast(action.text)
        break
      case 'navigate': {
        // 整体评审 I-1：to 可以是 { $event: "<字段>" }，按触发这批动作的事件载荷取值（同 set 的 value）
        const to = typeof action.to === 'string' ? action.to : resolveRefs(action.to, { content: ctx.content, vars, event: ctx.event })
        if (typeof to !== 'string' || to === '') {
          error = { index, code: 'E_ACTION_TARGET', message: `跳转目标取不到页面：${JSON.stringify(action.to)}` }
          break
        }
        if (ctx.onNavigate) {
          const handled = action.back ? ctx.onNavigate(to, { back: true }) : ctx.onNavigate(to)
          if (handled === true) navigated = true
        }
        else showToast(`将跳转到 ${to}`)
        break
      }
      case 'setState': {
        if (!ctx.config.states?.[action.state]) {
          error = { index, code: 'E_STATE_UNKNOWN', message: `未知状态：${action.state}` }
          break
        }
        const applied = applyState(ctx.config, action.state)
        // final-fix D5：状态自己声明的 overlay 字段静态校验器会查（validate.ts 的 E_STATE_OVERLAY），
        // 但运行时没有强制先跑过校验器——一个没跑过 check-pages 的页面配置、或校验之后又手改了
        // overlays 的场景，applyState 本身并不知道 action.state 声明的浮层还在不在。openOverlay
        // 动作已经在下面校验目标浮层是否存在，这里补上同一件事：目标浮层不存在时整个 setState
        // 视为失败（不生效任何 vars/patch/overlay，与 openOverlay 失败时的处理一致），不静默地
        // 把 vars/patch 换过去、只留下一个打不开的浮层名。
        if (applied.overlay !== undefined && !ctx.config.overlays?.[applied.overlay]) {
          error = { index, code: 'E_STATE_OVERLAY', message: `状态「${action.state}」指向不存在的浮层：${applied.overlay}` }
          break
        }
        vars = applied.vars
        patch = applied.patch
        overlay = applied.overlay ?? null
        break
      }
    }
    if (error) break
  }

  return { vars, patch, overlay, error, ...(navigated ? { navigated: true } : {}) }
}
