import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { homeBannerBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认横幅',
    render: () =>
      homeBannerBlock.render(
        {
          image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800',
          alt: '生鲜特惠狂欢节',
        },
        demoBlockContext('home-banner-demo'),
      ),
  },
]
