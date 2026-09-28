import { z } from 'zod'
import type { ZodObject, ZodRawShape, ZodType } from 'zod'

/** 组件所在的层：ui（基础组件）、biz（业务组件）、block（楼层/骨架） */
export type Layer = 'ui' | 'biz' | 'block'

/** Figma 组件属性到契约 props 字段的映射 */
export interface ContractFigmaPropMapping {
  /** 对应 props 里的字段名 */
  prop: string
  /** Figma 属性取值 → props 字段取值 的映射（枚举类属性） */
  values?: Record<string, string>
}

export interface ContractFigmaRef {
  /** Figma 文件 key */
  file: string
  /** Figma 节点 id */
  node: string
  props?: Record<string, ContractFigmaPropMapping>
}

export interface ContractVariant {
  /** 变体英文名 */
  name: string
  /** 变体中文名 */
  label: string
  /** 该变体对应的 props 取值 */
  props: Record<string, unknown>
}

/** 楼层对页面发出的事件（契约 v2）：组件一般不用这个字段，用 callbacks——events 是楼层/骨架
 * 通过 BlockContext.emit 向页面广播的抽象事件名（页面配置 `on.<event>` 据此匹配），不对应任何
 * 具体的 TS 属性名；有载荷时 payload 是该事件 emit 时携带数据的 zod 形状，页面配置里 `$event`
 * 引用与楼层 `ctx.handler(event)` 都按它推导类型。 */
export interface ContractEvent {
  /** 事件英文名 */
  name: string
  /** 事件中文名（简短的展示名，不要把说明塞进这里——需要解释触发时机、字段含义时用 description） */
  label: string
  /** 事件载荷形状；不传表示这个事件不带载荷 */
  payload?: ZodObject<ZodRawShape>
  /** 补充说明（触发时机、载荷字段含义等），文档站/清单单独展示；不是每个事件都需要 */
  description?: string
}

/** 组件/业务组件对外暴露的回调 prop（契约 v2）：onPress、onChange 等——name 是这个回调在组件
 * TypeScript props 里的实际属性名（含 "on" 前缀），不是抽象事件名；回调本身不出现在契约的
 * `props`（因而也不出现在 props 的 JSON Schema 里），只出现在这里，供文档站单独列「回调」一栏。 */
export interface ContractCallback {
  /** 回调在组件 props 里的属性名，如 "onPress" */
  name: string
  /** 回调中文名（简短的展示名，不要把说明塞进这里——需要解释触发时机时用 description） */
  label: string
  /** 回调参数的形状（如 onChange(value) 的 value）；不传表示这个回调没有参数 */
  payload?: ZodObject<ZodRawShape>
  /** 补充说明（触发时机等），文档站/清单单独展示；不是每个回调都需要 */
  description?: string
}

/** 组件的一个可视状态（契约 v2）：default、disabled、loading 等——用于文档站展示中文名与
 * 驱动示例覆盖检查（目录测试：每个状态需要一个同名示例）。`props` 是这个状态对应的一组 props
 * 取值，供文档站/AI 提示参考；契约迁移阶段暂不填充具体取值时可以省略。 */
export interface ContractState {
  /** 状态英文名，如 "default"、"disabled"、"out-of-stock" */
  name: string
  /** 状态中文名 */
  label: string
  /** 该状态对应的一组 props 取值（可选） */
  props?: Record<string, unknown>
}

/**
 * 契约级页面检查跑起来时能拿到的上下文（final-fix D1 第 5 条：`validatePage` 里补的最小 runner
 * 调用 `check.run(ctx)` 时构造并传入）。`page`/`entry` 故意留成 `unknown`，不是 `@ddmc-ds/page` 的
 * `PageConfig`/`BlockEntry`——依赖方向是单向的 `tokens ← ui ← biz ← blocks ← page ← apps`
 * （global-constraints.md），`ui` 包不能反向 import `page` 包的类型；需要具体字段的 `check.run`
 * 实现自己按需断言取用。
 */
