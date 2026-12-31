// 页面渲染器（需求 6）：`DeviceProvider` 包裹，按骨架插槽渲染楼层，管理变量/当前状态/打开的浮层，
// 楼层 `emit` 触发它在 `on` 中绑定的动作。整体结构是「骨架 + 插槽 + 区块 + 浮层」：楼层外壳由 `defineBlock` 自带
// （不用再手动包一层观测标记的 div），浮层是单个"当前打开的浮层"而不是栈，`toast`/`navigate`
// 直接调用 `showToast`（不需要页面自己维护 Toast 的可见性状态）。
//
// 渲染函数全程带着 JSON Pointer 路径前缀（`path`/`entryPath`），与校验器（`validate.ts`）用的是
// 同一套寻址方式——楼层/骨架/props/动作出问题时，`onIssue` 报出来的 `path` 能直接对应到页面 JSON
// 里的具体位置（fix round 1 #2、#4）。
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { DeviceProvider } from '@ddmc-ds/ui'
import type { ActionRunError, ActionRunContext } from './actions.js'
import { runActions } from './actions.js'
import { isPlainObject, RefResolutionError, resolveRefs } from './refs.js'
import type { ContentSource } from './refs.js'
import type { Registry } from './registry.js'
import type { Action, BlockEntry, PageConfig, SurfaceRef } from './schema.js'
import { applyPatch, applyState, type AppliedState } from './state.js'
import { pointer, type Issue, type PathSegment } from './validate.js'

export interface PageViewProps {
  config: PageConfig
  registry: Registry
  content: ContentSource
  /** 要展示的命名状态；省略＝默认态。对应 Task 10 单文件导出里 `#state=<name>` 的读取结果 */
  state?: string
  /**
   * 页面主题（组件暗黑模式 D3）：写到页面根节点（DeviceProvider 的设备容器）的 `data-theme`；省略＝不写这个属性，跟随系统或由宿主
   * （外层元素上的 `data-theme`）决定。组件只认 CSS 变量，不需要 React 上下文；页面配置（page.json）不加主题字段——主题是查看方式，不是页面内容。
   */
  theme?: 'light' | 'dark'
  onIssue?: (issue: Issue) => void
  onNavigate?: ActionRunContext['onNavigate']
}

/** 把 resolveRefs 抛出的引用错误统一包成 Issue，运行时上报给 onIssue 而不是让它把整棵组件树炸掉
 * （需求 4："未知楼层/骨架/状态…不崩溃"，这里延伸到 props 解析失败）。 */
function issueFromRefError(e: unknown, path: string): Issue {
  if (e instanceof RefResolutionError) return { code: e.code, level: 'error', path, message: e.message }
  return { code: 'E_PROPS', level: 'error', path, message: e instanceof Error ? e.message : String(e) }
}

/** 动作序列执行失败（`runActions` 返回的 `error`）转成 Issue：`actionsBasePath` 是这批动作在页面
 * JSON 里的位置（如 `/slots/footer/0/on/add`，已经过 `pointer()` 转义），拼上 `error.index`
 * （永远是数字下标，不需要再转义）得到出错那一条动作的精确路径。 */
function issueFromActionError(error: ActionRunError, actionsBasePath: string): Issue {
  return { code: error.code, level: 'error', path: `${actionsBasePath}/${error.index}`, message: error.message }
}

/** `applyState` 算出的初始快照，外加"算的过程中要不要报一个问题"（final-fix D5 第 1 条）。渲染期间
 * 发现的问题不在这里直接调用 onIssue（这个函数在 useState 的懒初始化回调里跑，属于渲染阶段，见
 * PageInstance 顶部关于 pendingIssuesRef 的说明），交给调用方塞进收集队列。 */
interface InitialPageState extends AppliedState {
  issue?: Issue
}

