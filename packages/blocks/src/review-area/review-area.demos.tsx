import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { reviewAreaBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（完整精选评价）',
    render: () =>
      reviewAreaBlock.render(
        {
          totalCount: '999+',
          positiveRate: '99.8%',
          tags: [
            { label: '新鲜脆嫩', count: 128 },
            { label: '分量足', count: 86 },
            { label: '包装好', count: 42 },
          ],
          review: {
            avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=64',
            nickname: '叮咚优质买家',
            memberYears: '3年',
            stars: 5,
            tags: [
              { label: '回购多次', style: 'green' },
              { label: '超值推荐', style: 'orange' },
            ],
            content: '白萝卜非常新鲜，水分充足，炖汤特别清甜，家里老人小孩都很喜欢吃，包装完好无破损，送货速度非常快，下次还会继续回购！',
            images: [
              'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=200',
              'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=200',
            ],
            date: '2026-09-20',
            location: '上海',
            likes: 12,
          },
        },
        demoBlockContext('review-area-demo'),
      ),
  },
]
