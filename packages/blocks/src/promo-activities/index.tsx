import { Button, Tag } from '@ddmc-ds/ui'
import type { Demo } from '@ddmc-ds/ui'
import { defineBlock, demoBlockContext } from '../define.js'
import { promoActivitiesDef } from './promo-activities.contract.js'

export const promoActivitiesBlock = defineBlock({
  ...promoActivitiesDef,
  render: (props, ctx) => (
    <div className="px-page-gutter pb-page-gutter">
      <p className="type-header-14 mb-6 text-primary">优惠活动</p>
      <div className="flex flex-col gap-10">
        {props.activities.map((activity, i) => (
          <div key={`${i}-${activity.badge}`} className="flex flex-col gap-6">
            <div className="flex items-start gap-6">
              <Tag variant="solid" color="red" size="18">
                {activity.badge}
              </Tag>
              <span className="type-standard-12 flex-1 text-primary">{activity.text}</span>
            </div>
            {activity.gifts.map((gift, j) => (
              <div key={`${j}-${gift.name}`} className="flex items-center gap-8 pl-12">
                {gift.image && <img src={gift.image} alt="" className="size-32 rounded-4" />}
                <span className="type-standard-12 flex-1 text-secondary">{gift.name}</span>
                <span className="type-standard-12 text-tertiary">{gift.quantity}</span>
              </div>
            ))}
          </div>
        ))}
        <div className="flex justify-center">
          <Button variant="secondary" size="medium" onPress={() => ctx.emit('viewAll')}>
            查看全部
          </Button>
        </div>
      </div>
    </div>
  ),
})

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
