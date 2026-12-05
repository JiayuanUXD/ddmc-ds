import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { homeBannerBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认横幅',
    render: () =>
      homeBannerBlock.render(
        {
          image: placeholderImage('生鲜特惠狂欢节', 800, 240),
          alt: '生鲜特惠狂欢节',
        },
        demoBlockContext('home-banner-demo'),
      ),
  },
  {
    // 多状态：不传 alt，用契约默认的「活动 Banner」（真实首页 `home.banner` 只给图片；经 props.parse 填充默认值）
    name: 'no-alt',
    label: '无 alt（用默认文案）',
    render: () =>
      homeBannerBlock.render(
        homeBannerBlock.props.parse({ image: placeholderImage('生鲜特惠狂欢节', 800, 240) }),
        demoBlockContext('home-banner-no-alt'),
      ),
  },
  {
    // 异常：alt 很长（无障碍描述较长时的截断与排版）
    name: 'long-alt',
    label: '长 alt 文案（异常）',
    render: () =>
      homeBannerBlock.render(
        {
          image: placeholderImage('生鲜特惠狂欢节', 800, 240),
          alt: '生鲜特惠狂欢节：全场满减与限时抢购同时进行，具体优惠以活动页面规则为准',
        },
        demoBlockContext('home-banner-long-alt'),
      ),
  },
]
