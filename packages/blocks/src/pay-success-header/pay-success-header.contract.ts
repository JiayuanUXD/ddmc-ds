import { z } from 'zod'
import { blockDef } from '../define.js'

export const paySuccessHeaderProps = z.object({
  theme: z.enum(['regular', 'member']).default('regular').meta({
    label: '头部主题',
    description: 'regular=普通用户浅绿底，member=绿卡会员深绿底',
  }),
  title: z.string().default('支付成功').meta({ label: '状态标题' }),
  deliveryText: z.string().meta({ label: '送达提示文案' }),
  savingsText: z.string().optional().meta({ label: '会员省钱提示' }),
  doneText: z.string().default('完成').meta({ label: '右上角完成文案' }),
  viewOrderText: z.string().default('查看订单').meta({ label: '查看订单按钮文案' }),
  addMoreText: z.string().default('追加商品').meta({ label: '追加商品按钮文案' }),
  tipTag: z.string().default('小贴士').meta({ label: '贴士标签' }),
  tipText: z.string().optional().meta({ label: '贴士内容' }),
})

export const paySuccessHeaderDef = blockDef({
  name: 'PaySuccessHeader',
  label: '支付成功头部',
  version: '1.0.0',
  status: 'draft',
  summary: '支付成功页顶部结果区，支持普通用户与绿卡会员两套视觉、查看订单/追加商品操作与消费小贴士',
  source: 'packages/blocks/src/pay-success-header',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25720:191897' },
  props: paySuccessHeaderProps,
  slots: ['content'],
  events: [
    { name: 'done', label: '点击完成' },
    { name: 'viewOrder', label: '点击查看订单' },
    { name: 'addMore', label: '点击追加商品' },
    { name: 'tipPress', label: '点击小贴士' },
  ],
  variants: [
    {
      name: 'regular',
      label: '普通用户',
      props: {
        theme: 'regular',
        title: '支付成功',
        deliveryText: '预计12:30-13:00送达',
        tipText: '夏天的榴莲放多久才可以拿出来?',
      },
    },
    {
      name: 'member',
      label: '绿卡会员',
      props: {
        theme: 'member',
        title: '支付成功',
        deliveryText: '预计12:30-13:00送达，可节省1小时30分钟',
        savingsText: '本单为您节省了5.31元',
        tipText: '夏天的榴莲放多久才可以拿出来?',
      },
    },
    {
      // 多状态：不传 tipText（可选），不显示小贴士
      name: 'no-tip',
      label: '无小贴士',
      props: {
        theme: 'regular',
        title: '支付成功',
        deliveryText: '预计12:30-13:00送达',
      },
    },
    {
      // 多状态：绿卡会员但不传 savingsText（可选），不显示节省金额
      name: 'member-no-savings',
      label: '绿卡会员、无节省金额',
      props: {
        theme: 'member',
        title: '支付成功',
        deliveryText: '预计12:30-13:00送达，可节省1小时30分钟',
        tipText: '夏天的榴莲放多久才可以拿出来?',
      },
    },
    {
      // 边界：只传必填的 deliveryText
      name: 'minimal',
      label: '仅配送文案',
      props: { deliveryText: '预计12:30-13:00送达' },
    },
  ],
})
