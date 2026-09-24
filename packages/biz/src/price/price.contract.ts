import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'

export const priceContract = defineContract({
  name: 'Price',
  label: '价格',
  layer: 'biz',
  version: '1.0.0',
  status: 'stable',
  summary: '商详首屏等处的 ¥整数.小数/单位 售价',
  props: z.object({
    value: z.string().meta({
      label: '价格',
      description: '价格数值字符串，如 "38.76"；组件内部按小数点拆分整数与小数，调用方不需要自己拆',
    }),
    unit: z.string().optional().meta({ label: '单位', description: '计量单位，如 "/份"' }),
    extra: z.string().optional().meta({ label: '附加信息', description: '价格右侧灰色附加信息，如 "约¥33.5/500g"，只放一段文字' }),
    className: z.string().optional().meta({ label: '类名' }),
  }),
  variants: [
    { name: 'default', label: '默认（商详首屏售价）', props: { value: '38.76', unit: '/份' } },
    { name: 'with-extra', label: '带折算单价', props: { value: '38.76', unit: '/份', extra: '约¥33.5/500g' } },
    { name: 'integer', label: '整数价格（无小数部分）', props: { value: '5' } },
  ],
})
