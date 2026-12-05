// 节点安全的定义数据（不含 render）。参考设计稿「优惠活动」（Figma AJikPirZmrpaP59L6Gqhnn 25708:144137）。
import { z } from 'zod'
import { blockDef } from '../define.js'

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

export const promoActivitiesDef = blockDef({
  name: 'PromoActivities',
  label: '优惠活动',
  version: '1.0.0',
  status: 'draft',
  summary: '优惠面板中展示满减/任选/绿卡专享等优惠活动明细与赠品，底部可查看全部',
  source: 'packages/blocks/src/promo-activities',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:144137' },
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
    {
      // 空态：没有活动（`activities` 允许为空数组）
      name: 'empty',
      label: '空活动列表（空态）',
      props: { activities: [] },
    },
    {
      // 边界：只有一条活动（真实数据 `coupon.activities` 的第一条）
      name: 'single',
      label: '单条活动',
      props: { activities: [{ badge: '满两件', text: '满两件立享8.00折；满3件立享6.50折', gifts: [] }] },
    },
    {
      // 多状态：带赠品的活动（真实数据 `coupon.activities` 的绿卡专享那条）
      name: 'with-gifts',
      label: '带赠品（绿卡专享）',
      props: {
        activities: [
          { badge: '绿卡专享', text: '每满12件，赠', gifts: [{ name: '叮咚买菜定制元气森林 330ml/瓶', quantity: 'x1' }] },
        ],
      },
    },
  ],
})
