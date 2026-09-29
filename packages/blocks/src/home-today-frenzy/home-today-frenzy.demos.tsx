import type { Demo } from '@ddmc-ds/ui'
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
            { image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=200', price: '7.8', originalPrice: '16.9' },
            { image: 'https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=200', price: '12.8', originalPrice: '22.0' },
            { image: 'https://images.unsplash.com/photo-1534483509719-3feaee7c30da?w=200', price: '15.8', originalPrice: '28.0' },
          ],
        },
        demoBlockContext('home-today-frenzy-demo'),
      ),
  },
]
