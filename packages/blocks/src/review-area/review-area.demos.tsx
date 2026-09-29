import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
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
            avatar: placeholderImage('评价头像', '#10B981', 64, 64),
            nickname: '叮咚优质买家',
            memberYears: '3年',
            stars: 5,
            tags: [
              { label: '回购多次', style: 'green' },
              { label: '超值推荐', style: 'orange' },
            ],
            content: '白萝卜非常新鲜，水分充足，炖汤特别清甜，家里老人小孩都很喜欢吃，包装完好无破损，送货速度非常快，下次还会继续回购！',
            images: [
              placeholderImage('评价晒图1', '#10B981', 200, 200),
              placeholderImage('评价晒图2', '#059669', 200, 200),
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
