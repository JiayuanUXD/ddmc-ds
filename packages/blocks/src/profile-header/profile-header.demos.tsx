import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { profileHeaderBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '绿卡会员',
    render: () => {
      const ctx = demoBlockContext('profile-header-demo-default')
      return profileHeaderBlock.render(
        {
          nickname: '叮咚优质会员',
          avatar: placeholderImage('会员头像', '#10B981', 120, 120),
          phone: '138****8888',
          memberType: 'green-card',
          memberTitle: '绿卡会员 · 尊享8大特权',
          memberExpire: '2026-12-31 到期',
          memberActionText: '立即续费',
        },
        ctx,
      )
    },
  },
  {
    name: 'regular',
    label: '普通用户开卡引导',
    render: () => {
      const ctx = demoBlockContext('profile-header-demo-regular')
      return profileHeaderBlock.render(
        {
          nickname: '叮咚新朋友',
          avatar: placeholderImage('新用户', '#3B82F6', 120, 120),
          phone: '139****1234',
          memberType: 'regular',
          memberTitle: '开通绿卡会员 · 年省1280元',
          memberExpire: '限时 88元/年',
          memberActionText: '立即开通',
        },
        ctx,
      )
    },
  },
  {
    name: 'black-gold',
    label: '黑金会员',
    render: () => {
      const ctx = demoBlockContext('profile-header-demo-black-gold')
      return profileHeaderBlock.render(
        {
          nickname: '黑金尊享客户',
          avatar: placeholderImage('黑金头像', '#D97706', 120, 120),
          phone: '136****9999',
          memberType: 'black-gold',
          memberTitle: '黑金会员 · 专属管家履约',
          memberExpire: '专享优先配送与极速退款',
          memberActionText: '查看特权',
        },
        ctx,
      )
    },
  },
]
