import { searchCarouselExamples } from '../search-demo-data.js'
import type { Demo } from '@ddmc-ds/ui'
import { DeviceProvider } from '@ddmc-ds/ui'
import { SearchPromotionCard } from './SearchPromotionCard.js'

export const demos: Demo[] = [
  {
    name: 'card-exchange-carousel',
    label: '搜索促销卡 · card-exchange-carousel',
    render: () => (
      <DeviceProvider size="content">
        <SearchPromotionCard
          layout={'card'}
          kind={'exchange'}
          content={'carousel'}
          products={searchCarouselExamples}
          onPress={() => {}}
          onProductPress={() => {}}
          onCartPress={() => {}}
        />
      </DeviceProvider>
    ),
  },
  {
    name: 'card-bundle-carousel',
    label: '搜索促销卡 · card-bundle-carousel',
    render: () => (
      <DeviceProvider size="content">
        <SearchPromotionCard
          layout={'card'}
          kind={'bundle'}
          content={'carousel'}
          products={searchCarouselExamples}
          onPress={() => {}}
          onProductPress={() => {}}
          onCartPress={() => {}}
        />
      </DeviceProvider>
    ),
  },
  {
    name: 'card-multi-buy-carousel',
    label: '搜索促销卡 · card-multi-buy-carousel',
    render: () => (
      <DeviceProvider size="content">
        <SearchPromotionCard
          layout={'card'}
          kind={'multi-buy'}
          content={'carousel'}
          products={searchCarouselExamples}
          onPress={() => {}}
          onProductPress={() => {}}
          onCartPress={() => {}}
        />
      </DeviceProvider>
    ),
  },
  {
    name: 'card-exchange-static',
    label: '搜索促销卡 · card-exchange-static',
    render: () => (
      <DeviceProvider size="content">
        <SearchPromotionCard
          layout={'card'}
          kind={'exchange'}
          content={'static'}
          products={searchCarouselExamples}
          onPress={() => {}}
          onProductPress={() => {}}
          onCartPress={() => {}}
        />
      </DeviceProvider>
    ),
  },
  {
    name: 'list-exchange-static',
    label: '搜索促销卡 · list-exchange-static',
    render: () => (
      <DeviceProvider size="content">
        <SearchPromotionCard
          layout={'list'}
          kind={'exchange'}
          content={'static'}
          products={searchCarouselExamples}
          onPress={() => {}}
          onProductPress={() => {}}
          onCartPress={() => {}}
        />
      </DeviceProvider>
    ),
  },
  {
    name: 'list-exchange-carousel',
    label: '搜索促销卡 · list-exchange-carousel',
    render: () => (
      <DeviceProvider size="content">
        <SearchPromotionCard
          layout={'list'}
          kind={'exchange'}
          content={'carousel'}
          products={searchCarouselExamples}
          onPress={() => {}}
          onProductPress={() => {}}
          onCartPress={() => {}}
        />
      </DeviceProvider>
    ),
  },
  {
    name: 'list-multi-buy-carousel',
    label: '搜索促销卡 · list-multi-buy-carousel',
    render: () => (
      <DeviceProvider size="content">
        <SearchPromotionCard
          layout={'list'}
          kind={'multi-buy'}
          content={'carousel'}
          products={searchCarouselExamples}
          onPress={() => {}}
          onProductPress={() => {}}
          onCartPress={() => {}}
        />
      </DeviceProvider>
    ),
  },
  {
    name: 'list-bundle-carousel',
    label: '搜索促销卡 · list-bundle-carousel',
    render: () => (
      <DeviceProvider size="content">
        <SearchPromotionCard
          layout={'list'}
          kind={'bundle'}
          content={'carousel'}
          products={searchCarouselExamples}
          onPress={() => {}}
          onProductPress={() => {}}
          onCartPress={() => {}}
        />
      </DeviceProvider>
    ),
  },
]
