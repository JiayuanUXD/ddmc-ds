// 页面配置格式（共享接口 D）的 zod 定义：
// 英文标识符、动作清单（set/increment/toggle/openOverlay/closeOverlay/toast/setState/navigate；
// 没有 dialog——「弹窗」组件尚未接入页面配置），浮层不再是栈而是单个
// 「当前打开的浮层」（closeOverlay 不带 overlay 字段，见 state.ts/PageView.tsx）。
//
// 每个字段都用 `.meta({ description })` 标了中文说明（fix round 1 #4）：`z.toJSONSchema` 会把它
// 转成 JSON Schema 的 `description`，`schema/page.schema.json` 里带着这些说明，编辑器据此在页面
// JSON 里给出悬浮提示，后续 AI 生成页面时也能读到这些说明。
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

export const ACTION_NAMES = ['set', 'increment', 'toggle', 'openOverlay', 'closeOverlay', 'toast', 'setState', 'navigate'] as const

export const actionSchema = z.discriminatedUnion('action', [
  z
    .strictObject({
      action: z.literal('set'),
      var: z.string().min(1).meta({ description: '要赋值的变量名，必须已在 vars 中声明' }),
      value: jsonValue.meta({ description: '新的取值；可以是字面量，也可以是 $var/$mock/$asset/$event 引用' }),
    })
    .meta({ description: 'set：把变量直接赋值为 value' }),
  z
    .strictObject({
      action: z.literal('increment'),
      var: z.string().min(1).meta({ description: '要递增的变量名，必须已在 vars 中声明' }),
      by: z.number().optional().meta({ description: '递增步长；不写默认为 1，传负数可以实现递减' }),
    })
    .meta({ description: 'increment：把变量加上 by（默认 1）' }),
  z
    .strictObject({
      action: z.literal('toggle'),
      var: z.string().min(1).meta({ description: '要取反的布尔变量名，必须已在 vars 中声明' }),
    })
    .meta({ description: 'toggle：把布尔变量取反' }),
  z
    .strictObject({
      action: z.literal('openOverlay'),
      overlay: z.string().min(1).meta({ description: '要打开的浮层名，必须已在 overlays 中声明' }),
    })
    .meta({ description: 'openOverlay：打开一个浮层' }),
  z.strictObject({ action: z.literal('closeOverlay') }).meta({ description: 'closeOverlay：关闭当前打开的浮层' }),
  z
    .strictObject({
      action: z.literal('toast'),
      text: z.string().min(1).meta({ description: '提示文案' }),
    })
    .meta({ description: 'toast：弹出一条轻提示' }),
  z
    .strictObject({
      action: z.literal('setState'),
      state: z.string().min(1).meta({ description: '要切换到的状态名，必须已在 states 中声明' }),
    })
    .meta({ description: 'setState：切换到一个命名状态——变量重置为初始值加该状态的 vars、应用 patch、打开该状态声明的浮层' }),
  z
    .strictObject({
      action: z.literal('navigate'),
      back: z.boolean().optional().meta({ description: '返回来源页；to 为没有来源记录时的兜底页面。返回时不恢复来源页的弹窗状态。' }),
      to: z
        .union([
          z.string().min(1),
          // 整体评审 I-1：与 set 的 value 一样可以取事件载荷（例如一级页 tabChange 的 { "$event": "page" }），运行时取到的必须是非空字符串
          z.strictObject({ $event: z.string().meta({ description: '事件载荷里的字段路径（点分），取到的值作为目标页面' }) }),
        ])
        .meta({ description: '目标页面标识：content/pages/ 下的页面 id（没有对应页面时写中文页名），或 { "$event": "<字段>" } 取事件载荷' }),
    })
    .meta({ description: 'navigate：跳转到另一个页面（阶段 1 尚未实现真正跳转，先弹出提示"将跳转到 <to>"）' }),
])

const surfaceRefSchema = z.strictObject({
  type: z.string().min(1).meta({ description: '骨架注册表键（如 "secondary"、"sheet"）' }),
  props: propsRecord.optional().meta({ description: '传给骨架的参数；值可以是字面量，也可以是 $mock/$asset/$var 引用' }),
  on: z
    .record(z.string(), z.array(actionSchema))
    .optional()
    .meta({ description: '事件名 → 动作列表；骨架 emit 某个事件时按顺序执行对应的动作' }),
})

/** 楼层实例 id：camelCase（需求 1；`docs/conventions/naming.md` §6："页面变量、状态名、楼层实例 id
 * | camelCase"），如 "estimateSingle"（final-fix D6：此前允许 kebab-case，与命名规范不一致） */
