import { z } from 'zod'
import { blockDef, defineBlockContract } from '../define.js'

const ASSET_PREFIX = '/ddmc-assets/'
const PROPOSAL_IMAGE_PREFIX = '/storage/v1/object/public/proposal-images/'

function hasSafePathSegments(rawPath: string): boolean {
  if (/\\|%2e|%2f|%5c/i.test(rawPath)) return false
  let decoded: string
  try {
    decoded = decodeURIComponent(rawPath)
  } catch {
    return false
  }
  if (decoded.includes('\\')) return false
  return decoded.split('/').every((seg) => seg !== '..' && seg !== '.')
}

/** 校验 DraftBlock 图片地址：仅允许内置素材（/ddmc-assets/ 且无路径穿越）或白名单上传图 */
export function isAllowedDraftImageSrc(src: string): boolean {
  if (src.startsWith(ASSET_PREFIX) && src.length > ASSET_PREFIX.length && hasSafePathSegments(src)) {
    return true
  }
  try {
    const url = new URL(src)
    return (
      url.protocol === 'https:' &&
      url.pathname.startsWith(PROPOSAL_IMAGE_PREFIX) &&
      url.pathname.length > PROPOSAL_IMAGE_PREFIX.length &&
      hasSafePathSegments(url.pathname)
    )
  } catch {
    return false
  }
}

export type DraftElement =
  | { kind: 'text'; content: string; variant?: 'title' | 'subtitle' | 'body' | 'caption' | 'muted'; align?: 'left' | 'center' | 'right' }
  | { kind: 'price'; value: string; origin?: string; member?: string }
  | { kind: 'tag'; label: string; tone?: 'brand' | 'promo' | 'member' | 'neutral' }
  | { kind: 'button'; label: string; variant?: 'primary' | 'secondary' | 'ghost'; toastText?: string }
  | { kind: 'image'; src: string; alt?: string; aspect?: '1:1' | '4:3' | '16:9' }
  | { kind: 'row' | 'stack'; gap?: 'xs' | 'sm' | 'md'; align?: 'start' | 'center' | 'end' | 'stretch'; justify?: 'start' | 'between' | 'center' | 'end'; children: DraftElement[] }

const draftTextSchema = z.strictObject({
  kind: z.literal('text').meta({ label: '元素类型' }),
  content: z.string().trim().min(1).max(200).meta({ label: '文本内容' }),
  variant: z.enum(['title', 'subtitle', 'body', 'caption', 'muted']).default('body').optional().meta({ label: '字号层级' }),
  align: z.enum(['left', 'center', 'right']).optional().meta({ label: '对齐方式' }),
})

const draftPriceSchema = z.strictObject({
  kind: z.literal('price').meta({ label: '元素类型' }),
  value: z.string().trim().min(1).max(16).meta({ label: '现价' }),
  origin: z.string().trim().max(16).optional().meta({ label: '划线原价' }),
  member: z.string().trim().max(16).optional().meta({ label: '会员价' }),
})

const draftTagSchema = z.strictObject({
  kind: z.literal('tag').meta({ label: '元素类型' }),
  label: z.string().trim().min(1).max(24).meta({ label: '标签文案' }),
  tone: z.enum(['brand', 'promo', 'member', 'neutral']).default('brand').optional().meta({ label: '标签色调' }),
})

const draftButtonSchema = z.strictObject({
  kind: z.literal('button').meta({ label: '元素类型' }),
  label: z.string().trim().min(1).max(24).meta({ label: '按钮文案' }),
  variant: z.enum(['primary', 'secondary', 'ghost']).default('primary').optional().meta({ label: '按钮样式' }),
  toastText: z.string().trim().max(60).optional().meta({ label: '点击提示文案' }),
})

const draftImageSchema = z.strictObject({
  kind: z.literal('image').meta({ label: '元素类型' }),
  src: z.string().min(1).max(600).refine(isAllowedDraftImageSrc, '仅允许内置素材（$asset）或已上传的图片地址').meta({ label: '图片地址' }),
  alt: z.string().max(60).optional().meta({ label: '替代文案' }),
  aspect: z.enum(['1:1', '4:3', '16:9']).default('4:3').optional().meta({ label: '图片比例' }),
})

