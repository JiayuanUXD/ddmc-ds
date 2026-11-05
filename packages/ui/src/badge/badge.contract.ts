import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { badgeMeta } from './badge.meta.js'

const TYPES = ['count', 'dot', 'text'] as const
const SIZES = ['large', 'small'] as const

/** 徽标数据形状（CONVENTIONS.md §7）：`CartButton`/`NavBar`/`AddToCartBar`（biz）/`TabBar`
 * （`items[].badge`）等组件的 `badge` prop 统一复用这一个 zod 形状，不各自重新声明一遍——
 * `Badge` props 的子集，不含 `size`/`bordered`/`aria-label`/`className`。TS 类型见
 * `Badge.tsx` 导出的 `BadgeData`（结构上与 `z.infer<typeof badgeDataSchema>` 一致，手动保持同步，
 * 两者都很小、改动概率低，不为此单独引入一个"从 zod 反推 TS 接口"的机制）。 */
export const badgeDataSchema = z.object({
  type: z.enum(TYPES).optional().meta({ label: '类型', description: 'count=数字（默认）、dot=红点、text=文字，同 Badge' }),
  count: z.number().optional().meta({ label: '数量', description: 'type="count" 时显示的数值' }),
  max: z.number().optional().meta({ label: '最大值', description: '超过此值显示「<max>+」；默认 99' }),
  showZero: z.boolean().optional().meta({ label: '数量为 0 时仍显示', description: '默认不显示；传 true 仍显示"0"' }),
  text: z.string().optional().meta({ label: '文字内容', description: 'type="text" 时显示的文字' }),
})

export const badgeContract = defineContract({
  ...badgeMeta,
  label: '徽标',
  layer: 'ui',
  status: 'stable',
  summary: '叠加在 icon、头像、商品图片角落的提示角标，绝对定位于父元素上',
  source: 'packages/ui/src/badge',
  figma: { file: 'An7YbG0EWIpL2ha3r1Wd0B', node: '3787:17741' },
  props: z.object({
    type: z.enum(TYPES).optional().meta({
      label: '类型',
      description: 'Figma variant「类型」：count=数字（默认）、dot=红点、text=文字（对应 Figma 变体「左下直角」，左下角为直角，用于卡片状态角标）',
    }),
    size: z.enum(SIZES).optional().meta({
      label: '尺寸',
      description: 'Figma variant「尺寸」：large=大（默认，搭配 24px 及以上图标）、small=小（搭配 18px 及以下图标）',
    }),
    count: z.number().optional().meta({
      label: '数量',
      description: 'type="count" 时显示的数值；不传时不显示',
    }),
    max: z.number().optional().meta({
      label: '最大值',
      description: 'type="count" 时，数值超过这个上限显示「<max>+」；默认 99',
    }),
    showZero: z.boolean().optional().meta({
      label: '数量为 0 时仍显示',
      description: 'type="count" 且 count 为 0 时，默认不显示（隐藏角标）；传 true 时仍显示「0」',
    }),
    text: z.string().optional().meta({
      label: '文字内容',
      description: 'type="text" 时显示的文字，如"上新啦"；不传则不渲染（Track C：不再用默认文案掩盖缺失数据，与 count 类型不传 count 时的行为对称）',
    }),
    bordered: z.boolean().optional().meta({
      label: '描边',
      description: '是否显示 0.5px 白色内描边；默认 true，可显式传 false 关闭',
    }),
    'aria-label': z.string().optional().meta({
      label: '无障碍名称',
      description:
        'dot 类型默认是装饰性的（aria-hidden，不朗读）；传入后改为朗读这段文案。count 类型溢出（超过 max）时默认已朗读"超过 <max>"，一般不需要传；其余情况文字内容本身就是无障碍名称，可不传',
    }),
  }),
  variants: [
    { name: 'count-large', label: '数字·大', props: { type: 'count', size: 'large', count: 5 } },
    { name: 'count-small', label: '数字·小', props: { type: 'count', size: 'small', count: 5 } },
    { name: 'count-overflow', label: '数字·超过上限（99+）', props: { type: 'count', size: 'large', count: 150 } },
    { name: 'dot-large', label: '红点·大', props: { type: 'dot', size: 'large' } },
    { name: 'dot-small', label: '红点·小', props: { type: 'dot', size: 'small' } },
    { name: 'text-large', label: '文字·大', props: { type: 'text', size: 'large', text: '上新啦' } },
    { name: 'text-small', label: '文字·小', props: { type: 'text', size: 'small', text: '上新啦' } },
    { name: 'bordered', label: '描边（深色背景）', props: { type: 'count', size: 'large', count: 3, bordered: true } },
  ],
})
