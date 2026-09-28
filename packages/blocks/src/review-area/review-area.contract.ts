// 节点安全的定义数据（不含 render）。参考 ddds `src/blocks/评价区/index.tsx`。
import { z } from 'zod'
import { blockDef } from '../define.js'

export const reviewTagSchema = z.object({
  label: z.string().meta({ label: '标签文字' }),
  count: z.union([z.number(), z.string()]).meta({ label: '数量' }),
})

export const reviewItemTagSchema = z.object({
  label: z.string().meta({ label: '标签文字' }),
  style: z.enum(['green', 'orange']).default('green').meta({ label: '标签样式' }),
})

export const reviewItemSchema = z.object({
  avatar: z.string().meta({ label: '头像图片 URL' }),
  nickname: z.string().meta({ label: '用户昵称' }),
  memberYears: z.string().optional().meta({ label: '会员年限角标', description: '如"3年"' }),
  stars: z.number().min(0).max(5).meta({ label: '评价星级（0-5）' }),
  tags: z.array(reviewItemTagSchema).default([]).meta({ label: '评价小标签列表' }),
  content: z.string().meta({ label: '评价正文内容' }),
  images: z.array(z.string()).default([]).meta({ label: '晒图列表' }),
  date: z.string().meta({ label: '评价日期' }),
  location: z.string().optional().meta({ label: '地点/属地', description: '如"上海"' }),
  likes: z.number().default(0).meta({ label: '点赞数' }),
})

export const reviewAreaProps = z.object({
  totalCount: z.string().meta({ label: '评价总数', description: '如"999+"或"128"' }),
  positiveRate: z.string().meta({ label: '好评率', description: '如"99.8%"' }),
  tags: z.array(reviewTagSchema).default([]).meta({ label: '评价分类标签' }),
  review: reviewItemSchema.meta({ label: '单条精选评价' }),
})

const tagPressPayload = z.object({
  tag: z.string().meta({ label: '点击的评价分类标签' }),
})

const reviewPressPayload = z.object({
  nickname: z.string().meta({ label: '点击的评价用户昵称' }),
})

const likePayload = z.object({
  nickname: z.string().meta({ label: '点赞的评价用户昵称' }),
})

export const reviewAreaDef = blockDef({
  name: 'ReviewArea',
  label: '评价区',
  version: '1.0.0',
  status: 'stable',
  summary: '商详页评价楼层：好评率、评价分类标签与单条精选评价卡片（含头像、等级、星级、小标签、正文、晒图与点赞）',
  source: 'packages/blocks/src/review-area',
  figma: { file: 'An7YbG0EWIpL2ha3r1Wd0B', node: '25708:143098' },
  props: reviewAreaProps,
  slots: ['content'],
  events: [
    { name: 'headerPress', label: '点击评价标题行' },
    { name: 'tagPress', label: '点击评价标签', payload: tagPressPayload },
    { name: 'reviewPress', label: '点击精选评价卡', payload: reviewPressPayload },
    { name: 'like', label: '点赞评价', payload: likePayload },
  ],
  variants: [
    {
      name: 'default',
      label: '默认（完整精选评价）',
      props: {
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
    },
  ],
})
