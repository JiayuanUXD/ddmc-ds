import { filterImage } from '../search-demo-data.js'
import type { Demo } from '@ddmc-ds/ui'
import { DeviceProvider } from '@ddmc-ds/ui'
import { SearchQuickFilter } from './SearchQuickFilter.js'

export const demos: Demo[] = [
  {
    name: 'default-unselected',
    label: '图片快筛 · default-unselected',
    render: () => (
      <DeviceProvider size="content">
        <SearchQuickFilter image={filterImage} size={'default'} defaultSelected={false} onChange={() => {}} />
      </DeviceProvider>
    ),
  },
  {
    name: 'default-selected',
    label: '图片快筛 · default-selected',
    render: () => (
      <DeviceProvider size="content">
        <SearchQuickFilter image={filterImage} size={'default'} defaultSelected={true} onChange={() => {}} />
      </DeviceProvider>
    ),
  },
  {
    name: 'large-unselected',
    label: '图片快筛 · large-unselected',
    render: () => (
      <DeviceProvider size="content">
        <SearchQuickFilter image={filterImage} size={'large'} defaultSelected={false} onChange={() => {}} />
      </DeviceProvider>
    ),
  },
  {
    name: 'large-selected',
    label: '图片快筛 · large-selected',
    render: () => (
      <DeviceProvider size="content">
        <SearchQuickFilter image={filterImage} size={'large'} defaultSelected={true} onChange={() => {}} />
      </DeviceProvider>
    ),
  },
]
