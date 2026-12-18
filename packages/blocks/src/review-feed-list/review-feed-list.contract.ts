import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

const reviewDimensionSchema = z.object({
  label: z.string().meta({ label: '维度名（如 口味）' }),
  value: z.string().meta({ label: '评价结果（如 很满意）' }),
})

const reviewItemSchema = z.object({
  id: z.string().meta({ label: '评价 ID' }),
  avatar: z.string().meta({ label: '用户头像' }),
  userName: z.string().meta({ label: '用户昵称' }),
  isVip: z.boolean().default(true).meta({ label: '是否绿卡会员' }),
  tenureTag: z.string().optional().meta({ label: '会员年限标签（如 3年 / 10年）' }),
  date: z.string().meta({ label: '评价日期' }),
  stars: z.number().int().min(1).max(5).default(5).meta({ label: '星级' }),
  repurchaseTag: z.string().optional().meta({ label: '复购标签（如 已购10次以上）' }),
  tasterTag: z.string().optional().meta({ label: '品鉴官标签（如 品鉴官心得）' }),
  isQuality: z.boolean().default(false).meta({ label: '是否优质评价印章' }),
  dimensions: z.array(reviewDimensionSchema).default([]).meta({ label: '维度评分列表' }),
  content: z.string().meta({ label: '评价正文' }),
  photos: z.array(z.string()).default([]).meta({ label: '评价晒图列表' }),
  replyText: z.string().optional().meta({ label: '官方回复文案' }),
  replyTime: z.string().optional().meta({ label: '官方回复时间' }),
  likeText: z.string().meta({ label: '点赞文案（如 1万+ / 抢首赞）' }),
  liked: z.boolean().default(false).meta({ label: '是否已点赞' }),
})

export const reviewFeedListProps = z.object({
  activeFilter: z.string().default('all').meta({ label: '当前筛选 ID' }),
  likedId: z.string().optional().meta({ label: '用户刚点赞的评价 ID' }),
  reviews: z.array(reviewItemSchema).meta({ label: '评价卡片列表' }),
})

export const reviewFeedListDef = blockDef({
  name: 'ReviewFeedList',
  label: '商品评价列表',
  version: '1.0.0',
  status: 'draft',
  summary: '商品评价页核心列表，展示用户头像、会员年限、星级与复购标签、多维满意度、三列晒图、官方回复及点赞互动',
  source: 'packages/blocks/src/review-feed-list',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:150505' },
  props: reviewFeedListProps,
  slots: ['content'],
  events: [{ name: 'likePress', label: '点击点赞', payload: z.object({ id: z.string() }) }],
  variants: [
    {
      name: 'default',
      label: '默认',
      props: {
        activeFilter: 'all',
        reviews: [
          {
            id: 'r1',
            avatar: placeholderImage('头像', 72, 72),
            userName: '豆芽儿',
            isVip: true,
            date: '2023-05-12',
            stars: 5,
            repurchaseTag: '已购10次以上',
            tasterTag: '品鉴官心得',
            isQuality: true,
            dimensions: [
              { label: '口味', value: '很满意' },
              { label: '服务', value: '很满意' },
              { label: '包装', value: '很满意' },
            ],
            content: '用空气炸锅做非常方便，温度开到180度15分钟左右或者190度，微波炉也可以，囤起来！',
            photos: [
              placeholderImage('晒图1', 200, 200),
              placeholderImage('晒图2', 200, 200),
              placeholderImage('晒图3', 200, 200),
            ],
            replyText: '丁小咚回复：亲爱的咚友，很抱歉给您带来不好的体验，还请您原谅，祝您生活愉快~',
            replyTime: '2025-01-01 18:00',
            likeText: '1万+',
            liked: true,
          },
          {
            id: 'r2',
            avatar: placeholderImage('头像', 72, 72),
            userName: '豆芽儿',
            isVip: true,
            tenureTag: '3年',
            date: '2023-05-12',
            stars: 5,
            repurchaseTag: '已购10次以上',
            tasterTag: '品鉴官心得',
            dimensions: [
              { label: '口味', value: '很满意' },
              { label: '服务', value: '很满意' },
              { label: '包装', value: '很满意' },
            ],
            content: '用空气炸锅做非常方便，温度开到180度15分钟左右或者190度，微波炉也可以，囤起来！',
            photos: [],
            likeText: '抢首赞',
            liked: false,
          },
        ],
      },
    },
    {
      // 空态：没有评价（`reviews` 允许为空数组）
      name: 'empty',
      label: '空评价列表（空态）',
      props: { activeFilter: 'all', reviews: [] },
    },
    {
      // 边界：只有一条评价（真实数据 `product-reviews.reviews` 的第一项）
      name: 'single-review',
      label: '单条评价',
      props: {
        activeFilter: 'all',
        reviews: [
          {
            id: 'rv-1',
            avatar: placeholderImage('头像', 72, 72),
            userName: '豆芽儿',
            isVip: true,
            date: '2023-05-12',
            stars: 5,
            repurchaseTag: '已购10次以上',
            tasterTag: '品鉴官心得',
            isQuality: true,
            dimensions: [
              { label: '口味', value: '很满意' },
              { label: '服务', value: '很满意' },
              { label: '包装', value: '很满意' },
            ],
            content: '用空气炸锅做非常方便，温度开到180度15分钟左右或者190度，微波炉也可以，囤起来！',
            photos: [placeholderImage('晒图1', 200, 200), placeholderImage('晒图2', 200, 200), placeholderImage('晒图3', 200, 200)],
            replyText: '丁小咚回复：亲爱的咚友，很抱歉给您带来不好的体验，还请您原谅，祝您生活愉快~',
            replyTime: '2025-01-01 18:00',
            likeText: '1万+',
            liked: true,
          },
        ],
      },
    },
    {
      // 多状态：切到「有图」筛选（真实页面 `product-reviews` 的 `activeFilter` 变量取值之一）
      name: 'with-photo-filter',
      label: '有图筛选',
      props: {
        activeFilter: 'with-photo',
        reviews: [
          {
            id: 'rv-1',
            avatar: placeholderImage('头像', 72, 72),
            userName: '豆芽儿',
            isVip: true,
            date: '2023-05-12',
            stars: 5,
            repurchaseTag: '已购10次以上',
            dimensions: [
              { label: '口味', value: '很满意' },
              { label: '服务', value: '很满意' },
              { label: '包装', value: '很满意' },
            ],
            content: '用空气炸锅做非常方便，温度开到180度15分钟左右或者190度，微波炉也可以，囤起来！',
            photos: [placeholderImage('晒图1', 200, 200), placeholderImage('晒图2', 200, 200)],
            likeText: '1万+',
            liked: false,
          },
        ],
      },
    },
  ],
})
