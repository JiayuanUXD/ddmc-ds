import { z } from 'zod'
import { iconNameSchema } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

export const serviceGridItemSchema = z.object({
  id: z.string().meta({ label: '服务项 ID' }),
  label: z.string().meta({ label: '服务名称，如“优惠券”' }),
  icon: iconNameSchema().meta({ label: '图标名称' }),
  subLabel: z.string().optional().meta({ label: '补充说明，如“3张可用”' }),
})

export const profileServiceGridProps = z.object({
  title: z.string().default('常用工具').meta({ label: '服务网格标题' }),
  items: z.array(serviceGridItemSchema).meta({ label: '服务功能列表' }),
})

export const profileServiceGridDef = blockDef({
  name: 'ProfileServiceGrid',
  label: '常用服务网格',
  version: '1.0.0',
  status: 'draft',
  summary: '个人中心常用功能与服务九宫格入口列表（优惠券、收货地址、客服、设置等）',
  source: 'packages/blocks/src/profile-service-grid',
  props: profileServiceGridProps,
  slots: ['content'],
  events: [
    {
      name: 'itemPress',
      label: '点击服务项',
      payload: z.object({
        id: z.string().meta({ label: '服务项 ID' }),
        label: z.string().meta({ label: '服务名称' }),
      }),
    },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '8项常用服务',
      props: {
        title: '常用工具',
        items: [
          { id: 'coupon', label: '优惠券', icon: 'Coupon 1', subLabel: '3张可用' },
          { id: 'address', label: '收货地址', icon: 'Location' },
          { id: 'service', label: '联系客服', icon: 'Call' },
          { id: 'security', label: '账户安全', icon: 'Lock' },
          { id: 'history', label: '我的足迹', icon: 'Time Circle' },
          { id: 'feedback', label: '意见反馈', icon: 'Comment' },
          { id: 'about', label: '关于叮咚', icon: 'Document' },
          { id: 'settings', label: '系统设置', icon: 'Settings' },
        ],
      },
    },
  ],
})

export default profileServiceGridDef
