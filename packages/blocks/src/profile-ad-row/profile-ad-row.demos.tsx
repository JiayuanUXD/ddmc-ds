import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { profileAdRowBlock } from './index.js'

// 接手 T9 新建。广告图标用占位图（真实页面用 $asset content/assets/profile/ad/ 下 ddds 的 Figma 导出素材）。
export const demos: Demo[] = [
  {
    name: 'default',
    label: '5 个活动入口（ddds 我的.tsx）',
    render: () =>
      profileAdRowBlock.render(
        {
          items: [
            { key: 'fishpond', label: '叮咚鱼塘', image: placeholderImage('鱼塘', 40, 40) },
            { key: 'welfare', label: '福利中心', image: placeholderImage('福利', 40, 40) },
            { key: 'greencard', label: '免费领绿卡', image: placeholderImage('绿卡', 40, 40) },
            { key: 'invite', label: '邀友领红包', image: placeholderImage('邀友', 40, 40) },
            { key: 'orchard', label: '叮咚果园', image: placeholderImage('果园', 40, 40) },
          ],
        },
        demoBlockContext('profile-ad-row-demo-default'),
      ),
  },
]
