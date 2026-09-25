import { Button, Tag } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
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
