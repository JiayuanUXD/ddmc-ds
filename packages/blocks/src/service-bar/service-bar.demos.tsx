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
  {
    // 空态：只有配送信息，没有资质与服务项（两项都允许为空数组）
    name: 'no-services',
    label: '仅配送信息（空态）',
    render: () =>
      serviceBarBlock.render(
        { deliveryLabel: '明日送达', deliveryText: '最快明日13:00-13:30送达', qualifications: [], services: [] },
        demoBlockContext('service-bar-no-services'),
      ),
  },
  {
    // 多状态：有服务项、没有资质报告（真实数据 `service` 的三项服务）
    name: 'no-qualifications',
    label: '无资质报告',
    render: () =>
      serviceBarBlock.render(
        {
          deliveryLabel: '明日送达',
          deliveryText: '最快明日13:00-13:30送达',
          qualifications: [],
          services: [
            { label: '称重退差价', icon: 'scale' },
            { label: '可切块/可削皮', icon: 'shield' },
            { label: '坏果必退', icon: 'shield' },
          ],
        },
        demoBlockContext('service-bar-no-qualifications'),
      ),
  },
  {
    // 边界：各一项（真实数据 `service` 的第一项资质与第一项服务）
    name: 'single-service',
    label: '单项资质与单项服务',
    render: () =>
      serviceBarBlock.render(
        {
          deliveryLabel: '明日送达',
          deliveryText: '最快明日13:00-13:30送达',
          qualifications: ['食品安全检测报告'],
          services: [{ label: '称重退差价', icon: 'scale' }],
        },
        demoBlockContext('service-bar-single-service'),
      ),
  },
]
