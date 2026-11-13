import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { priceExamples } from './price.examples.js'
import { priceMeta } from './price.meta.js'

export const priceContract = defineContract({
  ...priceMeta,
  label: '价格',
  layer: 'biz',
  status: 'draft',
  summary: '商详、单/双列商卡、紧凑商卡及购物车价格，支持划线价、绿卡价、预估价与折算单价',
  figma: { file: 'Uj1oD0tCaUB7X71nbJKpWw', node: '9:1195' },
  source: 'packages/biz/src/price',
  props: z.object({
    value: z.string().meta({
      label: '价格',
      description: '价格数值字符串，如 "38.76"；组件内部按小数点拆分整数与小数，调用方不需要自己拆',
    }),
    size: z.enum(['detail', 'card', 'compact', 'cart', 'settle']).optional().meta({ label: '场景尺寸', description: 'detail=商详；card=单/双列商卡；compact=三列/多列；cart=购物车。不传且仅使用旧参数时保持原默认排版' }),
    layout: z.enum(['inline', 'stacked']).optional().meta({ label: '排版', description: 'inline=单行；stacked=次要价格放第二行' }),
    tone: z.enum(['default', 'member', 'secondary', 'unavailable']).optional().meta({ label: '价格色调', description: 'default=红色；member=绿卡价绿色并带会员标识；secondary=灰色参考售价；unavailable=失效品浅红价' }),
    originalPrice: z.string().optional().meta({ label: '划线原价' }),
    regularPrice: z.string().optional().meta({ label: '对比售价', description: '不划线；与预估价对比时为灰色，绿卡价对比普通售价时为红色' }),
    memberPrice: z.string().optional().meta({ label: '次要绿卡价' }),
    prefix: z.string().optional().meta({ label: '前置标签文案' }),
    prefixStyle: z.enum(['text', 'badge']).optional().meta({ label: '前置标签样式' }),
    estimate: z.string().optional().meta({ label: '预估提示', description: '预估到手、3件预估单价等；不计算金额' }),
    estimatedValue: z.string().optional().meta({ label: '购物车预估价格', description: '购物车第二行的价格数据' }),
    extraPlacement: z.enum(['inline', 'below']).optional().meta({ label: '折算单价位置' }),
    unit: z.string().optional().meta({ label: '单位', description: '计量单位，如 "/份"' }),
    extra: z.string().optional().meta({ label: '附加信息', description: '价格右侧灰色附加信息，如 "约¥33.5/500g"，只放一段文字' }),
  }),
  callbacks: [{ name: 'onEstimatePress', label: '查看预估说明', description: '商详预估参考价格旁的说明入口；未传时仅展示' }],
  variants: [
    { name: 'default', label: '默认（商详首屏售价）', props: { value: '38.76', unit: '/份' } },
    { name: 'with-extra', label: '带折算单价', props: { value: '38.76', unit: '/份', extra: '约¥33.5/500g' } },
    ...priceExamples.map((example) => ({ name: example.name, label: example.label, props: { ...example.props } })),
    { name: 'integer', label: '整数价格（无小数部分）', props: { value: '5' } },
  ],
})
