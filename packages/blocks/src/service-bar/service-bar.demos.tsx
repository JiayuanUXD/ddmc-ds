import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { serviceBarBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认',
    render: () =>
      serviceBarBlock.render(
        {
          deliveryLabel: '明日送达',
          deliveryText: '最快明日13:00-13:30送达',
          qualifications: ['食品安全检测报告', '质检报告', '低GI'],
          services: [
            { label: '称重退差价', icon: 'scale' },
            { label: '可切块/可削皮', icon: 'shield' },
            { label: '坏果必退', icon: 'shield' },
          ],
        },
        demoBlockContext('service-bar-demo'),
      ),
  },
]
