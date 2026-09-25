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

export interface ContractEvent {
  /** 事件英文名 */
  name: string
  /** 事件中文名 */
  label: string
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
  figma?: ContractFigmaRef
  /** 参数；每个参数需要 .meta({ label: '中文名', description?: '…' }) */
  props: ZodObject<S>
  variants?: ContractVariant[]
  states?: string[]
  events?: ContractEvent[]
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
  const jsonSchema = z.toJSONSchema(def.props, { unrepresentable: 'any' })
  return { ...def, jsonSchema }
}
