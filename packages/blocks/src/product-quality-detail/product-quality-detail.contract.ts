import { z } from 'zod'
import { blockDef } from '../define.js'

export const productQualityDetailDef = blockDef({
  name: 'ProductQualityDetail',
  label: '商品详情·品质之爱',
  version: '0.1.0',
  status: 'draft',
  summary: '根据「商品详情-有品质之爱（默认）」画板分楼层展示。',
  source: 'packages/blocks/src/product-quality-detail',
  props: z.object({}),
  slots: ['content'],
  events: [
    { name: 'navigate', label: '打开内容', payload: z.object({ to: z.string() }) },
    { name: 'coupons', label: '查看优惠' },
    { name: 'bundle', label: '搭配购买' },
    { name: 'spec', label: '切换规格' },
    { name: 'add', label: '加入购物车' },
  ],
  variants: [{ name: 'default', label: '品质之爱', props: {} }],
})
