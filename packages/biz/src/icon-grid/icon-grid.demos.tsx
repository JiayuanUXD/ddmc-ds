import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { IconGrid } from './IconGrid.js'

const mockItems = [
  { id: '1', label: '新鲜蔬菜', icon: placeholderImage('新鲜蔬菜', '#10B981', 120, 120), badge: '热卖' },
  { id: '2', label: '时令水果', icon: placeholderImage('时令水果', '#F59E0B', 120, 120) },
  { id: '3', label: '肉禽蛋品', icon: placeholderImage('肉禽蛋品', '#EF4444', 120, 120) },
  { id: '4', label: '海鲜水产', icon: placeholderImage('海鲜水产', '#3B82F6', 120, 120) },
  { id: '5', label: '乳品烘焙', icon: placeholderImage('乳品烘焙', '#8B5CF6', 120, 120) },
  { id: '6', label: '快手熟食', icon: placeholderImage('快手熟食', '#EC4899', 120, 120) },
  { id: '7', label: '粮油调味', icon: placeholderImage('粮油调味', '#D97706', 120, 120) },
  { id: '8', label: '酒水饮料', icon: placeholderImage('酒水饮料', '#06B6D4', 120, 120) },
  { id: '9', label: '休闲零食', icon: placeholderImage('休闲零食', '#6366F1', 120, 120) },
  { id: '10', label: '日用百货', icon: placeholderImage('日用百货', '#64748B', 120, 120) },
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
