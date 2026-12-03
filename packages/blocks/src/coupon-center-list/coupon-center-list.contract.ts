import { z } from 'zod'
import { blockDef } from '../define.js'

const couponItemSchema = z.object({
  id: z.string().meta({ label: '券 ID' }),
  status: z.enum(['unused', 'history']).default('unused').meta({ label: '状态分类' }),
  faceType: z.enum(['amount', 'discount', 'brand', 'text']).default('amount').meta({
    label: '面额区样式',
    description: 'amount=¥金额，discount=折扣，brand=品牌遮罩，text=纯文字（兑换券/赠品券/配送券）',
  }),
  faceValue: z.string().meta({ label: '面额展示文案' }),
  faceUnit: z.string().optional().meta({ label: '面额单位（如 折）' }),
  threshold: z.string().optional().meta({ label: '使用门槛' }),
  title: z.string().meta({ label: '券标题' }),
  memberBadge: z.boolean().default(true).meta({ label: '显示绿卡角标' }),
  expiry: z.string().meta({ label: '有效期文案' }),
  urgent: z.boolean().default(false).meta({ label: '是否临期标红' }),
  expandHint: z.string().optional().meta({ label: '膨胀提示文案' }),
  scope: z.string().meta({ label: '底部使用范围说明' }),
  actionMode: z.enum(['use', 'expand', 'used', 'expired']).default('use').meta({ label: '操作按钮类型' }),
  expanded: z.boolean().default(false).meta({ label: '已膨胀状态' }),
  cornerTag: z.string().optional().meta({ label: '右上角角标（如 6 张 / 可叠加）' }),
})

export const couponCenterListProps = z.object({
  activeTab: z.enum(['unused', 'history']).default('unused').meta({ label: '当前筛选页签' }),
  items: z.array(couponItemSchema).meta({ label: '优惠券列表' }),
})

export const couponCenterListDef = blockDef({
  name: 'CouponCenterList',
  label: '优惠券列表',
  version: '1.0.0',
  status: 'draft',
  summary: '我的优惠券页核心列表，覆盖满减膨胀券、隐藏面额券、折扣券、兑换券、赠品券、配送券与历史券形态',
  source: 'packages/blocks/src/coupon-center-list',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25721:192567' },
  props: couponCenterListProps,
  slots: ['content'],
  events: [
    { name: 'usePress', label: '点击去使用', payload: z.object({ id: z.string() }) },
    { name: 'expandPress', label: '点击立即膨胀', payload: z.object({ id: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '未使用列表',
      props: {
        activeTab: 'unused',
        items: [
          {
            id: 'c1',
            status: 'unused',
            faceType: 'amount',
            faceValue: '4',
            threshold: '满 55 元使用',
            title: '4元绿卡会员专享券',
            memberBadge: true,
            expiry: '今日 23:59 到期',
            urgent: true,
            expandHint: '最高可膨胀至 12 元',
            scope: '仅限连续包年抵扣首期会费使用',
            actionMode: 'expand',
          },
          {
            id: 'c2',
            status: 'unused',
            faceType: 'amount',
            faceValue: '12',
            threshold: '满 55 元使用',
            title: '膨胀后的券',
            memberBadge: true,
            expiry: '有效期至 2023-03-13 23:59',
            scope: '仅限连续包年抵扣首期会费使用',
            actionMode: 'use',
            expanded: true,
          },
          {
            id: 'c3',
            status: 'unused',
            faceType: 'discount',
            faceValue: '8.8',
            faceUnit: '折',
            threshold: '满 999 元使用',
            title: '折扣券',
            memberBadge: true,
            expiry: '有效期至 2023-03-13 23:59',
            scope: '仅限连续包年抵扣首期会费使用',
            actionMode: 'use',
          },
          {
            id: 'c4',
            status: 'unused',
            faceType: 'text',
            faceValue: '兑换券',
            threshold: '满 0 元使用',
            title: '兑换券',
            memberBadge: true,
            expiry: '有效期至 2023-03-13 23:59',
            scope: '仅限连续包年抵扣首期会费使用',
            actionMode: 'use',
            cornerTag: '6 张',
          },
        ],
      },
    },
  ],
})