function computeInitialPageState(config: PageConfig, initialState: string | undefined): InitialPageState {
  try {
    const applied = applyState(config, initialState)
    // 状态自己声明的 overlay 字段可能指向一个此刻并不存在于 config.overlays 的浮层名——校验器
    // （validate.ts 的 E_STATE_OVERLAY）会在有跑过 check-pages 的场景下挡住这个问题，但 PageView
    // 不能假设自己拿到的一定是校验通过的配置（预览器、还没跑过校验的草稿内容都会直接传给它）。
    // 此前的做法是静默地什么都不渲染（`overlay && renderSurface(...)`），页面看起来"点了却没反应"，
    // 内容作者拿不到任何线索；现在报一个 E_STATE_OVERLAY，浮层照旧不打开（安全的降级）。
    if (applied.overlay !== undefined && !config.overlays?.[applied.overlay]) {
      return {
        vars: applied.vars,
        patch: applied.patch,
        issue: {
          code: 'E_STATE_OVERLAY',
          level: 'error',
          path: pointer(initialState === undefined ? [] : ['states', initialState, 'overlay']),
          message: `状态「${initialState}」指向不存在的浮层：${applied.overlay}`,
        },
      }
    }
    return applied
  } catch (e) {
    return {
      vars: config.vars ?? {},
      patch: {},
      issue: { code: 'E_STATE_UNKNOWN', level: 'error', path: pointer([]), message: e instanceof Error ? e.message : String(e) },
    }
  }
}

export function PageView({ config, registry, content, state, theme, onIssue, onNavigate }: PageViewProps) {
  return (
    <DeviceProvider theme={theme}>
      {/* 外部传入的 config/state 变化时用 key 整体重挂载：变量/patch/打开的浮层全部按新状态重新
          初始化，而不是试图把"内部因交互产生的运行时状态"迁移过去（需求 4：状态切换是整体重置）。
          内部动作触发的 setState 走 PageInstance 自己的 useState，不经过这层 key，不会重挂载。 */}
      <PageInstance key={`${config.id}|${state ?? ''}`} config={config} registry={registry} content={content} initialState={state} onIssue={onIssue} onNavigate={onNavigate} />
    </DeviceProvider>
  )
}

interface PageInstanceProps {
  config: PageConfig
  registry: Registry
  content: ContentSource
  initialState?: string
  onIssue?: (issue: Issue) => void
  onNavigate?: ActionRunContext['onNavigate']
}

