// 节点安全的定义数据（不含 render）。参考 ddds `src/blocks/优惠活动/index.tsx`。
import { z } from 'zod'
import type { BlockDef } from '../define.js'

const giftSchema = z.object({
  name: z.string().meta({ label: '赠品名称' }),
  quantity: z.string().meta({ label: '数量', description: '如"x1"' }),
  image: z.string().optional().meta({ label: '赠品图片' }),
})

const activitySchema = z.object({
  badge: z.string().meta({ label: '标签文字', description: '如"满两件""N元任选""绿卡专享"' }),
  text: z.string().meta({ label: '文案' }),
  gifts: z.array(giftSchema).default([]).meta({ label: '赠品列表' }),
})

export const promoActivitiesProps = z.object({
  activities: z.array(activitySchema).meta({ label: '活动列表' }),
})

export const promoActivitiesDef = {
  name: 'PromoActivities',
  label: '优惠活动',
  version: '1.0.0',
  status: 'draft',
  summary: '优惠面板中展示满减/任选/绿卡专享等优惠活动明细与赠品，底部可查看全部',
  source: 'packages/blocks/src/promo-activities',
  figma: { file: 'An7YbG0EWIpL2ha3r1Wd0B', node: '25708:144137' },
  props: promoActivitiesProps,
  slots: ['content'],
  events: [{ name: 'viewAll', label: '查看全部' }],
  variants: [
    {
      name: 'default',
      label: '默认（满两件 + N元任选 + 绿卡专享）',
      props: {
        activities: [
          { badge: '满两件', text: '满两件立享8.00折；满3件立享6.50折', gifts: [] },
          { badge: 'N元任选', text: '仅需99元，可任选3件', gifts: [] },
          { badge: '绿卡专享', text: '每满12件，赠', gifts: [{ name: '叮咚买菜定制元气森林 330ml/瓶', quantity: 'x1' }] },
        ],
      },
    },
  ],
} satisfies Omit<BlockDef<typeof promoActivitiesProps.shape>, 'render'>