export interface PageCheckContext {
  /** 整个页面配置（页面校验器解析完 zod 结构后的对象） */
  page: unknown
  /** 当前检查的这个楼层/骨架在页面 JSON 里的原始条目（块：BlockEntry；骨架：{ type, props }） */
  entry: unknown
  /** 该条目解析引用、通过 props 契约校验后的 props（已是契约要求的形状，不是页面 JSON 原始值） */
  props: Record<string, unknown>
  /** 该条目在页面 JSON 里的 JSON Pointer（RFC 6901，已转义） */
  path: string
}

/** 页面级规则：楼层/页面校验器复用，阶段 1 可为空 */
export interface PageCheck {
  id: string
  level: 'error' | 'warning'
  message: string
  run: (ctx: PageCheckContext) => boolean
}

export interface ContractDef<S extends ZodRawShape> {
  /** PascalCase 英文名，如 Button */
  name: string
  /** 中文名，如 按钮 */
  label: string
  layer: Layer
  /** semver，如 1.0.0 */
  version: string
  status: 'draft' | 'stable' | 'deprecated'
  /** 一句话使用场景（中文） */
  summary: string
  /** 组件/楼层/骨架所在目录，相对仓库根，如 'packages/ui/src/button'（契约 v2：清单生成、图标子集
   * 扫描等工具改用这里声明的目录，不再靠正则猜测——见阶段 3 方案 §3、§4） */
  source: string
  figma?: ContractFigmaRef
  /** 参数；只放可序列化的数据参数，不含回调与 className/style（契约 v2：回调移到 callbacks，
   * className/style 只保留在组件的 TypeScript props 里，不写进契约）。每个参数（含嵌套对象/数组
   * 元素里的每个字段）都需要 .meta({ label: '中文名', description?: '…' }) */
  props: ZodObject<S>
  /** 回调 prop（onPress、onChange 等），契约 v2：从 props 移出，不出现在 props 的 JSON Schema 里 */
  callbacks?: ContractCallback[]
  variants?: ContractVariant[]
  /** 可视状态（default、disabled…），契约 v2：带中文名的对象，取代原来的纯字符串数组 */
  states?: ContractState[]
  /** 楼层对页面发出的事件。类型定为 `readonly`（不是 `ContractEvent[]`）：`@ddmc-ds/blocks` 的
   * `BlockDef<S,E>`（阶段 3 任务 2 裁决 2）用一个更具体的字面量元组类型 `E extends readonly
   * ContractEvent[]` 覆盖这个字段，好让 `BlockContext.handler`/`emit` 按事件名精确分发出对应
   * payload 类型；`E` 的实际取值（如 `readonly [{name:'claim';...}]`）只有在这里也是 `readonly`
   * 时才装得进来——可变的 `ContractEvent[]` 拒绝任何 `readonly` 数组/元组，包括更具体的字面量元组。 */
  events?: readonly ContractEvent[]
  /** 底层封装的库组件，如 'antd-mobile/Popup' */
  base?: string
  checks?: PageCheck[]
  /** 废弃字段名 → 替代说明 */
  deprecated?: Record<string, string>
}

export interface Contract<S extends ZodRawShape> extends ContractDef<S> {
  jsonSchema: unknown
}

/** 组件英文名：PascalCase */
const PASCAL_CASE = /^[A-Z][A-Za-z0-9]*$/

/**
 * semver 2.0.0（官方 FAQ 给出的校验正则：https://semver.org/#is-there-a-suggested-regular-expression-regex-to-check-a-semver-string ）。
 * 拒绝前导 0（如 01.0.0）、拒绝缺少 patch 段（如 1.0）。
 */
const SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/

function metaLabelOf(schema: ZodType): string | undefined {
  const meta = (schema as { meta?: () => { label?: string } | undefined }).meta?.()
  return meta?.label
}

