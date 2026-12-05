import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

export const homeBannerProps = z.object({
  image: z.string().meta({ label: 'Banner 图片 URL' }),
  alt: z.string().optional().default('活动 Banner').meta({ label: '图片替代说明' }),
})

export const homeBannerDef = blockDef({
  name: 'HomeBanner',
  label: '首页横幅广告',
  version: '1.0.0',
  status: 'draft',
  summary: '首页横幅广告轮播/单图区块，支持点击跳转营销活动',
  source: 'packages/blocks/src/home-banner',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '19356:26329' },
  props: homeBannerProps,
  slots: ['content'],
  events: [
    { name: 'bannerPress', label: '点击 Banner', payload: z.object({ index: z.number().default(0) }) },
  ],
  variants: [
    {
      name: 'default',
      label: '默认横幅',
      props: {
        image: placeholderImage('生鲜特惠狂欢节', 800, 240),
        alt: '生鲜特惠狂欢节',
      },
    },
    {
      // 多状态：不传 alt，用契约默认的「活动 Banner」（真实首页 `home.banner` 只给图片）
      name: 'no-alt',
      label: '无 alt（用默认文案）',
      props: { image: placeholderImage('生鲜特惠狂欢节', 800, 240) },
    },
    {
      // 异常：alt 很长（无障碍描述较长时的截断与排版）
      name: 'long-alt',
      label: '长 alt 文案（异常）',
      props: {
        image: placeholderImage('生鲜特惠狂欢节', 800, 240),
        alt: '生鲜特惠狂欢节：全场满减与限时抢购同时进行，具体优惠以活动页面规则为准',
      },
    },
  ],
})
