import type { Demo } from '../contract/index.js'
import type { TabBarItemData } from './TabBar.js'
import { TabBar } from './TabBar.js'

const DEFAULT_ITEMS: TabBarItemData[] = [
  { key: 'home', label: '首页', icon: 'Home' },
  { key: 'category', label: '分类', icon: 'Category' },
  { key: 'eat', label: '吃什么', icon: 'Burger' },
  { key: 'cart', label: '购物车', icon: 'Cart' },
  { key: 'mine', label: '我的', icon: 'User' },
]

const ITEMS_WITH_BADGE: TabBarItemData[] = DEFAULT_ITEMS.map((item) => (item.key === 'cart' ? { ...item, badge: { count: 3 } } : item))

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（5 个标准 tab）',
    render: () => <TabBar items={DEFAULT_ITEMS} defaultValue="home" onChange={() => {}} />,
  },
  {
    name: 'with-badge',
    label: '购物车角标',
    render: () => <TabBar items={ITEMS_WITH_BADGE} defaultValue="home" onChange={() => {}} />,
  },
  {
    name: 'no-home-indicator',
    label: '不显示 Home Indicator',
    render: () => <TabBar items={DEFAULT_ITEMS} defaultValue="home" onChange={() => {}} showHomeIndicator={false} />,
  },
  {
    name: 'selected-mine',
    label: '选中「我的」（对比其余四项的未选中态颜色）',
    render: () => <TabBar items={DEFAULT_ITEMS} defaultValue="mine" onChange={() => {}} />,
  },
  {
    name: 'ddds-six-tab',
    label: 'ddds 6-tab 全标签（iconAsset 精确复刻，fix round 1）',
    render: () => (
      <TabBar
        items={[
          { key: 'home', label: '首页', icon: 'Home', iconAsset: 'home' },
          { key: 'category', label: '分类', icon: 'Category', iconAsset: 'category' },
          { key: 'eat', label: '吃什么', icon: 'Burger', iconAsset: 'eat' },
          { key: 'rank', label: '榜单', iconAsset: 'rank' },
          { key: 'cart', label: '购物车', icon: 'Cart', iconAsset: 'cart' },
          { key: 'mine', label: '我的', icon: 'User', iconAsset: 'mine' },
        ]}
        defaultValue="eat"
        onChange={() => {}}
      />
    ),
  },
  {
    name: 'ddds-with-ai-slot',
    label: 'ddds 5-tab 含 AI 广告位（fix round 1）',
    render: () => (
      <TabBar
        items={[
          { key: 'home', label: '首页', icon: 'Home', iconAsset: 'home' },
          { key: 'category', label: '分类', icon: 'Category', iconAsset: 'category' },
          { key: 'ai', label: 'AI', variant: 'ai' },
          { key: 'cart', label: '购物车', icon: 'Cart', iconAsset: 'cart', badge: { count: 3 } },
          { key: 'mine', label: '我的', icon: 'User', iconAsset: 'mine' },
        ]}
        defaultValue="cart"
        onChange={() => {}}
      />
    ),
  },
]
