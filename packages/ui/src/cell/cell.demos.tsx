import type { ReactNode } from 'react'
import { Cell } from './Cell.js'

export interface Demo {
  name: string
  label: string
  render: () => ReactNode
}

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（文字+箭头，地址列表行）',
    render: () => (
      <div className="w-full">
        <Cell title="家" subtitle="上海市浦东新区XX路XX号" showArrow onPress={() => {}} />
        <Cell title="公司" description="上海市徐汇区XX路XX号" showArrow onPress={() => {}} />
      </div>
    ),
  },
  {
    name: 'with-trailing-info',
    label: '右侧带文字信息',
    render: () => (
      <div className="w-full">
        <Cell title="订单编号" trailingTitle="202601010001" showArrow={false} />
        <Cell title="支付方式" trailingText="推荐" trailingTitle="微信支付" showArrow />
      </div>
    ),
  },
  {
    name: 'button',
    label: '右侧按钮',
    render: () => <Cell title="联系不上时允许放门口" description="开启后骑手可代为放置在门口" trailing="button" buttonText="设置" />,
  },
  {
    name: 'avatar',
    label: '带头像与信息图标',
    render: () => <Cell avatar title="张三" infoIcon subtitle="本人" showArrow />,
  },
]
