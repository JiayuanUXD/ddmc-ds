import type { Demo } from '@ddmc-ds/ui'
import { IconGrid } from './IconGrid.js'

const mockItems = [
  { id: '1', label: '新鲜蔬菜', icon: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=120', badge: '热卖' },
  { id: '2', label: '时令水果', icon: 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=120' },
  { id: '3', label: '肉禽蛋品', icon: 'https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=120' },
  { id: '4', label: '海鲜水产', icon: 'https://images.unsplash.com/photo-1534483509719-3feaee7c30da?w=120' },
  { id: '5', label: '乳品烘焙', icon: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=120' },
  { id: '6', label: '快手熟食', icon: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=120' },
  { id: '7', label: '粮油调味', icon: 'https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?w=120' },
  { id: '8', label: '酒水饮料', icon: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=120' },
  { id: '9', label: '休闲零食', icon: 'https://images.unsplash.com/photo-1599490659213-e2b9527bd087?w=120' },
  { id: '10', label: '日用百货', icon: 'https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=120' },
]

export const demos: Demo[] = [
  {
    name: 'default',
    label: '五列十宫格（默认态）',
    render: () => (
      <div style={{ width: 375, padding: '8px 9px', background: '#F5F5F5' }}>
        <IconGrid items={mockItems} columns={5} onItemPress={() => {}} />
      </div>
    ),
  },
  {
    name: 'with-indicator',
    label: '带分页指示器',
    render: () => (
      <div style={{ width: 375, padding: '8px 9px', background: '#F5F5F5' }}>
        <IconGrid items={mockItems} columns={5} activePage={0} totalPages={2} onItemPress={() => {}} />
      </div>
    ),
  },
]
