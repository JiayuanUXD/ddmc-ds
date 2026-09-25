// 页面配置格式（共享接口 D）的 zod 定义。参考 ddds `src/page-engine/schema.ts` 的做法重写：
// 英文标识符、新的动作清单（set/increment/toggle/openOverlay/closeOverlay/toast/setState/navigate，
// 比 ddds 多了 toggle、少了 dialog——「弹窗」组件尚未迁移到本设计系统），浮层不再是栈而是单个
// 「当前打开的浮层」（closeOverlay 不带 overlay 字段，见 state.ts/PageView.tsx）。
import { z } from './zod-zh.js'

/** 页面 JSON 里任意合法的 JSON 值；四种引用（$mock/$asset/$var/$event）结构上都是它的子集 */
export type Json = null | boolean | number | string | Json[] | { [key: string]: Json }

export const jsonValue: z.ZodType<Json> = z.lazy(() =>
  z.union([z.null(), z.boolean(), z.number(), z.string(), z.array(jsonValue), z.record(z.string(), jsonValue)]),
)

/** 四种引用（共享接口 D）。结构上就是"只有一个键、且键名是这四个之一、值是字符串"的普通对象——
 * 不单独建 zod schema 校验这个形状：props/value 的取值一律走 `jsonValue`，引用只是恰好满足这个
 * 形状的普通 JSON 对象，识别工作交给 refs.ts 的 `refOf`。 */
export type Ref = { $mock: string } | { $asset: string } | { $var: string } | { $event: string }

const propsRecord = z.record(z.string(), jsonValue)

const surfaceRefSchema = z.strictObject({
  type: z.string().min(1),
  props: propsRecord.optional(),
})

export const ACTION_NAMES = ['set', 'increment', 'toggle', 'openOverlay', 'closeOverlay', 'toast', 'setState', 'navigate'] as const

export const actionSchema = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('set'), var: z.string().min(1), value: jsonValue }),
  z.strictObject({ action: z.literal('increment'), var: z.string().min(1), by: z.number().optional() }),
  z.strictObject({ action: z.literal('toggle'), var: z.string().min(1) }),
  z.strictObject({ action: z.literal('openOverlay'), overlay: z.string().min(1) }),
  z.strictObject({ action: z.literal('closeOverlay') }),
  z.strictObject({ action: z.literal('toast'), text: z.string().min(1) }),
  z.strictObject({ action: z.literal('setState'), state: z.string().min(1) }),
  z.strictObject({ action: z.literal('navigate'), to: z.string().min(1) }),
])

export const blockEntrySchema = z.strictObject({
  id: z.string().min(1),
  type: z.string().min(1),
  props: propsRecord.optional(),
  on: z.record(z.string(), z.array(actionSchema)).optional(),
})

const slotsSchema = z.record(z.string(), z.array(blockEntrySchema))

const overlaySchema = z.strictObject({
  template: surfaceRefSchema,
  slots: slotsSchema,
})

const stateSchema = z.strictObject({
  label: z.string().min(1),
  vars: propsRecord.optional(),
  patch: z.record(z.string(), propsRecord).optional(),
  overlay: z.string().min(1).optional(),
})

/** 页面 id：kebab-case（需求 1），如 "product-detail" */
const KEBAB_CASE = /^[a-z0-9]+(-[a-z0-9]+)*$/

export const pageConfigSchema = z.strictObject({
  $schema: z.string().optional(),
  id: z.string().regex(KEBAB_CASE, '页面 id 必须是 kebab-case（小写字母、数字与短横线），例如 "product-detail"'),
  title: z.string().min(1),
  dsVersion: z.string().min(1),
  template: surfaceRefSchema,
  vars: propsRecord.optional(),
  slots: slotsSchema,
  overlays: z.record(z.string(), overlaySchema).optional(),
  states: z.record(z.string(), stateSchema).optional(),
})

export type SurfaceRef = z.infer<typeof surfaceRefSchema>
export type Action = z.infer<typeof actionSchema>
export type BlockEntry = z.infer<typeof blockEntrySchema>
export type Overlay = z.infer<typeof overlaySchema>
export type PageState = z.infer<typeof stateSchema>
export type PageConfig = z.infer<typeof pageConfigSchema>
