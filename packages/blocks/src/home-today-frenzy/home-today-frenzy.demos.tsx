import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { homeTodayFrenzyBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认今日疯抢',
    render: () =>
      homeTodayFrenzyBlock.render(
        {
          session: '14点场',
          countdownHours: 4,
          countdownMinutes: 45,
          countdownSeconds: 26,
          subtitle: '金秋甜柚 低至¥2.8/个',
          flipCount: 3,
          products: [
            { image: placeholderImage('菠菜卷', '#10B981', 200, 200), price: '7.8', originalPrice: '16.9' },
            { image: placeholderImage('沙拉', '#F59E0B', 200, 200), price: '12.8', originalPrice: '22.0' },
            { image: placeholderImage('三明治', '#3B82F6', 200, 200), price: '15.8', originalPrice: '28.0' },
          ],
        },
        demoBlockContext('home-today-frenzy-demo'),
      ),
  },
]