function PageInstance({ config, registry, content, initialState, onIssue, onNavigate }: PageInstanceProps) {
  // final-fix D5 第 3 条：渲染过程中发现的问题（楼层/骨架未知、props 不合法、状态浮层不存在……）
  // 不能在渲染期间直接调用 onIssue——消费方很自然地会在 onIssue 里把问题存进自己的 state
  // （比如展示一个调试面板），这正是 React "不要在渲染一个组件的过程中触发另一个组件的更新"
  // 那条规则要拦的场景：轻则控制台警告，重则死循环（那次 setState 引发的重渲染又在渲染期间发现
  // 同样的问题、又调用 onIssue、又 setState……probe 证实过这确实会在这份实现里死循环）。
  // 做法：渲染期间只把问题推进 pendingIssuesRef（每次渲染开始时清空重建的普通数组，不是 state），
  // 渲染真正提交到 DOM 之后，用一个没有依赖数组、每次渲染后都跑一遍的 useEffect 统一上报——
  // 上报前按 `${code}|${path}` 去重（reportedRef 记录"已经报过的问题"，跨渲染持续存在），同一个
  // 结构性问题只要 vars/patch 没变就会在每次渲染时重新被发现一遍，只在第一次出现时调用一次
  // onIssue，不会每次重渲染都重复上报。
  //
  // 动作执行失败（`runEntryActions` 里的 onIssue 调用）不在此列，刻意保持同步：那发生在点击事件
  // 处理函数里，不是渲染阶段，直接调用 onIssue 与"点击按钮后调用父组件传入的回调"没有任何区别，
  // 是安全的；而且每次点击都应该各自上报一次——同一个坏引用可能被反复点到，消费方应该每次都知道，
  // 不适合按 code+path 去重。
  const pendingIssuesRef = useRef<Issue[]>([])
  const reportedRef = useRef<Set<string>>(new Set())
  pendingIssuesRef.current = []
  const collectIssue = (issue: Issue) => pendingIssuesRef.current.push(issue)

  useEffect(() => {
    for (const issue of pendingIssuesRef.current) {
      const key = `${issue.code}|${issue.path}`
      if (reportedRef.current.has(key)) continue
      reportedRef.current.add(key)
      onIssue?.(issue)
    }
  })

  const [applied] = useState(() => computeInitialPageState(config, initialState))
  if (applied.issue) collectIssue(applied.issue)
  const [vars, setVars] = useState(applied.vars)
  const [patch, setPatch] = useState(applied.patch)
  const [openOverlayName, setOpenOverlayName] = useState<string | undefined>(applied.overlay)

  /** `actionsPath` 是这批动作自己的位置（`.../on/<event>`，已经过 `pointer()` 转义），不含具体
   * 下标——下标由 `runActions` 返回的 `error.index` 给出，两者拼起来才是失败动作的完整路径。这条
   * 调用路径来自点击事件处理函数（`emit`/`handler` 的回调），不是渲染阶段，onIssue 在这里同步调用
   * 是安全的，也刻意不做去重——同一个坏引用被反复点到，消费方应该每次都知道（见上方大注释）。 */
  const runEntryActions = (actions: readonly Action[], payload: unknown, actionsPath: string) => {
    const event = isPlainObject(payload) ? payload : undefined
    const result = runActions(actions, { config, vars, content, event, onNavigate })
    // 宿主返回 true 接管跨页跳转（如文档站 PreviewPage 正在启动 View Transition）时，不再向即将卸载的
    // 旧页面提交本地状态，避免浏览器截取旧态快照前 Tab 选中态与下划线已抢先跳到目标位。
    if (!result.navigated) {
      // 出错动作之前的效果（vars/patch/overlay 的变化）已经折算进 result 里，原样提交——
      // 序列在出错处停下，不回滚已经生效的部分（actions.ts 的约定，fix round 1 #2）。
      setVars(result.vars)
      if (result.patch !== undefined) setPatch(result.patch)
      if (result.overlay !== undefined) setOpenOverlayName(result.overlay === null ? undefined : result.overlay)
    }
    if (result.error) onIssue?.(issueFromActionError(result.error, actionsPath))
  }

  const renderBlockEntry = (entry: BlockEntry, slotName: string, entryPath: readonly PathSegment[]): ReactNode => {
    if (entry.visible !== undefined) {
      let isVisible = true
      try {
        const resolved = resolveRefs(entry.visible, { content, vars })
        isVisible = Boolean(resolved)
      } catch (e) {
        collectIssue(issueFromRefError(e, pointer([...entryPath, 'visible'])))
        return null
      }
      if (!isVisible) return null
    }

    const block = registry.blocks[entry.type]
    if (!block) {
      collectIssue({ code: 'E_BLOCK_UNKNOWN', level: 'error', path: pointer([...entryPath, 'type']), message: `未知楼层：${entry.type}` })
      return null
    }
    if (!block.slots.includes(slotName)) {
      collectIssue({ code: 'E_BLOCK_SLOT', level: 'error', path: pointer(entryPath), message: `楼层「${block.label}」不能放入插槽「${slotName}」` })
      return null
    }
    const mergedProps = applyPatch(entry.props, patch[entry.id])
    let resolved: unknown
    try {
      resolved = resolveRefs(mergedProps, { content, vars })
    } catch (e) {
      collectIssue(issueFromRefError(e, pointer([...entryPath, 'props'])))
      return null
    }
    const result = block.props.safeParse(resolved)
    if (!result.success) {
      // 一个 zod 问题一个 Issue，路径精确到具体字段——与校验器的粒度一致（fix round 1 #4）
      for (const issue of result.error.issues) {
        collectIssue({ code: 'E_PROPS', level: 'error', path: pointer([...entryPath, 'props', ...(issue.path as PathSegment[])]), message: issue.message })
      }
      return null
    }
    const emit = (event: string, payload?: unknown) => {
      const actions = entry.on?.[event]
      if (actions && actions.length > 0) runEntryActions(actions, payload, pointer([...entryPath, 'on', event]))
    }
    // handler（final-fix D4，阶段方案 P1-R11）：只有页面配置真的给这个事件绑定了动作（entry.on[event]
    // 非空）才返回一个回调，否则 undefined——与 emit 判断"要不要真的执行"用的是同一个条件，只是
    // handler 把"有没有绑定"这件事本身也暴露给楼层，好让楼层决定要不要把控件渲染成可交互的。
    // 没有绑定时楼层应该把这个 undefined 交给 OptionalPressable/Button 这类组件，渲染出不可交互的
    // 元素，而不是一个按下去什么都不会发生的真按钮。
    const handler = (event: string): ((payload?: unknown) => void) | undefined => {
      const actions = entry.on?.[event]
      if (!actions || actions.length === 0) return undefined
      // `...args` 保留调用方到底传没传 payload 这个实参个数上的差异（与 @ddmc-ds/blocks 的
      // demoBlockContext 用同一个理由：见那边的注释），不强行补一个 undefined 占位。
      return (...args: [payload?: unknown]) => emit(event, ...args)
    }
    return <Fragment key={entry.id}>{block.render(result.data, { id: entry.id, emit, handler })}</Fragment>
  }

  const renderSurface = (
    surfaceTemplate: SurfaceRef,
    surfaceSlots: Record<string, BlockEntry[]>,
    path: readonly PathSegment[],
    opts: { closeOverlay?: () => void },
  ): ReactNode => {
    const template = registry.templates[surfaceTemplate.type]
    if (!template) {
      collectIssue({ code: 'E_TEMPLATE_UNKNOWN', level: 'error', path: pointer([...path, 'template', 'type']), message: `未知骨架：${surfaceTemplate.type}` })
      return null
    }
    let resolvedTemplateProps: unknown
    try {
      resolvedTemplateProps = resolveRefs(surfaceTemplate.props ?? {}, { content, vars })
    } catch (e) {
      collectIssue(issueFromRefError(e, pointer([...path, 'template', 'props'])))
      return null
    }
    const parsedTemplateProps = template.props.safeParse(resolvedTemplateProps)
    if (!parsedTemplateProps.success) {
      for (const issue of parsedTemplateProps.error.issues) {
        collectIssue({ code: 'E_PROPS', level: 'error', path: pointer([...path, 'template', 'props', ...(issue.path as PathSegment[])]), message: issue.message })
      }
      return null
    }
    const emit = (event: string, payload?: unknown) => {
      const actions = surfaceTemplate.on?.[event]
      if (actions && actions.length > 0) runEntryActions(actions, payload, pointer([...path, 'template', 'on', event]))
    }
    const handler = (event: string): ((payload?: unknown) => void) | undefined => {
      const actions = surfaceTemplate.on?.[event]
      if (!actions || actions.length === 0) return undefined
      return (...args: [payload?: unknown]) => emit(event, ...args)
    }
    const slotNodes: Record<string, ReactNode> = {}
    for (const slotName of template.slots) {
      const entries = surfaceSlots[slotName] ?? []
      slotNodes[slotName] = entries.length > 0 ? entries.map((entry, index) => renderBlockEntry(entry, slotName, [...path, 'slots', slotName, index])) : null
    }
    return template.render(parsedTemplateProps.data, slotNodes, { ...opts, emit, handler })
  }

  const overlay = openOverlayName ? config.overlays?.[openOverlayName] : undefined

  return (
    <>
      {renderSurface(config.template, config.slots, [], {})}
      {openOverlayName && overlay && renderSurface(overlay.template, overlay.slots, ['overlays', openOverlayName], { closeOverlay: () => setOpenOverlayName(undefined) })}
    </>
  )
}
