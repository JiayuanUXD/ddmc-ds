import { DeviceProvider, type Demo } from '@ddmc-ds/ui'
import { vars } from '@ddmc-ds/tokens'
import { searchProductExamples } from '../search-demo-data.js'
import { SearchProductCard } from './SearchProductCard.js'
export const demos: Demo[] = [
  {
    name: 'compact-row',
    label: '搜索活动商品 · compact-row',
    render: () => (
      <DeviceProvider size="content"><div style={{ width: vars.searchPromotionCard.width }}>
        <SearchProductCard
          {...searchProductExamples[0]!}
          layout="compact-row"
          onPress={() => {}}
          onCartPress={() => {}}
        />
      </div></DeviceProvider>
    ),
  },
  {
    name: 'search-tile',
    label: '搜索活动商品 · search-tile',
    render: () => (
      <DeviceProvider size="content"><div style={{ width: vars.productCard.threeColWidth }}>
        <SearchProductCard
          {...searchProductExamples[0]!}
          layout="search-tile"
          onPress={() => {}}
          onCartPress={() => {}}
        />
      </div></DeviceProvider>
    ),
  },
]
