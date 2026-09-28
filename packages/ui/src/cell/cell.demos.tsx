import type { Demo } from '../contract/index.js'
import { Cell } from './Cell.js'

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
        {/* 订单编号仅供查看：不传 onPress、showArrow 显式为 false，不是可交互行 */}
        <Cell title="订单编号" trailingTitle="202601010001" showArrow={false} />
        {/* showArrow 暗示"可点进入"，因此传 onPress，让整行是真正的可交互控件 */}
        <Cell title="支付方式" trailingText="推荐" trailingTitle="微信支付" showArrow onPress={() => {}} />
      </div>
    ),
  },
  {
    name: 'button',
    label: '右侧按钮',
    render: () => (
      <Cell title="联系不上时允许放门口" description="开启后骑手可代为放置在门口" trailing="button" buttonText="设置" onButtonPress={() => {}} />
    ),
  },
  {
    name: 'avatar',
    label: '带头像与信息图标',
    render: () => <Cell avatar title="张三" infoIcon subtitle="本人" showArrow />,
  },
  {
    name: 'switch',
    label: '右侧开关（设置项）',
    render: () => (
      <Cell title="联系不上时允许放门口" description="开启后骑手可代为放置在门口" trailing="switch" switchChecked onSwitchChange={() => {}} />
    ),
  },
  {
    name: 'select-button',
    label: '右侧单选按钮（地址列表）',
    render: () => (
      <div className="w-full">
        <Cell title="家" subtitle="上海市浦东新区XX路XX号" trailing="select-button" radioState="selected" onRadioPress={() => {}} />
        <Cell title="公司" subtitle="上海市徐汇区XX路XX号" trailing="select-button" radioState="unselected" onRadioPress={() => {}} />
      </div>
    ),
  },
]