export const draftElementSchema: z.ZodType<DraftElement> = z.lazy(() =>
  z.union([
    draftTextSchema,
    draftPriceSchema,
    draftTagSchema,
    draftButtonSchema,
    draftImageSchema,
    z.strictObject({
      kind: z.enum(['row', 'stack']).meta({ label: '容器方向' }),
      gap: z.enum(['xs', 'sm', 'md']).default('sm').optional().meta({ label: '子项间距' }),
      align: z.enum(['start', 'center', 'end', 'stretch']).default('stretch').optional().meta({ label: '交叉轴对齐' }),
      justify: z.enum(['start', 'between', 'center', 'end']).default('start').optional().meta({ label: '主轴对齐' }),
      children: z.array(draftElementSchema).min(1).max(12).meta({ label: '子元素列表' }),
    }),
  ]),
)

function inspectTree(elements: readonly DraftElement[], depth: number): { count: number; maxDepth: number } {
  let count = 0
  let maxDepth = depth
  for (const el of elements) {
    count += 1
    if (el.kind === 'row' || el.kind === 'stack') {
      const sub = inspectTree(el.children, depth + 1)
      count += sub.count
      if (sub.maxDepth > maxDepth) maxDepth = sub.maxDepth
    }
  }
  return { count, maxDepth }
}

const draftElementsField = z
  .array(draftElementSchema)
  .min(1)
  .max(24)
  .superRefine((elements, ctx) => {
    const { count, maxDepth } = inspectTree(elements, 1)
    if (maxDepth > 3) {
      ctx.addIssue({ code: 'custom', message: `容器嵌套深度 ${maxDepth} 超过上限 3 层` })
    }
    if (count > 24) {
      ctx.addIssue({ code: 'custom', message: `元素总数 ${count} 超过上限 24 个` })
    }
  })
  .meta({ label: '模块内容' })

const rawShape = {
  title: z.string().trim().min(1).max(40).meta({ label: '模块名称' }),
  note: z.string().max(200).optional().meta({ label: '需求备注' }),
  surface: z.enum(['card', 'banner', 'subtle', 'accent']).default('card').meta({ label: '背景样式' }),
  elements: draftElementsField,
}

export const draftBlockPropsSchema = z.strictObject(rawShape)

export const draftBlockDef = blockDef({
  name: 'DraftBlock',
  label: '非标草稿模块',
  version: '1.0.0',
  status: 'draft',
  summary: '当现有标准楼层无法表达新需求时使用的安全声明式草稿模块，全部样式绑定设计系统 Token；嵌套不超过 3 层、总元素不超过 24 个。',
  source: 'packages/blocks/src/draft-block',
  slots: ['content', 'footer'],
  props: draftBlockPropsSchema,
  variants: [
    {
      name: 'promoCard',
      label: '营销卡片草稿',
      props: {
        title: '新增营销卡片',
        note: '用于需求讨论的非标探索模块',
        surface: 'accent',
        elements: [
          {
            kind: 'row',
            justify: 'between',
            align: 'center',
            children: [
              { kind: 'tag', label: '新提案', tone: 'promo' },
              { kind: 'price', value: '19.9', origin: '29.9' },
            ],
          },
          { kind: 'text', content: '限时活动说明文案，双击可直接修改', variant: 'body' },
          { kind: 'button', label: '立即参与', variant: 'primary', toastText: '点击了草稿按钮' },
        ],
      },
    },
    {
      // 多状态：横幅底色（`surface` 枚举取值之一）
      name: 'banner',
      label: '横幅草稿',
      props: {
        title: '新增横幅草稿',
        note: '用于需求讨论的非标探索模块',
        surface: 'banner',
        elements: [
          { kind: 'text', content: '横幅说明文案，双击可直接修改', variant: 'body' },
          { kind: 'button', label: '立即参与', variant: 'primary', toastText: '点击了草稿按钮' },
        ],
      },
    },
    {
      // 多状态：弱化底色（`surface` 枚举取值之一）
      name: 'subtle',
      label: '弱化底色草稿',
      props: {
        title: '新增弱化草稿',
        note: '用于需求讨论的非标探索模块',
        surface: 'subtle',
        elements: [
          { kind: 'text', content: '弱化底色说明文案，双击可直接修改', variant: 'body' },
          { kind: 'button', label: '立即参与', variant: 'primary', toastText: '点击了草稿按钮' },
        ],
      },
    },
    {
      // 多状态：卡片底色（`surface` 的默认值）
      name: 'card',
      label: '卡片底色草稿',
      props: {
        title: '新增卡片草稿',
        note: '用于需求讨论的非标探索模块',
        surface: 'card',
        elements: [
          { kind: 'text', content: '卡片说明文案，双击可直接修改', variant: 'body' },
          { kind: 'button', label: '立即参与', variant: 'primary', toastText: '点击了草稿按钮' },
        ],
      },
    },
  ],
})

export const draftBlockContract = defineBlockContract(draftBlockDef)

export default draftBlockDef
