import type { Demo } from '../contract/index.js'
import { SelectButton } from './SelectButton.js'

const BASE_OPTIONS = [
  { value: 'a', label: '选项一' },
  { value: 'b', label: '选项二' },
  { value: 'c', label: '选项三' },
]

const ADDRESS_OPTIONS = [
  { value: 'home', label: '张三丨138****0000', subtitle: '上海市浦东新区xx路xx弄xx号' },
  { value: 'company', label: '李四丨139****0000', subtitle: '上海市黄浦区xx路xx号xx楼' },
]

const SLOT_OPTIONS = [
  { value: 'slot-1', label: '今天 10:00-11:00', tag: '最快' },
  { value: 'slot-2', label: '今天 14:00-15:00' },
  { value: 'slot-3', label: '明天 09:00-10:00', disabled: true },
]

export const demos: Demo[] = [
  {
    name: 'unselected',
    label: '未选中',
    render: () => <SelectButton options={BASE_OPTIONS} aria-label="示例选择组" onChange={() => {}} />,
  },
  {
    name: 'selected',
    label: '已选中',
    render: () => <SelectButton options={BASE_OPTIONS} defaultValue="b" aria-label="示例选择组" onChange={() => {}} />,
  },
  {
    name: 'disabled',
    label: '含禁用选项',
    render: () => (
      <SelectButton
        options={[BASE_OPTIONS[0]!, { ...BASE_OPTIONS[1]!, disabled: true }, BASE_OPTIONS[2]!]}
        defaultValue="a"
        aria-label="示例选择组"
        onChange={() => {}}
      />
    ),
  },
  {
    name: 'group-disabled',
    label: '整组禁用',
    render: () => <SelectButton options={BASE_OPTIONS} defaultValue="a" disabled aria-label="示例选择组" onChange={() => {}} />,
  },
  {
    name: 'with-subtitle',
    label: '带副标题（收货地址）',
    render: () => <SelectButton options={ADDRESS_OPTIONS} defaultValue="home" aria-label="选择收货地址" onChange={() => {}} />,
  },
  {
    name: 'with-tag',
    label: '带标签（配送时段）',
    render: () => <SelectButton options={SLOT_OPTIONS} defaultValue="slot-1" aria-label="选择配送时段" onChange={() => {}} />,
  },
  {
    name: 'green-card',
    label: '绿卡主题',
    render: () => <SelectButton options={BASE_OPTIONS} defaultValue="a" type="green-card" aria-label="会员专享配送时段" onChange={() => {}} />,
  },
]
