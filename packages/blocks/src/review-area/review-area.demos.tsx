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
            avatar: placeholderImage('评价头像', 64, 64),
            nickname: '叮咚优质买家',
            memberYears: '3年',
            stars: 5,
            tags: [
              { label: '回购多次', style: 'green' },
              { label: '超值推荐', style: 'orange' },
            ],
            content: '白萝卜非常新鲜，水分充足，炖汤特别清甜，家里老人小孩都很喜欢吃，包装完好无破损，送货速度非常快，下次还会继续回购！',
            images: [
              placeholderImage('评价晒图1', 200, 200),
              placeholderImage('评价晒图2', 200, 200),
            ],
            date: '2026-09-20',
            location: '上海',
            likes: 12,
          },
        },
        demoBlockContext('review-area-demo'),
      ),
  },
  {
    // 空态：没有评价标签（`tags` 允许为空数组），评价正文取真实数据 `product.review`
    name: 'no-tags',
    label: '无评价标签（空态）',
    render: () =>
      reviewAreaBlock.render(
        {
          totalCount: '999+',
          positiveRate: '99.8%',
          tags: [],
          review: {
            avatar: placeholderImage('评价头像', 64, 64),
            nickname: '优质买家小叮',
            stars: 5,
            tags: [
              { label: '品质保证', style: 'green' },
              { label: '回头客', style: 'orange' },
            ],
            content: '白萝卜非常新鲜，带泥保存，水分很足。炖排骨汤特别清甜，家里老人小孩都爱吃！',
            images: [placeholderImage('评价晒图1', 200, 200), placeholderImage('评价晒图2', 200, 200)],
            date: '2026-09-25',
            likes: 28,
          },
        },
        demoBlockContext('review-area-no-tags'),
      ),
  },
  {
    // 多状态：评价没有晒图（`review.images` 为空数组）
    name: 'no-images',
    label: '无晒图',
    render: () =>
      reviewAreaBlock.render(
        {
          totalCount: '999+',
          positiveRate: '99.8%',
          tags: [
            { label: '新鲜爽口', count: 256 },
            { label: '分量足', count: 189 },
            { label: '包装完好', count: 142 },
          ],
          review: {
            avatar: placeholderImage('评价头像', 64, 64),
            nickname: '优质买家小叮',
            stars: 5,
            tags: [
              { label: '品质保证', style: 'green' },
              { label: '回头客', style: 'orange' },
            ],
            content: '白萝卜非常新鲜，带泥保存，水分很足。炖排骨汤特别清甜，家里老人小孩都爱吃！',
            images: [],
            date: '2026-09-25',
            likes: 28,
          },
        },
        demoBlockContext('review-area-no-images'),
      ),
  },
  {
    // 多状态：评价本身没有标签（`review.tags` 为空数组），楼层级标签照常
    name: 'no-review-tags',
    label: '评价无标签',
    render: () =>
      reviewAreaBlock.render(
        {
          totalCount: '999+',
          positiveRate: '99.8%',
          tags: [
            { label: '新鲜爽口', count: 256 },
            { label: '分量足', count: 189 },
            { label: '包装完好', count: 142 },
          ],
          review: {
            avatar: placeholderImage('评价头像', 64, 64),
            nickname: '优质买家小叮',
            stars: 5,
            tags: [],
            content: '白萝卜非常新鲜，带泥保存，水分很足。炖排骨汤特别清甜，家里老人小孩都爱吃！',
            images: [placeholderImage('评价晒图1', 200, 200), placeholderImage('评价晒图2', 200, 200)],
            date: '2026-09-25',
            likes: 28,
          },
        },
        demoBlockContext('review-area-no-review-tags'),
      ),
  },
]