const CAMEL_CASE_ID = /^[a-z][a-zA-Z0-9]*$/

export const blockEntrySchema = z.strictObject({
  id: z
    .string()
    .min(1)
    .regex(CAMEL_CASE_ID, '楼层实例 id 必须是 camelCase（小写字母开头，仅包含字母与数字，不能有连字符/下划线），例如 "estimateSingle"')
    .meta({ description: '楼层实例 id，页面内（含所有浮层）必须唯一，camelCase（如 "estimateSingle"）' }),
  type: z.string().min(1).meta({ description: '楼层注册表键（如 "ProductGallery"）' }),
  props: propsRecord.optional().meta({ description: '传给楼层的参数；值可以是字面量，也可以是 $mock/$asset/$var 引用' }),
  visible: z
    .union([z.boolean(), z.strictObject({ $var: z.string().min(1) })])
    .optional()
    .meta({ description: '楼层显隐；可以是布尔字面量，或者 $var 引用' }),
  on: z
    .record(z.string(), z.array(actionSchema))
    .optional()
    .meta({ description: '事件名 → 动作列表；楼层 emit 某个事件时按顺序执行对应的动作' }),
})

const slotsSchema = z
  .record(z.string(), z.array(blockEntrySchema))
  .meta({ description: '骨架各插槽要渲染的楼层列表，键是插槽名（骨架决定有哪些插槽）' })

const overlaySchema = z.strictObject({
  template: surfaceRefSchema.meta({ description: '浮层自己的骨架（通常是 sheet 这类浮层骨架）' }),
  slots: slotsSchema,
})

const stateSchema = z.strictObject({
  label: z.string().min(1).meta({ description: '状态的中文名，供文档站/预览展示' }),
  vars: propsRecord.optional().meta({ description: '切换到这个状态时，在页面初始 vars 基础上覆盖的变量；不是与当前运行时变量合并' }),
  patch: z
    .record(z.string(), propsRecord)
    .optional()
    .meta({ description: '按楼层 id 覆盖 props；键是楼层 id，值与该楼层原有的 props 浅合并' }),
  overlay: z.string().min(1).optional().meta({ description: '切换到这个状态时自动打开的浮层名；不写则不自动打开任何浮层' }),
})

/** 页面 id：kebab-case（需求 1），如 "product-detail" */
const KEBAB_CASE = /^[a-z0-9]+(-[a-z0-9]+)*$/

export const pageConfigSchema = z.strictObject({
  $schema: z.string().optional().meta({ description: 'JSON Schema 地址，供编辑器自动补全；不参与页面渲染' }),
  id: z
    .string()
    .regex(KEBAB_CASE, '页面 id 必须是 kebab-case（小写字母、数字与短横线），例如 "product-detail"')
    .meta({ description: '页面唯一标识，kebab-case（如 "product-detail"），对应 content/pages/<id>/ 目录名' }),
  title: z.string().min(1).meta({ description: '页面标题（中文），供文档站/预览展示，不出现在实际页面里' }),
  dsVersion: z.string().min(1).meta({ description: '页面依赖的设计系统版本号（semver）' }),
  source: z
    .string()
    .min(1)
    .optional()
    .meta({ description: '页面的设计来源（Figma 文件 key 与节点 id），必须能复核' }),
  template: surfaceRefSchema.meta({ description: '页面顶层骨架' }),
  vars: propsRecord.optional().meta({ description: '页面变量的初始值；动作可以读写它们，$var 引用据此解析' }),
  slots: slotsSchema,
  overlays: z
    .record(z.string(), overlaySchema)
    .optional()
    .meta({ description: '页面可以打开的浮层，键是浮层名（openOverlay/setState.overlay 据此引用）' }),
  defaultState:z.string().min(1).optional().meta({description:'默认展示的命名状态；省略时使用页面初始变量和楼层配置'}),
  states: z
    .record(z.string(), stateSchema)
    .optional()
    .meta({ description: '页面可以切换到的命名状态，键是状态名（setState 据此引用）' }),
})

export type SurfaceRef = z.infer<typeof surfaceRefSchema>
export type Action = z.infer<typeof actionSchema>
export type BlockEntry = z.infer<typeof blockEntrySchema>
export type Overlay = z.infer<typeof overlaySchema>
export type PageState = z.infer<typeof stateSchema>
export type PageConfig = z.infer<typeof pageConfigSchema>
