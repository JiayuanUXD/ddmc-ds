import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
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
  status: 'draft',
  summary: '商详页评价楼层：好评率、评价分类标签与单条精选评价卡片（含头像、等级、星级、小标签、正文、晒图与点赞）',
  source: 'packages/blocks/src/review-area',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:143098' },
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
    },
    {
      // 空态：没有评价标签（`tags` 允许为空数组），评价正文取真实数据 `product.review`
      name: 'no-tags',
      label: '无评价标签（空态）',
      props: {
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
    },
    {
      // 多状态：评价没有晒图（`review.images` 为空数组）
      name: 'no-images',
      label: '无晒图',
      props: {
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
    },
    {
      // 多状态：评价本身没有标签（`review.tags` 为空数组），楼层级标签照常
      name: 'no-review-tags',
      label: '评价无标签',
      props: {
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
    },
  ],
})
