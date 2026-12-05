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
  {
    // 空态：没有活动（`activities` 允许为空数组）
    name: 'empty',
    label: '空活动列表（空态）',
    render: () => promoActivitiesBlock.render({ activities: [] }, demoBlockContext('promo-activities-empty')),
  },
  {
    // 边界：只有一条活动（真实数据 `coupon.activities` 的第一条）
    name: 'single',
    label: '单条活动',
    render: () =>
      promoActivitiesBlock.render(
        { activities: [{ badge: '满两件', text: '满两件立享8.00折；满3件立享6.50折', gifts: [] }] },
        demoBlockContext('promo-activities-single'),
      ),
  },
  {
    // 多状态：带赠品的活动（真实数据 `coupon.activities` 的绿卡专享那条）
    name: 'with-gifts',
    label: '带赠品（绿卡专享）',
    render: () =>
      promoActivitiesBlock.render(
        {
          activities: [
            {
              badge: '绿卡专享',
              text: '每满12件，赠',
              gifts: [{ name: '叮咚买菜定制元气森林 330ml/瓶', quantity: 'x1' }],
            },
          ],
        },
        demoBlockContext('promo-activities-with-gifts'),
      ),
  },
]
