import type { Demo } from '@ddmc-ds/ui'
import { DeviceProvider } from '@ddmc-ds/ui'
import { searchProductExamples } from '../search-demo-data.js'
import { SearchField } from './SearchField.js'
export const demos: Demo[] = [
  {
    name: 'idle',
    label: '搜索 · idle',
    render: () => (
      <DeviceProvider size="content">
        <SearchField
          mode="idle"
          defaultValue=""
          badge={{ count: 10 }}
          onSearch={() => {}}
          onChange={() => {}}
          onBackPress={() => {}}
          onCartPress={() => {}}
          onLayoutPress={() => {}}
          onVoicePress={() => {}}
        />
      </DeviceProvider>
    ),
  },
  {
    name: 'editing',
    label: '搜索 · editing',
    render: () => (
      <DeviceProvider size="content">
        <SearchField
          mode="editing"
          defaultValue="酸奶"
          badge={{ count: 10 }}
          onSearch={() => {}}
          onChange={() => {}}
          onBackPress={() => {}}
          onCartPress={() => {}}
          onLayoutPress={() => {}}
          onVoicePress={() => {}}
        />
      </DeviceProvider>
    ),
  },
  {
    name: 'results',
    label: '搜索 · results',
    render: () => (
      <DeviceProvider size="content">
        <SearchField
          mode="results"
          defaultValue="酸奶"
          badge={{ count: 10 }}
          onSearch={() => {}}
          onChange={() => {}}
          onBackPress={() => {}}
          onCartPress={() => {}}
          onLayoutPress={() => {}}
          onVoicePress={() => {}}
        />
      </DeviceProvider>
    ),
  },
]
