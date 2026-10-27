import type { Demo } from '../contract/index.js'
import type { TabBarItemData } from './TabBar.js'
import { TabBar } from './TabBar.js'

/** 五个一级页底部导航的标准 tab：全部走 `iconAsset` 精确复刻路径（设计负责人 2026-10-27 决定：
 * 底部导航统一用精确复刻版本——首页/分类/吃什么/购物车/我的）。组件文档的默认示例与 App 页面
 * 用同一套数据结构，避免「文档里的默认样式」和页面不一致。 */
const EXACT_ITEMS: TabBarItemData[] = [
  { key: 'home', label: '首页', icon: 'Home', iconAsset: 'home' },
  { key: 'category', label: '分类', icon: 'Category', iconAsset: 'category' },
  { key: 'eat', label: '吃什么', icon: 'Burger', iconAsset: 'eat' },
  { key: 'cart', label: '购物车', icon: 'Cart', iconAsset: 'cart' },
  { key: 'mine', label: '我的', icon: 'User', iconAsset: 'mine' },
]

/** 通用配色路径（`icon`/`selectedIcon`，24px 单色线性图标）：只给精确复刻的 6 个标准 tab 之外的
 * 图标兜底，见 rules.md「决策：选中态视觉改由颜色区分」——App 的五个一级页不用这条路径。 */
const GENERIC_ITEMS: TabBarItemData[] = [
  { key: 'home', label: '首页', icon: 'Home' },
  { key: 'category', label: '分类', icon: 'Category' },
  { key: 'eat', label: '吃什么', icon: 'Burger' },
  { key: 'cart', label: '购物车', icon: 'Cart' },
  { key: 'mine', label: '我的', icon: 'User' },
]

const ITEMS_WITH_BADGE: TabBarItemData[] = EXACT_ITEMS.map((item) => (item.key === 'cart' ? { ...item, badge: { count: 3 } } : item))

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（5 个精确复刻 tab，App 一级页同款）',
    render: () => <TabBar items={EXACT_ITEMS} defaultValue="home" onChange={() => {}} />,
  },
  {
    name: 'with-badge',
    label: '购物车角标',
    render: () => <TabBar items={ITEMS_WITH_BADGE} defaultValue="home" onChange={() => {}} />,
  },
  {
    name: 'no-home-indicator',
    label: '不显示 Home Indicator',
    render: () => <TabBar items={EXACT_ITEMS} defaultValue="home" onChange={() => {}} showHomeIndicator={false} />,
  },
  {
    name: 'selected-mine',
    label: '选中「我的」（对比其余四项的未选中态）',
    render: () => <TabBar items={EXACT_ITEMS} defaultValue="mine" onChange={() => {}} />,
  },
  {
    name: 'generic-icons',
    label: '通用配色路径（`icon`/`selectedIcon` 兜底，非精确复刻）',
    render: () => <TabBar items={GENERIC_ITEMS} defaultValue="home" onChange={() => {}} />,
  },
  {
    name: 'six-tab',
    label: '6-tab 全标签（含榜单，精确复刻）',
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
    name: 'with-ai-slot',
    label: '5-tab 含 AI 广告位（可选能力，App 一级页不再使用）',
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
