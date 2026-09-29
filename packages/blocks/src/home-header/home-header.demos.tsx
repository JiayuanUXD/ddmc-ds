import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { homeHeaderBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认首页头部',
    render: () =>
      homeHeaderBlock.render(
        {
          address: '张建创业工坊',
          site: '唐镇站',
          hotword: '有机鸡蛋',
          showAi: true,
        },
        demoBlockContext('home-header-demo'),
      ),
  },
]