/**
 * 剥掉 optional/default/nullable/prefault/nonoptional/catch/success 这类"包一层但不改变数据形状"
 * 的包装类型，找到真正的核心类型（ZodObject/ZodArray/叶子类型）——嵌套检查只关心字段本身是不是对象
 * 或数组，`.optional()`/`.default(...)` 这些包装不应该让递归提前停下。
 *
 * 不对 ZodArray 调用 `.unwrap()`：zod v4 里 ZodArray 也实现了 `.unwrap()`（等价于 `.element`），
 * 如果不特判会把数组也"解包"成元素类型，丢失"这是一个数组，子字段路径要加 []"这个信息，
 * 所以循环条件里显式排除 ZodObject/ZodArray，只在两者都不是、且确实有 `.unwrap` 时才继续剥。
 *
 * 导出给 `@ddmc-ds/page` 的校验器复用（阶段 3 任务 2 裁决 1，`E_EVENT_FIELD`）：`$event` 引用的更深
 * 一段字段名只在上一段解出的字段本身（剥掉包装后）是 `ZodObject` 时才继续核对，与这里"嵌套中文名
 * 检查只在字段是对象/数组时才需要往下看"用的是同一条判断，不重复实现一遍。
 */
export function coreOf(schema: ZodType): ZodType {
  let current: ZodType = schema
  while (!(current instanceof z.ZodObject) && !(current instanceof z.ZodArray)) {
    const unwrap = (current as { unwrap?: () => ZodType }).unwrap
    if (typeof unwrap !== 'function') break
    current = unwrap.call(current)
  }
  return current
}

/**
 * 嵌套参数中文名递归检查（契约 v2 需求 1）：`defineContract` 原有的检查只看 `props` 第一层——
 * 一个字段本身有 `.meta({ label })` 就算过关，即使它是一个对象/数组，内部字段完全没标注中文名也
 * 不会被发现，直到文档站/AI 提示读到这个字段才会看出"某个嵌套字段没有中文名"。这里对每个字段递归
 * 剥开 ZodObject 的 `.shape`、ZodArray 的 `.element`，逐层检查子字段是否都标了 `.meta({ label })`，
 * 缺失时抛出的错误按 "外层字段.内层字段" 拼路径（数组用 "字段名[]" 表示"这里是数组的每一个元素"，
 * 如 `coupons[].scope`、`activities[].gifts[].name`），一次性指出问题出在哪一层、哪个字段，
 * 不需要作者自己在一大段嵌套 z.object 里肉眼找。
 *
 * 只在字段是对象/数组时才有"内部字段"要检查；叶子类型（字符串、数字、枚举……）没有更深的结构，
 * `coreOf` 返回的既不是 ZodObject 也不是 ZodArray，函数直接结束，不做任何事。
 */
function checkNestedLabels(field: ZodType, componentName: string, path: readonly string[]): void {
  const core = coreOf(field)
  if (core instanceof z.ZodObject) {
    for (const key of Object.keys(core.shape)) {
      const child = core.shape[key] as ZodType
      const childPath = [...path, key]
      if (!metaLabelOf(child)) {
        throw new Error(
          `defineContract：组件 "${componentName}" 的嵌套参数 "${childPath.join('.')}" 缺少中文名，请调用 .meta({ label: '…' }) 标注`,
        )
      }
      checkNestedLabels(child, componentName, childPath)
    }
  } else if (core instanceof z.ZodArray) {
    if (path.length === 0) return
    const arrayPath = [...path.slice(0, -1), `${path[path.length - 1]}[]`]
    checkNestedLabels(core.element as ZodType, componentName, arrayPath)
  }
}

