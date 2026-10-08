import type { Demo } from '../contract/index.js'
import { NavBar } from './NavBar.js'

export const demos: Demo[] = [
  {
    name: 'standard',
    label: '标准（商详页：返回 + 购物车角标 + 分享）',
    render: () => (
      <NavBar title="商品详情" showCart badge={{ count: 3 }} showShare onBack={() => {}} onCartPress={() => {}} onSharePress={() => {}} />
    ),
  },
  {
    name: 'immersive',
    label: '沉浸式（叠在深色主图上）',
    render: () => (
      <div className="bg-brand-pressed p-9">
        <NavBar appearance="immersive" showCart badge={{ count: 12 }} showShare onBack={() => {}} onCartPress={() => {}} onSharePress={() => {}} />
      </div>
    ),
  },
  {
    name: 'large-title',
    label: '大号标题（提单页，18/22/600）',
    render: () => <NavBar title="确认订单" titleSize="large" onBack={() => {}} />,
  },
  {
    name: 'service',
    label: '右侧客服图标（订单详情，25708:176038）',
    render: () => <NavBar title="订单详情" showService onBack={() => {}} onServicePress={() => {}} />,
  },
  {
    name: 'close-with-right-text',
    label: '关闭 + 右侧文案（筛选面板）',
    render: () => <NavBar leftAction="close" title="筛选" rightText="重置" onBack={() => {}} onRightTextPress={() => {}} />,
  },
  {
    name: 'no-left-action',
    label: '无左操作',
    render: () => <NavBar leftAction="none" title="账号设置" />,
  },
]
