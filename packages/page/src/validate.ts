// 中文校验器（需求 5）。做法参考只读的 `~/App/ddds/src/page-engine/validate.ts`：先过一遍 zod 结构
// 校验，再逐个骨架/插槽/楼层/动作/状态检查目标是否存在，最后逐个楼层解析引用并校验 props——
// 但标识符、错误编号与数据形状都按本仓库的共享接口 D 重写，不搬 ddds 的中文标识符与栈式浮层模型。
import type { z } from './zod-zh.js'
import { pageConfigSchema, type Action, type BlockEntry, type PageConfig, type SurfaceRef } from './schema.js'
import { isPlainObject, isSafeAssetPath, lookupMock, refOf, resolveRefs } from './refs.js'
import type { ContentSource } from './refs.js'
import type { ContractRegistry } from './registry.js'

export interface Issue {
  code: string
  level: 'error' | 'warning'
  path: string
  message: string
  hint?: string
}

type PathSegment = string | number

/** JSON Pointer（RFC 6901）：根路径是空字符串，每一段按 `~`→`~0`、`/`→`~1` 转义（裁决 3：Paths） */
function pointer(parts: readonly PathSegment[]): string {
  if (parts.length === 0) return ''
  return `/${parts.map((p) => String(p).replace(/~/g, '~0').replace(/\//g, '~1')).join('/')}`
}

interface Surface {
  /** 定位这个骨架/插槽集合在页面里的位置：页面本身是 []，浮层是 ['overlays', name] */
  basePath: PathSegment[]
  template: SurfaceRef
  slots: Record<string, BlockEntry[]>
}

function surfacesOf(page: PageConfig): Surface[] {
  const surfaces: Surface[] = [{ basePath: [], template: page.template, slots: page.slots }]
  for (const [name, overlay] of Object.entries(page.overlays ?? {})) {
    surfaces.push({ basePath: ['overlays', name], template: overlay.template, slots: overlay.slots })
  }
  return surfaces
}

