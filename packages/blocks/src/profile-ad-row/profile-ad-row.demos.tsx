import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { profileAdRowBlock } from './index.js'

// 接手 T9 新建。广告图标用占位图（真实页面用 $asset content/assets/profile/ad/ 下的 Figma 导出素材）。
export const demos: Demo[] = [
  {
    name: 'default',
    label: '5 个活动入口（「我的」页）',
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
  {
    // 空态：没有活动入口（`items` 允许为空数组）
    name: 'empty',
    label: '空活动入口（空态）',
    render: () => profileAdRowBlock.render({ items: [] }, demoBlockContext('profile-ad-row-demo-empty')),
  },
  {
    // 边界：只有一个入口（真实数据 `profile.adRow.items` 的第一项）
    name: 'single-item',
    label: '单个入口',
    render: () =>
      profileAdRowBlock.render(
        { items: [{ key: 'fishpond', label: '叮咚鱼塘', image: placeholderImage('鱼塘', 40, 40) }] },
        demoBlockContext('profile-ad-row-demo-single-item'),
      ),
  },
  {
    // 多状态：三个入口（真实数据的前三项）
    name: 'three-items',
    label: '三个入口',
    render: () =>
      profileAdRowBlock.render(
        {
          items: [
            { key: 'fishpond', label: '叮咚鱼塘', image: placeholderImage('鱼塘', 40, 40) },
            { key: 'welfare', label: '福利中心', image: placeholderImage('福利', 40, 40) },
            { key: 'greencard', label: '免费领绿卡', image: placeholderImage('绿卡', 40, 40) },
          ],
        },
        demoBlockContext('profile-ad-row-demo-three-items'),
      ),
  },
]
