import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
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
            { id: '1', label: '菜豆制品', icon: placeholderImage('菜豆制品', 100, 100) },
            { id: '2', label: '肉禽蛋', icon: placeholderImage('肉禽蛋', 100, 100) },
            { id: '3', label: '水产海鲜', icon: placeholderImage('水产海鲜', 100, 100) },
            { id: '4', label: '水果鲜花', icon: placeholderImage('水果鲜花', 100, 100), badge: { type: 'text', text: '新' } },
            { id: '5', label: '速食冻品', icon: placeholderImage('速食冻品', 100, 100) },
          ],
          columns: 5,
          activePage: 0,
          totalPages: 1,
        },
        demoBlockContext('home-icon-grid-demo'),
      ),
  },
]
