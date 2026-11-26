import { rankingProductExamples, rankingListExamples } from '../search-demo-data.js'
import type { Demo } from '@ddmc-ds/ui'
import { DeviceProvider } from '@ddmc-ds/ui'
import { SearchRankingCard } from './SearchRankingCard.js'

export const demos: Demo[] = [
  {
    name: 'card',
    label: '搜索榜单卡 · card',
    render: () => (
      <DeviceProvider size="content">
        <SearchRankingCard
          layout={'card'}
          products={rankingProductExamples}
          onPress={() => {}}
          onProductPress={() => {}}
        />
      </DeviceProvider>
    ),
  },
  {
    name: 'list',
    label: '搜索榜单卡 · list',
    render: () => (
      <DeviceProvider size="content">
        <SearchRankingCard
          layout={'list'}
          products={rankingListExamples}
          onPress={() => {}}
          onProductPress={() => {}}
        />
      </DeviceProvider>
    ),
  },
]
