import { categoryImage } from '../search-demo-data.js'
import type { Demo } from '@ddmc-ds/ui'
import { DeviceProvider } from '@ddmc-ds/ui'
import { SearchSuggestionItem } from './SearchSuggestionItem.js'

export const demos: Demo[] = [
  {
    name: 'query-default',
    label: '搜索联想条目 · query-default',
    render: () => (
      <DeviceProvider size="content">
        <SearchSuggestionItem image={categoryImage} kind={'query'} size={'default'} onSelect={() => {}} />
      </DeviceProvider>
    ),
  },
  {
    name: 'query-large',
    label: '搜索联想条目 · query-large',
    render: () => (
      <DeviceProvider size="content">
        <SearchSuggestionItem image={categoryImage} kind={'query'} size={'large'} onSelect={() => {}} />
      </DeviceProvider>
    ),
  },
  {
    name: 'category-default',
    label: '搜索联想条目 · category-default',
    render: () => (
      <DeviceProvider size="content">
        <SearchSuggestionItem image={categoryImage} kind={'category'} size={'default'} onSelect={() => {}} />
      </DeviceProvider>
    ),
  },
  {
    name: 'category-large',
    label: '搜索联想条目 · category-large',
    render: () => (
      <DeviceProvider size="content">
        <SearchSuggestionItem image={categoryImage} kind={'category'} size={'large'} onSelect={() => {}} />
      </DeviceProvider>
    ),
  },
]
