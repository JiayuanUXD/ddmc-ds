import { vars } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import type { IconGridItem } from './IconGrid.js'
import { IconGrid } from './IconGrid.js'

const mockItems: IconGridItem[] = [
  { id: '1', label: '新鲜蔬菜', icon: placeholderImage('新鲜蔬菜', 120, 120), badge: { type: 'text', text: '热卖' } },
  { id: '2', label: '时令水果', icon: placeholderImage('时令水果', 120, 120) },
  { id: '3', label: '肉禽蛋品', icon: placeholderImage('肉禽蛋品', 120, 120) },
  { id: '4', label: '海鲜水产', icon: placeholderImage('海鲜水产', 120, 120) },
  { id: '5', label: '乳品烘焙', icon: placeholderImage('乳品烘焙', 120, 120) },
  { id: '6', label: '快手熟食', icon: placeholderImage('快手熟食', 120, 120) },
  { id: '7', label: '粮油调味', icon: placeholderImage('粮油调味', 120, 120) },
  { id: '8', label: '酒水饮料', icon: placeholderImage('酒水饮料', 120, 120) },
  { id: '9', label: '休闲零食', icon: placeholderImage('休闲零食', 120, 120) },
  { id: '10', label: '日用百货', icon: placeholderImage('日用百货', 120, 120) },
]

export const demos: Demo[] = [
  {
    name: 'default',
    label: '五列十宫格（默认态）',
    render: () => (
      <div style={{ width: vars.layout.screen.width, padding: '8px 9px', background: vars.color.bg.page }}>
        <IconGrid items={mockItems} columns={5} onSelect={() => {}} />
      </div>
    ),
  },
  {
    name: 'with-indicator',
    label: '带分页指示器',
    render: () => (
      <div style={{ width: vars.layout.screen.width, padding: '8px 9px', background: vars.color.bg.page }}>
        <IconGrid items={mockItems} columns={5} activePage={0} totalPages={2} onSelect={() => {}} />
      </div>
    ),
  },
]
