import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { profileHeaderBlock } from './index.js'

// 接手 T9：只有 ddds 我的.tsx 的过期会员态（黑金、非会员态已按 Q4 删除）。头像用占位图（真实页面用 $asset profile/profile/avatar.png）。
export const demos: Demo[] = [
  {
    name: 'default',
    label: '过期绿卡会员（ddds 我的.tsx）',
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
]
