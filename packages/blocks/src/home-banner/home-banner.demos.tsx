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
          image: placeholderImage('生鲜特惠狂欢节', '#10B981', 800, 240),
          alt: '生鲜特惠狂欢节',
        },
        demoBlockContext('home-banner-demo'),
      ),
  },
]
