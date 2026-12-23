import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

export const supermarketFloatingProps = z.object({
  couponImage: z.string().optional().meta({ label: '领券入口图片 URL', description: '不传不显示领券入口' }),
  backTopAlwaysVisible: z
    .boolean()
    .optional()
    .default(false)
    .meta({ label: '回顶按钮常显', description: 'true=一直显示（页面状态演示用）；false=页面上滑一段距离后才出现' }),
})

export const supermarketFloatingDef = blockDef({
  name: 'SupermarketFloating',
  label: '超市悬浮入口',
  version: '1.0.0',
  status: 'draft',
  summary: '右下角悬浮的领券入口与回到顶部按钮',
  source: 'packages/blocks/src/supermarket-floating',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '27004:55181' },
  props: supermarketFloatingProps,
  slots: ['footer'],
  events: [{ name: 'couponPress', label: '点击领券入口' }],
  variants: [
    { name: 'coupon', label: '只有领券入口', props: { couponImage: placeholderImage('券', 132, 132) } },
    { name: 'back-top', label: '领券入口与回顶', props: { couponImage: placeholderImage('券', 132, 132), backTopAlwaysVisible: true } },
  ],
})
