import type { Demo } from '../contract/index.js'
import { DeviceProvider } from '../device/DeviceProvider.js'
import { SegmentedFilter } from './SegmentedFilter.js'

const ITEMS = [
  { key: 'default', label: '综合' },
  { key: 'price', label: '价格', sortable: true },
  { key: 'sales', label: '销量', sortable: true },
]

export const demos: Demo[] = [
{name:'search',label:'搜索原稿 · search',render:()=><DeviceProvider size="content"><SegmentedFilter appearance="search" items={[{key:'relevance',label:'综合'},{key:'sales',label:'销量'},{key:'price',label:'价格',sortable:true}]} defaultValue={{key:'relevance',order:'default'}} onChange={()=>{}}/></DeviceProvider>},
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
  {
    // Track E（PARK-2，final-review.md）：可排序项被选中、但排序状态仍是 default（还没点第二次
    // 绿色（不是"一灰一绿"或"全灰"），此前 3 个 variants 都没有覆盖这个状态。
    name: 'selected-sortable-default',
    label: '选中且可排序·未排序（箭头未激活）',
    render: () => <SegmentedFilter items={ITEMS} defaultValue={{ key: 'price', order: 'default' }} onChange={() => {}} />,
  },
]
