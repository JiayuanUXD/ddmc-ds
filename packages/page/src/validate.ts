// 中文校验器（需求 5）：先过一遍 zod 结构校验，再逐个骨架/插槽/楼层/动作/状态检查目标是否存在，
// 最后逐个楼层解析引用并校验 props；标识符、错误编号与数据形状都按本仓库的共享接口 D。
import { coreOf, TOKEN_KIND_LABEL, walkIconNameFields, walkTokenKindFields, type ContractEvent, type PageCheck, type PageCheckContext } from '@ddmc-ds/ui/contracts'
import { ICON_NAMES } from '@ddmc-ds/ui/icon-names'
import { isTokenOfKind } from '@ddmc-ds/tokens/path-utils'
import type { LiteTokenManifest } from '@ddmc-ds/tokens/manifest'
import { z } from './zod-zh.js'
import { pageConfigSchema, type Action, type BlockEntry, type PageConfig, type SurfaceRef } from './schema.js'
import { isPlainObject, isSafeAssetPath, lookupMock, refOf, resolveRefs } from './refs.js'
import type { ContentSource } from './refs.js'
import type { ContractRegistry } from './registry.js'
import { applyPatch } from './state.js'
import { toastOnlyBindings } from './bindings.js'
import { amountFindings, isSingletonBlock } from './design-checks.js'

export interface Issue {
  code: string
  level: 'error' | 'warning'
  path: string
  message: string
  hint?: string
}

export interface ValidatePageOptions {
  /** 允许的远程图片 URL 白名单判断函数（默认全部拒绝，用于宿主工作台放行受控上传图） */
  allowImageUrl?: (url: string) => boolean
  /** 页面级设计检查（优化清单 3.3，规则见 design-checks.ts）：金额合计 `W_DESIGN_AMOUNT`、页头页脚操作栏不重复
   * `W_DESIGN_DUPLICATE`，都是警告、不挡渲染。默认关：现有页面用的是设计稿示例数据，示例金额本身对不上；
   * 只给 agent 生成的页面开（`ai/generator.ts` 传 true）。 */
  designChecks?: boolean
}

function isTokenManifest(value: LiteTokenManifest | ValidatePageOptions | undefined): value is LiteTokenManifest {
  return value !== undefined && 'byType' in value
}

export type PathSegment = string | number

/** 已登记图标名的集合（E_ICON_NAME 用）：`ICON_NAMES` 是纯数据数组，在这里转成 Set 只做一次。 */
const ICON_NAME_SET = new Set<string>(ICON_NAMES)

/** JSON Pointer（RFC 6901）：根路径是空字符串，每一段按 `~`→`~0`、`/`→`~1` 转义（裁决 3：Paths）。
 * 导出给 PageView.tsx 复用（final-fix D5 第 2 条）：运行时报出的路径此前是直接拼字符串模板
 * （如 `${entryPath}/on/${event}`），事件名/楼层 id 万一包含 `~`/`/` 就会拼出一个读起来对、
 * 实际指向错误位置的 JSON Pointer——校验器与运行时必须共用同一份转义规则，不能各写一份。 */
