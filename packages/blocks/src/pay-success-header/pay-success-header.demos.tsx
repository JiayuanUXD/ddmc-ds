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
  {
    // 多状态：不传 tipText（可选），不显示小贴士
    name: 'no-tip',
    label: '无小贴士',
    render: () =>
      paySuccessHeaderBlock.render(
        paySuccessHeaderBlock.props.parse({
          theme: 'regular',
          title: '支付成功',
          deliveryText: '预计12:30-13:00送达',
        }),
        demoBlockContext('pay-success-header-no-tip'),
      ),
  },
  {
    // 多状态：绿卡会员但不传 savingsText（可选），不显示节省金额
    name: 'member-no-savings',
    label: '绿卡会员、无节省金额',
    render: () =>
      paySuccessHeaderBlock.render(
        paySuccessHeaderBlock.props.parse({
          theme: 'member',
          title: '支付成功',
          deliveryText: '预计12:30-13:00送达，可节省1小时30分钟',
          tipText: '夏天的榴莲放多久才可以拿出来?',
        }),
        demoBlockContext('pay-success-header-member-no-savings'),
      ),
  },
  {
    // 边界：只传必填的 deliveryText
    name: 'minimal',
    label: '仅配送文案',
    render: () =>
      paySuccessHeaderBlock.render(
        paySuccessHeaderBlock.props.parse({ deliveryText: '预计12:30-13:00送达' }),
        demoBlockContext('pay-success-header-minimal'),
      ),
  },
]
