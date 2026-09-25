// 页面渲染器（需求 6）：`DeviceProvider` 包裹，按骨架插槽渲染楼层，管理变量/当前状态/打开的浮层，
// 楼层 `emit` 触发它在 `on` 中绑定的动作。做法参考只读的 `~/App/ddds/src/page-engine/render.tsx`
// （骨架 + 插槽 + 区块 + 浮层的整体结构），但按本包的新契约重写：楼层外壳由 `defineBlock` 自带
// （不用再手动包一层观测标记的 div），浮层是单个"当前打开的浮层"而不是栈，`toast`/`navigate`
// 直接调用 `showToast`（不需要页面自己维护 Toast 的可见性状态）。
import { Fragment, useState, type ReactNode } from 'react'
import { DeviceProvider } from '@ddmc-ds/ui'
import { runActions } from './actions.js'
import { isPlainObject, RefResolutionError, resolveRefs } from './refs.js'
import type { ContentSource } from './refs.js'
import type { Registry } from './registry.js'
import type { Action, BlockEntry, PageConfig, SurfaceRef } from './schema.js'
import { applyPatch, applyState } from './state.js'
import type { Issue } from './validate.js'

export interface PageViewProps {
  config: PageConfig
  registry: Registry
  content: ContentSource
  /** 要展示的命名状态；省略＝默认态。对应 Task 10 单文件导出里 `#state=<name>` 的读取结果 */
  state?: string
  onIssue?: (issue: Issue) => void
}

/** 把 resolveRefs 抛出的引用错误、或 zod 的 props 校验错误统一包成 Issue，运行时上报给 onIssue
 * 而不是让它们把整棵组件树炸掉（需求 4："未知楼层/骨架/状态…不崩溃"，这里延伸到 props 解析失败）。 */
function issueFromError(e: unknown, path: string): Issue {
  if (e instanceof RefResolutionError) return { code: e.code, level: 'error', path, message: e.message }
  return { code: 'E_PROPS', level: 'error', path, message: e instanceof Error ? e.message : String(e) }
}

export function PageView({ config, registry, content, state, onIssue }: PageViewProps) {
  return (
    <DeviceProvider>
      {/* 外部传入的 config/state 变化时用 key 整体重挂载：变量/patch/打开的浮层全部按新状态重新
          初始化，而不是试图把"内部因交互产生的运行时状态"迁移过去（需求 4：状态切换是整体重置）。
          内部动作触发的 setState 走 PageInstance 自己的 useState，不经过这层 key，不会重挂载。 */}
      <PageInstance key={`${config.id}|${state ?? ''}`} config={config} registry={registry} content={content} initialState={state} onIssue={onIssue} />
    </DeviceProvider>
  )
}

interface PageInstanceProps {
  config: PageConfig
  registry: Registry
  content: ContentSource
  initialState?: string
  onIssue?: (issue: Issue) => void
}

function PageInstance({ config, registry, content, initialState, onIssue }: PageInstanceProps) {
  const [applied] = useState(() => {
    try {
      return applyState(config, initialState)
    } catch (e) {
      onIssue?.({ code: 'E_STATE_UNKNOWN', level: 'error', path: '', message: e instanceof Error ? e.message : String(e) })
      return { vars: config.vars ?? {}, patch: {} }
    }
  })
  const [vars, setVars] = useState(applied.vars)
  const [patch, setPatch] = useState(applied.patch)
  const [openOverlayName, setOpenOverlayName] = useState<string | undefined>(applied.overlay)

  const runEntryActions = (actions: readonly Action[], payload?: unknown) => {
    const event = isPlainObject(payload) ? payload : undefined
    const result = runActions(actions, { config, vars, content, event })
    setVars(result.vars)
    if (result.patch !== undefined) setPatch(result.patch)
    if (result.overlay !== undefined) setOpenOverlayName(result.overlay === null ? undefined : result.overlay)
  }

  const renderBlockEntry = (entry: BlockEntry, slotName: string): ReactNode => {
    const block = registry.blocks[entry.type]
    if (!block) {
      onIssue?.({ code: 'E_BLOCK_UNKNOWN', level: 'error', path: `/${entry.id}`, message: `未知楼层：${entry.type}` })
      return null
    }
    if (!block.slots.includes(slotName)) {
      onIssue?.({ code: 'E_BLOCK_SLOT', level: 'error', path: `/${entry.id}`, message: `楼层「${block.label}」不能放入插槽「${slotName}」` })
      return null
    }
    const mergedProps = applyPatch(entry.props, patch[entry.id])
    let resolved: unknown
    try {
      resolved = resolveRefs(mergedProps, { content, vars })
    } catch (e) {
      onIssue?.(issueFromError(e, `/${entry.id}/props`))
      return null
    }
    const result = block.props.safeParse(resolved)
    if (!result.success) {
      onIssue?.({ code: 'E_PROPS', level: 'error', path: `/${entry.id}/props`, message: result.error.issues.map((i) => i.message).join('；') })
      return null
    }
    const emit = (event: string, payload?: unknown) => {
      const actions = entry.on?.[event]
      if (actions && actions.length > 0) runEntryActions(actions, payload)
    }
    return <Fragment key={entry.id}>{block.render(result.data, { id: entry.id, emit })}</Fragment>
  }

  const renderSurface = (surfaceTemplate: SurfaceRef, surfaceSlots: Record<string, BlockEntry[]>, path: string, opts: { closeOverlay?: () => void }): ReactNode => {
    const template = registry.templates[surfaceTemplate.type]
    if (!template) {
      onIssue?.({ code: 'E_TEMPLATE_UNKNOWN', level: 'error', path, message: `未知骨架：${surfaceTemplate.type}` })
      return null
    }
    let resolvedTemplateProps: unknown
    try {
      resolvedTemplateProps = resolveRefs(surfaceTemplate.props ?? {}, { content, vars })
    } catch (e) {
      onIssue?.(issueFromError(e, `${path}/props`))
      return null
    }
    const parsedTemplateProps = template.props.safeParse(resolvedTemplateProps)
    if (!parsedTemplateProps.success) {
      onIssue?.({ code: 'E_PROPS', level: 'error', path: `${path}/props`, message: parsedTemplateProps.error.issues.map((i) => i.message).join('；') })
      return null
    }
    const slotNodes: Record<string, ReactNode> = {}
    for (const slotName of template.slots) {
      const entries = surfaceSlots[slotName] ?? []
      slotNodes[slotName] = entries.length > 0 ? entries.map((entry) => renderBlockEntry(entry, slotName)) : null
    }
    return template.render(parsedTemplateProps.data, slotNodes, opts)
  }

  const overlay = openOverlayName ? config.overlays?.[openOverlayName] : undefined

  return (
    <>
      {renderSurface(config.template, config.slots, '', {})}
      {openOverlayName && overlay && renderSurface(overlay.template, overlay.slots, `/overlays/${openOverlayName}`, { closeOverlay: () => setOpenOverlayName(undefined) })}
    </>
  )
}
