import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { profileHeaderBlock } from './index.js'

// 接手 T9：只有「我的」页的过期会员态（黑金、非会员态已按 Q4 删除）。头像用占位图（真实页面用 $asset profile/profile/avatar.png）。
export const demos: Demo[] = [
  {
    name: 'default',
    label: '过期绿卡会员（「我的」页）',
    render: () => {
      const ctx = demoBlockContext('profile-header-demo-default')
      return profileHeaderBlock.render(
        {
          nickname: '豆芽儿',
          avatar: placeholderImage('头像', 96, 96),
          memberYears: '18',
          phone: '130****8876',
          badge: { count: 1 },
          memberStatus: '已过期3天，累计已省¥8000.09',
          memberActionText: '立即开通',
          memberBubbleText: '送20元无门槛券',
        },
        ctx,
      )
    },
  },
  {
    // 多状态：不传 memberYears 与 phone（都是可选），只有昵称、头像与会员状态
    name: 'no-member-years',
    label: '无会员年限与手机号',
    render: () => {
      const ctx = demoBlockContext('profile-header-demo-no-member-years')
      return profileHeaderBlock.render(
        {
          nickname: '豆芽儿',
          avatar: placeholderImage('头像', 96, 96),
          badge: { count: 1 },
          memberStatus: '已过期3天，累计已省¥8000.09',
          memberActionText: '立即开通',
          memberBubbleText: '送20元无门槛券',
        },
        ctx,
      )
    },
  },
  {
    // 异常：消息角标超过上限，显示「99+」
    name: 'badge-overflow',
    label: '角标超过上限（显示 99+）',
    render: () => {
      const ctx = demoBlockContext('profile-header-demo-badge-overflow')
      return profileHeaderBlock.render(
        {
          nickname: '豆芽儿',
          avatar: placeholderImage('头像', 96, 96),
          memberYears: '18',
          phone: '130****8876',
          badge: { count: 128, max: 99 },
          memberStatus: '已过期3天，累计已省¥8000.09',
          memberActionText: '立即开通',
          memberBubbleText: '送20元无门槛券',
        },
        ctx,
      )
    },
  },
  {
    // 多状态：不传 memberBubbleText（可选），不显示开通气泡
    name: 'no-bubble',
    label: '无开通气泡',
    render: () => {
      const ctx = demoBlockContext('profile-header-demo-no-bubble')
      return profileHeaderBlock.render(
        {
          nickname: '豆芽儿',
          avatar: placeholderImage('头像', 96, 96),
          memberYears: '18',
          phone: '130****8876',
          badge: { count: 1 },
          memberStatus: '已过期3天，累计已省¥8000.09',
          memberActionText: '立即开通',
        },
        ctx,
      )
    },
  },
]