/**
 * 定义组件/楼层/骨架契约：校验 name/version/props 的中文名标注，生成 JSON Schema。
 *
 * `unrepresentable: 'any'`：props 里允许出现 JSON Schema 无法表达的字段
 * （如 `children: z.custom<ReactNode>()`、事件回调 `onPress: z.custom<() => void>()`），
 * 这类字段在 schema 中退化为 `{}`，不阻断契约生成——契约的主要消费者是文档站/校验器，
 * 少数不可序列化的字段不应该让整份契约都无法定义。
 */
export function defineContract<S extends ZodRawShape>(def: ContractDef<S>): Contract<S> {
  if (!PASCAL_CASE.test(def.name)) {
    throw new Error(`defineContract：组件名 "${def.name}" 不是 PascalCase（应为英文、首字母大写，如 "Button"）`)
  }
  if (!SEMVER.test(def.version)) {
    throw new Error(`defineContract：组件 "${def.name}" 的 version "${def.version}" 不是合法的 semver（如 "1.0.0"）`)
  }
  for (const key of Object.keys(def.props.shape)) {
    const field = def.props.shape[key] as ZodType
    if (!metaLabelOf(field)) {
      throw new Error(`defineContract：组件 "${def.name}" 的参数 "${key}" 缺少中文名，请调用 .meta({ label: '…' }) 标注`)
    }
    checkNestedLabels(field, def.name, [key])
  }
  // final-fix E2：每个变体的 props 必须是一份完整、合法的 props——用契约自己的 props schema 在
  // 严格模式（.strict()）下解析：既拦住缺失的必填字段（漏写了必填参数），也拦住 props schema 里
  // 不存在的字段（打错字段名，或从旧版本改名后变体没跟着改）；不用 .strict() 的话 zod 默认对多余
  // 字段是"静默丢弃"（strip），这类拼写错误会一直混进 variants 里没人发现，直到示例/文档站渲染出
  // 奇怪的结果才被人工发现。在 defineContract 里做（定义时机）而不是在用到 variants 的地方各自校验，
  // 是因为契约在各个包的 `<name>.contract.ts` 顶层求值，任何一个变体不合法都应该让整个包在
  // import 阶段就炸掉，而不是留到某次渲染或某个工具脚本读到这个变体才发现。
  for (const variant of def.variants ?? []) {
    const parsed = def.props.strict().safeParse(variant.props)
    if (!parsed.success) {
      const detail = parsed.error.issues
        .map((issue) => `${issue.path.length > 0 ? issue.path.join('.') : '(根)'}：${issue.message}`)
        .join('；')
      throw new Error(`defineContract：组件 "${def.name}" 的变体 "${variant.name}" 的 props 不合法：${detail}`)
    }
  }
  // jsonSchema 懒计算（Track F，final-review.md I3）：`z.toJSONSchema` 要遍历整份 props schema
  // 生成一份新的 JSON Schema 对象图，此前在这里立即执行——36 个组件的 <Name>.tsx 只为了
  // `componentMarkers(contract)`（只读 name/version）就 import 了整份契约，白白付出这份计算与它
  // 引用到的中文 label/description 字符串常量。改成 `get` 访问器：只有真正读 `.jsonSchema`（文档站
  // 的 PropsTable、`pnpm manifest` 的清单生成）时才计算，且只计算一次后缓存——`z.toJSONSchema` 本身
  // 不做记忆化，每次调用都会返回一份新对象，重复访问不缓存的话每次都要重新遍历一遍 props schema。
  // 没有调用方会给 contract.jsonSchema 赋值（全仓库搜索确认过），因此只提供 get，不提供 set——
  // 与"这是一份从 props 派生出来的只读视图，不是可以另外塞值的普通字段"这件事保持一致。
  let cachedJsonSchema: unknown
  let jsonSchemaComputed = false
  return {
    ...def,
    get jsonSchema(): unknown {
      if (!jsonSchemaComputed) {
        cachedJsonSchema = z.toJSONSchema(def.props, { unrepresentable: 'any' })
        jsonSchemaComputed = true
      }
      return cachedJsonSchema
    },
  }
}
