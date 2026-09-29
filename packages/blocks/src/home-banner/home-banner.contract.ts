// 节点安全的定义数据（不含 render）。参考 ddds `src/blocks/Banner/index.tsx`。
import { z } from 'zod'
import { blockDef } from '../define.js'

export const homeBannerProps = z.object({
  image: z.string().meta({ label: 'Banner 图片 URL' }),
  alt: z.string().optional().default('活动 Banner').meta({ label: '图片替代说明' }),
})

export const homeBannerDef = blockDef({
  name: 'HomeBanner',
  label: '首页横幅广告',
  version: '1.0.0',
  status: 'stable',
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
        image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800',
        alt: '生鲜特惠狂欢节',
      },
    },
  ],
})
