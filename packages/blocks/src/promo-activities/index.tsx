import { Button, Tag } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { promoActivitiesDef } from './promo-activities.contract.js'

export const promoActivitiesBlock = defineBlock({
  ...promoActivitiesDef,
  render: (props, ctx) => {
    // final-fix D4：viewAll 未绑定时 Button 不传 onPress——Track B 之后 Button 自己会渲染成不可交互
    // 的 <span>（视觉不变），不需要楼层自己判断要不要渲染按钮（P1-R11）。
    const viewAll = ctx.handler('viewAll')
    return (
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
            <Button variant="secondary" size="medium" onPress={viewAll && (() => viewAll())}>
              查看全部
            </Button>
          </div>
        </div>
      </div>
    )
  },
})
