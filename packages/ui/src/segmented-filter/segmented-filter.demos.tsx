import type { Demo } from '../contract/index.js'
import { SegmentedFilter } from './SegmentedFilter.js'

const ITEMS = [
  { key: 'default', label: '综合' },
  { key: 'price', label: '价格', sortable: true },
  { key: 'sales', label: '销量', sortable: true },
]

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（综合排序，未排序）',
    render: () => <SegmentedFilter items={ITEMS} defaultValue={{ key: 'default', order: 'default' }} onChange={() => {}} />,
  },
  {
    name: 'ascending',
    label: '升序（价格）',
    render: () => <SegmentedFilter items={ITEMS} defaultValue={{ key: 'price', order: 'ascending' }} onChange={() => {}} />,
  },
  {
    name: 'descending',
    label: '降序（价格）',
    render: () => <SegmentedFilter items={ITEMS} defaultValue={{ key: 'price', order: 'descending' }} onChange={() => {}} />,
  },
]
