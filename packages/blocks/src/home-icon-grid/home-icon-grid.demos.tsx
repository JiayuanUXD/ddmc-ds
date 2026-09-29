import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { homeIconGridBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认首页金刚位',
    render: () =>
      homeIconGridBlock.render(
        {
          items: [
            { id: '1', label: '菜豆制品', icon: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=100' },
            { id: '2', label: '肉禽蛋', icon: 'https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=100' },
            { id: '3', label: '水产海鲜', icon: 'https://images.unsplash.com/photo-1534483509719-3feaee7c30da?w=100' },
            { id: '4', label: '水果鲜花', icon: 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=100', badge: '新' },
            { id: '5', label: '速食冻品', icon: 'https://images.unsplash.com/photo-1541832676-9b763b0239ab?w=100' },
          ],
          columns: 5,
          activePage: 0,
          totalPages: 1,
        },
        demoBlockContext('home-icon-grid-demo'),
      ),
  },
]
