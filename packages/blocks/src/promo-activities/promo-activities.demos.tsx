import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { promoActivitiesBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（满两件 + N元任选 + 绿卡专享）',
    render: () =>
      promoActivitiesBlock.render(
        {
          activities: [
            { badge: '满两件', text: '满两件立享8.00折；满3件立享6.50折', gifts: [] },
            { badge: 'N元任选', text: '仅需99元，可任选3件', gifts: [] },
            { badge: '绿卡专享', text: '每满12件，赠', gifts: [{ name: '叮咚买菜定制元气森林 330ml/瓶', quantity: 'x1' }] },
          ],
        },
        demoBlockContext('promo-activities-demo'),
      ),
  },
]
