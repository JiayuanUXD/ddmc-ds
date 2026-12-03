import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { paySuccessHeaderBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'regular',
    label: '普通用户',
    render: () =>
      paySuccessHeaderBlock.render(
        paySuccessHeaderBlock.props.parse({
          theme: 'regular',
          title: '支付成功',
          deliveryText: '预计12:30-13:00送达',
          tipText: '夏天的榴莲放多久才可以拿出来?',
        }),
        demoBlockContext('pay-success-header-regular'),
      ),
  },
  {
    name: 'member',
    label: '绿卡会员',
    render: () =>
      paySuccessHeaderBlock.render(
        paySuccessHeaderBlock.props.parse({
          theme: 'member',
          title: '支付成功',
          deliveryText: '预计12:30-13:00送达，可节省1小时30分钟',
          savingsText: '本单为您节省了5.31元',
          tipText: '夏天的榴莲放多久才可以拿出来?',
        }),
        demoBlockContext('pay-success-header-member'),
      ),
  },
]
