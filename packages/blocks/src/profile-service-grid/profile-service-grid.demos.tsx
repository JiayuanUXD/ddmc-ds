import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { profileServiceGridBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '8项常用服务',
    render: () => {
      const ctx = demoBlockContext('profile-service-grid-demo')
      return profileServiceGridBlock.render(
        {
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
        ctx,
      )
    },
  },
]