export function pointer(parts: readonly PathSegment[]): string {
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

/**
 * `tokenManifest`（阶段 3 修复轮 Track D，final-review.md I4）：可选的第 4 个参数，已经读取好的
 * 精简设计变量清单（`@ddmc-ds/tokens/path-utils` 的 `LiteTokenManifest`），供逐条核对契约里标了
 * `tokenKind` 的字段（Tag 的 `tone.{bg,border,text}`/`gradient` 等）实际取值是否已登记、`$type`
 * 是否匹配——不传时完全跳过这项检查（`E_PROPS`/`W_PROP_UNKNOWN`/`checks` 等既有检查不受影响）。
 *
 * 不传一个"加载器"函数、只接受已经加载好的**数据**：与 `content: ContentSource` 是同一个模式
 * （`content` 本身也是运行时才知道怎么产出的数据——真实调用方用 node 专属的 `loadContent`，这里
 * 只管消费结果）。这个函数（连同它所在的 `core.ts`、主入口 `index.ts`）必须对浏览器 bundle 安全
 * （`apps/export`/文档站都从这两个入口引用 `validatePage`），而 `LiteTokenManifest` 的权威读取
 * 函数 `loadLiteTokenManifest` 依赖 `node:fs`——真正调用 `loadLiteTokenManifest()` 的地方只有
 * `packages/page/scripts/check-pages.ts`、`apps/export/scripts/page-plugin.ts` 这类明确只在
 * node 里跑的脚本，它们读完之后把结果原样传进来，`validate.ts` 自己永远不触碰文件系统。
 * `packages/page/test/node-safe-core.test.ts` 的三参调用（按要求原样保留，未曾改动）因此不受影响：
 * 省略第 4 个参数等价于"这次调用不需要 token 路径校验"。
 */
export function validatePage(
  config: unknown,
  registry: ContractRegistry,
  content: ContentSource,
  tokenManifest?: LiteTokenManifest,
  options?: ValidatePageOptions,
): Issue[]
export function validatePage(
  config: unknown,
  registry: ContractRegistry,
  content: ContentSource,
  options?: ValidatePageOptions,
): Issue[]
export function validatePage(
  config: unknown,
  registry: ContractRegistry,
  content: ContentSource,
  tokenManifestOrOptions?: LiteTokenManifest | ValidatePageOptions,
  maybeOptions?: ValidatePageOptions,
): Issue[] {
  const hasManifest = isTokenManifest(tokenManifestOrOptions)
  const tokenManifest = hasManifest ? tokenManifestOrOptions : undefined
  const options = hasManifest ? maybeOptions : (tokenManifestOrOptions ?? maybeOptions)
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
  // `inAction`（final-fix D1 第 4 条）：$event 只在动作参数里有效，结构上唯一能携带它的地方是
  // `set.value`（其余动作字段都是纯 string/number，见 schema.ts，zod 结构校验会先一步拦下非法形状）；
  // 调用方在扫描 `set.value` 时传 true，$event 在这里不再触发 W_EVENT_REF，其它任何地方
  // （props、其余动作字段）仍然按"$event 出现在动作之外"报警告。
  // `resolving`（final-fix D2）：当前展开链上的 $mock key，与 refs.ts 的 resolveRefs 用同一套
  // 循环检测——校验器与运行时对"什么算循环"必须给出一致的判断。
  const scanRefs = (value: unknown, path: PathSegment[], inAction = false, resolving: ReadonlySet<string> = new Set()): boolean => {
    if (typeof value === 'string') {
      if (/^https?:\/\//i.test(value) && !options?.allowImageUrl?.(value)) {
        err('E_REMOTE_ASSET', path, `禁止引用远程资产：${value}`, '页面与区块必须 100% 离线自闭环，请使用 content/assets 下的本地资产或 $asset 引用')
        return false
      }
      return true
    }
    const ref = refOf(value)
    if (ref) {
      if (ref.kind === '$mock') {
        if (resolving.has(ref.key)) {
          err('E_MOCK_CYCLE', path, `循环引用的模拟数据：${[...resolving, ref.key].join(' → ')}`, '请检查 content/mocks 下这几个字段是否互相引用')
          return false
        }
        let mockValue: unknown
        try {
          mockValue = lookupMock(content.mocks, ref.key)
        } catch (e) {
          err('E_MOCK_MISSING', path, (e as Error).message, '请检查 content/mocks 下对应文件与字段路径是否存在')
          return false
        }
        // 递归扫描 mock 数据内部（资源是否存在/安全、有没有指向不存在的 mock、有没有 mock→mock
        // 循环，final-fix D2）：与页面 JSON 里直接写的值用同一套 scanRefs，path 不在这一步往下延伸
        // ——继续深入 mockValue 自己的对象/数组结构时，下面的分支会按字段名/下标自然延伸 path，
        // 读起来就像这段 mock 数据是直接内联在页面 JSON 的这个位置一样（"JSON Pointer 里带着
        // mock 内部路径"）。
        return scanRefs(mockValue, path, inAction, new Set([...resolving, ref.key]))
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
      // $event：只在动作里有效；出现在 props 里只给警告，不算解析失败（裁决 3）。inAction 时
      // （目前唯一的调用方是 set.value）这里是合法用法，不警告。
      if (!inAction) {
        warn('W_EVENT_REF', path, '$event 只能在动作（on）里使用，这里不会被解析', '如果想引用页面变量，应该用 $var；如果想引用事件载荷，请把它写在 on 的动作参数里')
      }
      return true
    }
    if (Array.isArray(value)) {
      let ok = true
      value.forEach((item, i) => {
        if (!scanRefs(item, [...path, i], inAction, resolving)) ok = false
      })
      return ok
    }
    if (isPlainObject(value)) {
      let ok = true
      for (const [key, item] of Object.entries(value)) {
        if (!scanRefs(item, [...path, key], inAction, resolving)) ok = false
      }
      return ok
    }
    return true
  }

  /** 契约参数类型：props 契约本身（要能读 .shape 判断已声明的键，W_PROP_UNKNOWN）、中文名（提示/报错
   * 文案）与可选的页面级 checks（需求 5 第 5 条）。`BlockContract`/`TemplateContract` 都满足这个形状。 */
  interface PropsCheckable {
    props: z.ZodObject<z.ZodRawShape>
    label: string
    checks?: PageCheck[]
  }

  /**
   * 解析引用后跑 props 契约校验（需求 5 E_PROPS；裁决 3 第一条），外加两件新增的事（final-fix D1）：
   * - W_PROP_UNKNOWN（第 1 条）：解析后的 props 里，契约没有声明的键给警告并列出可用参数——
   *   注意是"解析后"的键，不是页面 JSON 原始的键：整个 props 可能就是一个 `{"$mock":"…"}`，
   *   这时原始键是 "$mock"，检查它自己毫无意义，必须等 resolveRefs 展开成真正的 mock 数据之后
   *   再看它有哪些键。
   * - 页面级 checks（第 5 条）：props 通过契约校验后，逐条跑契约声明的 checks，`false` 变成一条
   *   以 check 自己的 id 为 code 的 Issue。`runChecks` 默认 true；状态 patch 重新校验合并后的
   *   props 时（见下方状态循环）传 false——那里的目的仅仅是复核 props 形状，不是把每个状态都当成
   *   一次完整的页面渲染重新跑一遍业务规则检查（"最小 runner"，不无限扩大范围）。
   *
   * contract 为空时（骨架/楼层类型本身未知）跳过——那一层已经各自报了 E_TEMPLATE_UNKNOWN/
   * E_BLOCK_UNKNOWN。`vars` 默认页面初始 vars；状态 patch 复核时传"初始 vars ⊕ 该状态的 vars"。
   */
  const checkProps = (
    contract: PropsCheckable | undefined,
    rawProps: Record<string, unknown>,
    basePath: PathSegment[],
    entry: unknown,
    vars: Record<string, unknown> = pageVars,
    runChecks = true,
  ) => {
    const ok = scanRefs(rawProps, basePath)
    if (!contract) return
    if (!ok) return
    const resolved = resolveRefs(rawProps, { content, vars }) as unknown
    if (isPlainObject(resolved)) {
      const knownKeys = new Set(Object.keys(contract.props.shape))
      for (const key of Object.keys(resolved)) {
        if (!knownKeys.has(key)) {
          warn(
            'W_PROP_UNKNOWN',
            [...basePath, key],
            `「${contract.label}」没有参数「${key}」，这个字段会被忽略`,
            `可用参数：${[...knownKeys].sort().join('、') || '无'}`,
          )
        }
      }
    }
    const result = contract.props.safeParse(resolved)
    if (!result.success) {
      for (const issue of result.error.issues) {
        err('E_PROPS', [...basePath, ...(issue.path as PathSegment[])], issue.message)
      }
      return
    }
    // E_TOKEN_PATH（阶段 3 修复轮 Track D，final-review.md I4）：props 通过契约校验后，逐条核对
    // 每个标了 tokenKind 的字段（`walkTokenKindFields` 递归找出，见 token-ref.ts）实际取值是否已在
    // 精简清单里登记、且 `$type` 与声明的 kind 一致。放在 E_PROPS 判定成功之后、`runChecks` 判断
    // 之前——与 W_PROP_UNKNOWN 一样，是"props 形状已经确认合法"之后的又一层核对，状态 patch 复核
    // 合并后的 props 时（`runChecks=false`）同样要跑（一个状态把 tokenKind 字段 patch 成非法路径，
    // 应该在这里被抓到，不应该因为跳过了自定义 checks 就连带跳过）。不传 `tokenManifest`（第 4 个
    // 参数缺省）时整段跳过，向后兼容既有三参调用方。
    if (tokenManifest) {
      for (const field of walkTokenKindFields(contract.props, result.data)) {
        if (!isTokenOfKind(tokenManifest, field.value, field.kind)) {
          err(
            'E_TOKEN_PATH',
            [...basePath, ...field.path],
            `「${contract.label}」的参数「${field.path.join('.')}」不是一个已登记的${TOKEN_KIND_LABEL[field.kind]}类设计变量路径：${field.value}`,
            '请检查设计变量路径拼写是否正确（如 "color.brand.default"），或先运行 pnpm tokens:build 确认该路径已登记且 $type 匹配',
          )
        }
      }
    }
    // E_ICON_NAME（阶段 4–5 修复波 Track 6，评审 I6 第 3 条）：契约里标了 `iconName` 的字段
    // （`iconNameSchema()`，见 ui 的 contract/icon-name.ts）实际取值必须是 `packages/ui` 里真实存在的
    // 图标名。此前这类字段写的是裸 `z.string()`、实现里再 `as IconName`，一个不存在的图标名会一路通过
    // 校验（渲染时静默空白），AI 生成的页面因此漏过校验。与 E_TOKEN_PATH 一样放在 E_PROPS 成功之后。
    for (const field of walkIconNameFields(contract.props, result.data)) {
      if (!ICON_NAME_SET.has(field.value)) {
        err(
          'E_ICON_NAME',
          [...basePath, ...field.path],
          `「${contract.label}」的参数「${field.path.join('.')}」不是已登记的图标名：${field.value}`,
          `图标名必须与 packages/ui/src/icon/svg/<图标名>/ 目录一一对应（共 ${ICON_NAMES.length} 个，清单见 @ddmc-ds/ui/icon-names），运行 pnpm --filter @ddmc-ds/ui gen:icons 可重新生成`,
        )
      }
    }
    if (!runChecks) return
    for (const check of contract.checks ?? []) {
      const ctx: PageCheckContext = { page, entry, props: result.data, path: pointer(basePath) }
      if (!check.run(ctx)) {
        issues.push({ code: check.id, level: check.level, path: pointer(basePath), message: check.message })
      }
    }
    // W_DESIGN_AMOUNT（3.3）：只在 designChecks 开着时查；用通过契约校验后的 props（含默认值），
    // 所以 agent 省略金额字段、落到示例默认值上也会被发现。状态 patch 复核（runChecks=false）已在上面返回，不重复查。
    if (options?.designChecks && isPlainObject(entry) && typeof entry.type === 'string') {
      for (const finding of amountFindings(entry.type, result.data as Record<string, unknown>)) {
        warn('W_DESIGN_AMOUNT', basePath, finding.message, finding.hint)
      }
    }
  }

  /** 变量的运行时类型（final-fix D1 第 3 条 E_VAR_TYPE）：按初始值用 typeof 推断，数组单独分类
   * （typeof [] === 'object'，但数组与普通对象在页面作者眼里是两种不同的东西，混为一谈会把
   * "把数组当对象用"这种明显的笔误也判定为类型相符）。 */
  type VarType = 'number' | 'boolean' | 'string' | 'object' | 'array'
  const VAR_TYPE_LABEL: Record<VarType, string> = { number: '数字', boolean: '布尔值', string: '字符串', object: '对象', array: '数组' }
  const inferVarType = (value: unknown): VarType => (Array.isArray(value) ? 'array' : (typeof value as VarType))

  /**
   * E_EVENT_FIELD（阶段 3 任务 2 裁决 1）：`value` 里每一处 `$event` 引用，字段路径必须能在触发这批
   * 动作的事件 payload 里对得上。递归方式与 `scanRefs` 一致（沿对象/数组结构下钻），但只关心
   * `$event` 这一种引用——`$mock`/`$asset`/`$var` 的存在性已经由同一处调用旁边的 `scanRefs` 负责，
   * 两个函数各管一件事，不重复判断"这是不是一个引用"以外的逻辑。
   */
  const checkEventFieldRefs = (value: unknown, path: PathSegment[], eventContract: ContractEvent): void => {
    const ref = refOf(value)
    if (ref) {
      if (ref.kind === '$event') checkEventField(ref.key, eventContract, path)
      return
    }
    if (Array.isArray(value)) {
      value.forEach((item, i) => checkEventFieldRefs(item, [...path, i], eventContract))
      return
    }
    if (isPlainObject(value)) {
      for (const [key, item] of Object.entries(value)) checkEventFieldRefs(item, [...path, key], eventContract)
    }
  }

  /**
   * 单个 `$event` 引用的字段路径核对（裁决 1 的五条规则）：裸引用（空字符串，指整个载荷）总是合法；
   * 事件不带载荷时任何具体字段都不合法（hint 固定为"该事件不带载荷"）；有载荷时按 "." 拆段逐层核对——
   * 第一段必须是载荷 zod 形状的字段名，更深的段只在上一段解出的字段本身（剥掉 optional/nullable/
   * default 之后）是 `ZodObject` 时才继续核对，落在非对象字段（数组、字符串等叶子类型）上的更深段
   * 无法被证明是错的，不予报告——每一层不通过时的 hint 列出"那一层"自己的字段（对象整体的字段，或
   * 嵌套对象自己的字段），不是笼统地列一次最外层 payload 的字段。
   */
  const checkEventField = (refKey: string, eventContract: ContractEvent, path: PathSegment[]): void => {
    if (refKey === '') return
    if (!eventContract.payload) {
      err('E_EVENT_FIELD', path, `事件「${eventContract.label}」不带载荷，不能引用字段「${refKey}」`, '该事件不带载荷')
      return
    }
    let shape: z.ZodRawShape = eventContract.payload.shape
    const segments = refKey.split('.')
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i]!
      if (!(seg in shape)) {
        err(
          'E_EVENT_FIELD',
          path,
          `事件「${eventContract.label}」的载荷没有字段「${segments.slice(0, i + 1).join('.')}」`,
          `可用字段：${Object.keys(shape).sort().join('、') || '无'}`,
        )
        return
      }
      const core = coreOf(shape[seg] as z.ZodType)
      if (!(core instanceof z.ZodObject)) return
      shape = core.shape
    }
  }

  const checkActionTarget = (action: Action, path: PathSegment[], eventContract: ContractEvent | undefined) => {
    switch (action.action) {
      case 'set':
        if (!declaredVars.has(action.var)) {
          err('E_ACTION_TARGET', path, `变量未声明：${action.var}`, '请先在页面 vars 中声明该变量')
        } else if (refOf(action.value) === null) {
          // 只在 value 是字面量时检查类型：引用（$var/$mock/$asset/$event）的实际取值要运行时才知道，
          // 静态阶段没法判断类型是否相符，不应该假装能判断（下面状态 vars 的检查同理）。
          const expected = inferVarType(pageVars[action.var])
          const actual = inferVarType(action.value)
          if (actual !== expected) {
            err(
              'E_VAR_TYPE',
              [...path, 'value'],
              `变量「${action.var}」的初始值是${VAR_TYPE_LABEL[expected]}，这里赋的字面量是${VAR_TYPE_LABEL[actual]}`,
              '如果确实要改变类型，请同时修改页面 vars 中该变量的初始值',
            )
          }
        }
        // value 是唯一能携带引用的动作字段（$var/$mock/$asset/$event，需求 3），同样要检查
        // $mock/$asset/$var 是否存在——不然一个写错的 $mock 会一路蒙混过校验，运行时才报错。
        // 传 inAction=true：这是 $event 唯一合法出现的位置，不应该触发 W_EVENT_REF。
        scanRefs(action.value, [...path, 'value'], true)
        // event 为 undefined 表示这个事件名本身未知（已报 E_EVENT_UNKNOWN），载荷形状无从得知，
        // 不重复报错（裁决 1）。
        if (eventContract) checkEventFieldRefs(action.value, [...path, 'value'], eventContract)
        break
      case 'increment':
        if (!declaredVars.has(action.var)) {
          err('E_ACTION_TARGET', path, `变量未声明：${action.var}`, '请先在页面 vars 中声明该变量')
        } else {
          const actual = inferVarType(pageVars[action.var])
          if (actual !== 'number') {
            err('E_VAR_TYPE', path, `变量「${action.var}」的初始值是${VAR_TYPE_LABEL[actual]}，不是数字，不能使用 increment`, '请检查页面 vars 中该变量的初始值类型')
          }
        }
        break
      case 'toggle':
        if (!declaredVars.has(action.var)) {
          err('E_ACTION_TARGET', path, `变量未声明：${action.var}`, '请先在页面 vars 中声明该变量')
        } else {
          const actual = inferVarType(pageVars[action.var])
          if (actual !== 'boolean') {
            err('E_VAR_TYPE', path, `变量「${action.var}」的初始值是${VAR_TYPE_LABEL[actual]}，不是布尔值，不能使用 toggle`, '请检查页面 vars 中该变量的初始值类型')
          }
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
      case 'navigate':
        // 整体评审 I-1：to 写成 { $event: "<字段>" } 时，与 set 的 value 一样按事件载荷核对字段
        if (typeof action.to !== 'string') {
          scanRefs(action.to, [...path, 'to'], true)
          if (eventContract) checkEventFieldRefs(action.to, [...path, 'to'], eventContract)
        }
        break
      case 'closeOverlay':
      case 'toast':
        break
    }
  }

  // blockById（final-fix D1 第 2 条）：状态的 patch 要"重新校验合并后的 props"，需要拿到每个楼层
  // 实例自己的契约与原始（未经 patch）props——只在下面主循环里发现楼层实例时才知道这两样东西，
  // 记下来供状态循环复用，不必再重新遍历一次页面结构。
  const blockById = new Map<string, { block: ContractRegistry['blocks'][string]; entry: BlockEntry }>()

  for (const surface of surfacesOf(page)) {
    const templatePath = [...surface.basePath, 'template']
    const template = registry.templates[surface.template.type]
    if (!template) {
      err('E_TEMPLATE_UNKNOWN', [...templatePath, 'type'], `未知骨架：${surface.template.type}`, `已注册骨架：${registeredTemplates}`)
    } else {
      checkProps(template, surface.template.props ?? {}, [...templatePath, 'props'], surface.template)
      if (surface.template.on) {
        for (const [event, actions] of Object.entries(surface.template.on)) {
          const eventPath = [...templatePath, 'on', event]
          const eventContract = template.events?.find((e) => e.name === event)
          if (!eventContract) {
            const available = template.events?.map((e) => e.name).join('、') || '无'
            err('E_EVENT_UNKNOWN', eventPath, `骨架「${template.label}」没有事件：${event}`, `可用事件：${available}`)
          }
          actions.forEach((action, actionIndex) => checkActionTarget(action, [...eventPath, actionIndex], eventContract))
        }
      }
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

        if (entry.visible !== undefined) {
          const visiblePath = [...entryPath, 'visible']
          scanRefs(entry.visible, visiblePath)
          if (isPlainObject(entry.visible) && '$var' in entry.visible && typeof entry.visible.$var === 'string') {
            const varName = entry.visible.$var
            if (declaredVars.has(varName)) {
              const actual = inferVarType(pageVars[varName])
              if (actual !== 'boolean') {
                err(
                  'E_VAR_TYPE',
                  visiblePath,
                  `变量「${varName}」的初始值是${VAR_TYPE_LABEL[actual]}，不是布尔值，不能作为 visible 条件`,
                  '请检查页面 vars 中该变量的初始值类型',
                )
              }
            }
          }
        }

        const block = registry.blocks[entry.type]
        if (!block) {
          err('E_BLOCK_UNKNOWN', [...entryPath, 'type'], `未知楼层：${entry.type}`, `已注册楼层：${registeredBlocks}`)
          return
        }
        if (!block.slots.includes(slotName)) {
          err('E_BLOCK_SLOT', entryPath, `楼层「${block.label}」不能放入插槽「${slotName}」`, `允许的插槽：${block.slots.join('、') || '无'}`)
        }

        blockById.set(entry.id, { block, entry })
        checkProps(block, entry.props ?? {}, [...entryPath, 'props'], entry)

        for (const [event, actions] of Object.entries(entry.on ?? {})) {
          const eventPath = [...entryPath, 'on', event]
          const eventContract = block.events?.find((e) => e.name === event)
          if (!eventContract) {
            const available = block.events?.map((e) => e.name).join('、') || '无'
            err('E_EVENT_UNKNOWN', eventPath, `楼层「${block.label}」没有事件：${event}`, `可用事件：${available}`)
          }
          actions.forEach((action, actionIndex) => checkActionTarget(action, [...eventPath, actionIndex], eventContract))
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
    // 状态生效时变量取"页面初始 vars ⊕ 该状态的 vars"（与 state.ts 的 applyState 一致），patch 覆盖出
    // 的 props 里如果带了 $var 引用，应该按这份合并后的 vars 解析，而不是页面的初始 vars。
    const stateVars = { ...pageVars, ...(state.vars ?? {}) }
    for (const [blockId, patch] of Object.entries(state.patch ?? {})) {
      const patchPath: PathSegment[] = [...statePath, 'patch', blockId]
      if (!allBlockIds.has(blockId)) {
        err('E_STATE_PATCH', patchPath, `状态「${state.label}」的 patch 指向不存在的楼层 id：${blockId}`, '请检查楼层 id 是否拼写正确')
        continue
      }
      const target = blockById.get(blockId)
      if (!target) continue // 楼层类型未知（已报 E_BLOCK_UNKNOWN），没有契约可供复核
      // 与运行时（state.ts 的 applyPatch/PageView.tsx）用的是同一个合并函数：patch 与楼层原有的
      // props 浅合并，再整体解析引用——校验器诊断的必须是运行时真的会发生的形状，不是另一套合并规则。
      const mergedProps = applyPatch(target.entry.props, patch)
      checkProps(target.block, mergedProps, patchPath, { ...target.entry, props: mergedProps }, stateVars, false)
    }
    for (const [varName, value] of Object.entries(state.vars ?? {})) {
      const varPath = [...statePath, 'vars', varName]
      if (!declaredVars.has(varName)) {
        err('E_VAR_UNKNOWN', varPath, `状态「${state.label}」设置了未声明的变量：${varName}`, '请先在页面 vars 中声明该变量')
        continue
      }
      if (refOf(value)) continue // 引用的实际取值要运行时才知道，不做静态类型检查（与 set 的处理一致）
      const expected = inferVarType(pageVars[varName])
      const actual = inferVarType(value)
      if (actual !== expected) {
        err(
          'E_VAR_TYPE',
          varPath,
          `状态「${state.label}」把变量「${varName}」设成了${VAR_TYPE_LABEL[actual]}，但它的初始值是${VAR_TYPE_LABEL[expected]}`,
          '请检查这个状态的 vars 取值类型是否与页面 vars 中的初始值一致',
        )
      }
    }
  }

  // E_TOAST_ONLY（接手整修 B，P9）：动作全部是 toast 的事件绑定——用 toast 冒充没有发生的结果。判定与 no-toast-only.test.ts 共用
  // bindings.ts 的 toastOnlyBindings；放在最后，不改变既有问题的先后顺序。
  for (const binding of toastOnlyBindings(page)) {
    err(
      'E_TOAST_ONLY',
      binding.path,
      `事件「${binding.event}」的动作全部是 toast（或为空），没有任何真实动作：只弹 toast 会冒充没有发生的结果（P9）`,
      '加一个真实动作：navigate（真实页面 id，没有对应页面时写中文页名）、openOverlay、set/increment/toggle 页面变量或 setState，toast 只作为它的附带提示；没有去向的事件就删掉这条绑定（楼层会渲染成不可交互）',
    )
  }

  // W_DESIGN_DUPLICATE（3.3）：同一块面板（页面本身或某个浮层）里，页头、页脚、操作栏这类楼层只放一个。
  // 放在最后，不改变既有问题的先后顺序；只在 designChecks 开着时查。
  if (options?.designChecks) {
    for (const surface of surfacesOf(page)) {
      const seen = new Map<string, string>()
      for (const [slotName, entries] of Object.entries(surface.slots)) {
        entries.forEach((entry, index) => {
          if (!isSingletonBlock(entry.type, entry.props)) return
          const first = seen.get(entry.type)
          if (first === undefined) {
            seen.set(entry.type, entry.id)
            return
          }
          const where = surface.basePath.length === 0 ? '页面' : `浮层「${String(surface.basePath[1])}」`
          warn(
            'W_DESIGN_DUPLICATE',
            [...surface.basePath, 'slots', slotName, index],
            `${where}里重复放了「${entry.type}」（第一个是 ${first}）：页头、页脚、操作栏这类楼层同一块面板只放一个`,
            '合并成一个，或者换成别的楼层；购物车商品分组这类本来就可以重复的楼层不受这条限制',
          )
        })
      }
    }
  }

  return issues
}