export function validatePage(config: unknown, registry: ContractRegistry, content: ContentSource): Issue[] {
  const issues: Issue[] = []
  const err = (code: string, path: readonly PathSegment[], message: string, hint?: string) => {
    issues.push(hint ? { code, level: 'error', path: pointer(path), message, hint } : { code, level: 'error', path: pointer(path), message })
  }
  const warn = (code: string, path: readonly PathSegment[], message: string, hint?: string) => {
    issues.push(hint ? { code, level: 'warning', path: pointer(path), message, hint } : { code, level: 'warning', path: pointer(path), message })
  }

  const parsed = pageConfigSchema.safeParse(config)
  if (!parsed.success) {
    for (const issue of parsed.error.issues) err('E_SCHEMA', issue.path as PathSegment[], issue.message)
    return issues
  }
  const page = parsed.data
  const pageVars: Record<string, unknown> = page.vars ?? {}
  const declaredVars = new Set(Object.keys(pageVars))
  const overlayNames = new Set(Object.keys(page.overlays ?? {}))
  const stateNames = new Set(Object.keys(page.states ?? {}))
  const allBlockIds = new Set<string>()
  const registeredTemplates = Object.keys(registry.templates).join('、') || '无'
  const registeredBlocks = Object.keys(registry.blocks).join('、') || '无'

  // 引用扫描：递归找出 value 里的每一处引用，逐处报告（而不是按 key 去重后只报一次）——
  // 页面 JSON 的同一个引用在不同地方各写一次，各自的位置都应该被指出来（裁决 3：Paths）。
  // 返回 false 表示这一整棵子树至少有一处解析失败（$mock/$asset/$var），调用方据此决定是否
  // 还要继续跑 zod 的 props 校验（裁决 3："不可解析的引用…而不是 E_PROPS"）。
  const scanRefs = (value: unknown, path: PathSegment[]): boolean => {
    const ref = refOf(value)
    if (ref) {
      if (ref.kind === '$mock') {
        try {
          lookupMock(content.mocks, ref.key)
          return true
        } catch (e) {
          err('E_MOCK_MISSING', path, (e as Error).message, '请检查 content/mocks 下对应文件与字段路径是否存在')
          return false
        }
      }
      if (ref.kind === '$asset') {
        if (!isSafeAssetPath(ref.key)) {
          err('E_ASSET_PATH', path, `资源路径不合法：${ref.key}`, '路径必须是 content/assets 内的相对路径，不能以 / 开头，也不能包含 .. 段')
          return false
        }
        if (content.assetUrl(ref.key) === undefined) {
          err('E_ASSET_MISSING', path, `找不到资源：${ref.key}`, '请检查 content/assets 下是否存在该文件')
          return false
        }
        return true
      }
      if (ref.kind === '$var') {
        if (!declaredVars.has(ref.key)) {
          err('E_VAR_UNKNOWN', path, `引用了未声明的页面变量：${ref.key}`, '请先在页面 vars 中声明该变量')
          return false
        }
        return true
      }
      // $event：只在动作里有效；出现在 props 里只给警告，不算解析失败（裁决 3）
      warn('W_EVENT_REF', path, '$event 只能在动作（on）里使用，这里不会被解析', '如果想引用页面变量，应该用 $var；如果想引用事件载荷，请把它写在 on 的动作参数里')
      return true
    }
    if (Array.isArray(value)) {
      let ok = true
      value.forEach((item, i) => {
        if (!scanRefs(item, [...path, i])) ok = false
      })
      return ok
    }
    if (isPlainObject(value)) {
      let ok = true
      for (const [key, item] of Object.entries(value)) {
        if (!scanRefs(item, [...path, key])) ok = false
      }
      return ok
    }
    return true
  }

  /** 解析引用后跑 props 契约校验（需求 5 E_PROPS；裁决 3 第一条）。contract 为空时（骨架/楼层类型
   * 本身未知）跳过——那一层已经各自报了 E_TEMPLATE_UNKNOWN/E_BLOCK_UNKNOWN。 */
  const checkProps = (contract: { props: z.ZodType } | undefined, rawProps: Record<string, unknown>, basePath: PathSegment[]) => {
    const ok = scanRefs(rawProps, basePath)
    if (!ok || !contract) return
    const resolved = resolveRefs(rawProps, { content, vars: pageVars }) as Record<string, unknown>
    const result = contract.props.safeParse(resolved)
    if (!result.success) {
      for (const issue of result.error.issues) {
        err('E_PROPS', [...basePath, ...(issue.path as PathSegment[])], issue.message)
      }
    }
  }

  const checkActionTarget = (action: Action, path: PathSegment[]) => {
    switch (action.action) {
      case 'set':
        if (!declaredVars.has(action.var)) {
          err('E_ACTION_TARGET', path, `变量未声明：${action.var}`, '请先在页面 vars 中声明该变量')
        }
        // value 是唯一能携带引用的动作字段（$var/$mock/$asset/$event，需求 3），同样要检查
        // $mock/$asset/$var 是否存在——不然一个写错的 $mock 会一路蒙混过校验，运行时才报错。
        scanRefs(action.value, [...path, 'value'])
        break
      case 'increment':
      case 'toggle':
        if (!declaredVars.has(action.var)) {
          err('E_ACTION_TARGET', path, `变量未声明：${action.var}`, '请先在页面 vars 中声明该变量')
        }
        break
      case 'openOverlay':
        if (!overlayNames.has(action.overlay)) {
          err('E_ACTION_TARGET', path, `浮层不存在：${action.overlay}`, `已声明的浮层：${[...overlayNames].join('、') || '无'}`)
        }
        break
      case 'setState':
        if (!stateNames.has(action.state)) {
          err('E_ACTION_TARGET', path, `状态不存在：${action.state}`, `已声明的状态：${[...stateNames].join('、') || '无'}`)
        }
        break
      case 'closeOverlay':
      case 'toast':
      case 'navigate':
        break
    }
  }

  for (const surface of surfacesOf(page)) {
    const templatePath = [...surface.basePath, 'template']
    const template = registry.templates[surface.template.type]
    if (!template) {
      err('E_TEMPLATE_UNKNOWN', [...templatePath, 'type'], `未知骨架：${surface.template.type}`, `已注册骨架：${registeredTemplates}`)
    } else {
      checkProps(template, surface.template.props ?? {}, [...templatePath, 'props'])
    }

    for (const [slotName, entries] of Object.entries(surface.slots)) {
      const slotPath = [...surface.basePath, 'slots', slotName]
      if (template && !template.slots.includes(slotName)) {
        err('E_SLOT_UNKNOWN', slotPath, `骨架「${template.label}」没有插槽：${slotName}`, `可用插槽：${template.slots.join('、') || '无'}`)
      }

      entries.forEach((entry, index) => {
        const entryPath = [...slotPath, index]

        if (allBlockIds.has(entry.id)) {
          err('E_DUP_ID', [...entryPath, 'id'], `楼层 id 重复：${entry.id}`, '页面内（含所有浮层）每个楼层 id 必须唯一')
        } else {
          allBlockIds.add(entry.id)
        }

        const block = registry.blocks[entry.type]
        if (!block) {
          err('E_BLOCK_UNKNOWN', [...entryPath, 'type'], `未知楼层：${entry.type}`, `已注册楼层：${registeredBlocks}`)
          return
        }
        if (!block.slots.includes(slotName)) {
          err('E_BLOCK_SLOT', entryPath, `楼层「${block.label}」不能放入插槽「${slotName}」`, `允许的插槽：${block.slots.join('、') || '无'}`)
        }

        checkProps(block, entry.props ?? {}, [...entryPath, 'props'])

        for (const [event, actions] of Object.entries(entry.on ?? {})) {
          const eventPath = [...entryPath, 'on', event]
          const knownEvent = block.events?.some((e) => e.name === event) ?? false
          if (!knownEvent) {
            const available = block.events?.map((e) => e.name).join('、') || '无'
            err('E_EVENT_UNKNOWN', eventPath, `楼层「${block.label}」没有事件：${event}`, `可用事件：${available}`)
          }
          actions.forEach((action, actionIndex) => checkActionTarget(action, [...eventPath, actionIndex]))
        }
      })
    }
  }

  for (const [stateName, state] of Object.entries(page.states ?? {})) {
    const statePath: PathSegment[] = ['states', stateName]
    if (state.overlay !== undefined && !overlayNames.has(state.overlay)) {
      err(
        'E_STATE_OVERLAY',
        [...statePath, 'overlay'],
        `状态「${state.label}」指向不存在的浮层：${state.overlay}`,
        `已声明的浮层：${[...overlayNames].join('、') || '无'}`,
      )
    }
    for (const blockId of Object.keys(state.patch ?? {})) {
      if (!allBlockIds.has(blockId)) {
        err('E_STATE_PATCH', [...statePath, 'patch', blockId], `状态「${state.label}」的 patch 指向不存在的楼层 id：${blockId}`, '请检查楼层 id 是否拼写正确')
      }
    }
    for (const varName of Object.keys(state.vars ?? {})) {
      if (!declaredVars.has(varName)) {
        err('E_VAR_UNKNOWN', [...statePath, 'vars', varName], `状态「${state.label}」设置了未声明的变量：${varName}`, '请先在页面 vars 中声明该变量')
      }
    }
  }

  return issues
}
