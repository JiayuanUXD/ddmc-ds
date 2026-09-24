import type { ReactNode } from 'react'
import { NavBar } from './NavBar.js'

export interface Demo {
  name: string
  label: string
  render: () => ReactNode
}

export const demos: Demo[] = [
  {
    name: 'standard',
    label: '标准（商详页：返回 + 购物车角标 + 分享）',
    render: () => <NavBar title="商品详情" showCart cartBadge={3} showShare />,
  },
  {
    name: 'immersive',
    label: '沉浸式（叠在深色主图上）',
    render: () => (
      <div className="bg-brand-pressed p-9">
        <NavBar appearance="immersive" showCart cartBadge={12} showShare />
      </div>
    ),
  },
  {
    name: 'close-with-right-text',
    label: '关闭 + 右侧文案（筛选面板）',
    render: () => <NavBar leftAction="close" title="筛选" rightText="重置" />,
  },
  {
    name: 'no-left-action',
    label: '无左侧操作',
    render: () => <NavBar leftAction="none" title="账号设置" />,
  },
]
