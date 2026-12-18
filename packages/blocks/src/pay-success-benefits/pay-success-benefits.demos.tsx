import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { demoBlockContext } from '../define.js'
import { paySuccessBenefitsBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认',
    render: () =>
      paySuccessBenefitsBlock.render(
        paySuccessBenefitsBlock.props.parse({
          coupons: [
            { id: 'c1', amountInt: '2', amountDec: '.66', countdown: '40:30:12', title: '华东区域鲜花满减券' },
            { id: 'c2', amountInt: '2', amountDec: '.66', countdown: '40:30:12', title: '华东区域鲜花满减券' },
          ],
          activity: {
            id: 'fish',
            image: placeholderImage('活鱼', 120, 120),
            title: '0元领新鲜活鱼',
            subtitle: '快来鱼塘养鱼吧',
          },
          recommendTitle: '猜你喜欢',
        }),
        demoBlockContext('pay-success-benefits-default'),
      ),
  },
  {
    // 空态：没有优惠券（`coupons` 允许为空数组）
    name: 'empty',
    label: '无优惠券（空态）',
    render: () =>
      paySuccessBenefitsBlock.render(
        paySuccessBenefitsBlock.props.parse({
          coupons: [],
          activity: {
            id: 'fish-pond',
            image: placeholderImage('活鱼', 120, 120),
            title: '0元领新鲜活鱼',
            subtitle: '快来鱼塘养鱼吧',
            actionText: '去领取',
          },
          recommendTitle: '猜你喜欢',
        }),
        demoBlockContext('pay-success-benefits-empty'),
      ),
  },
  {
    // 多状态：不传 activity（可选），不显示活动卡
    name: 'no-activity',
    label: '无活动卡',
    render: () =>
      paySuccessBenefitsBlock.render(
        paySuccessBenefitsBlock.props.parse({
          coupons: [
            { id: 'ps-c1', amountInt: '2', amountDec: '.66', countdown: '40:30:12', title: '华东区域鲜花满减券', actionText: '去使用' },
            { id: 'ps-c2', amountInt: '2', amountDec: '.66', countdown: '40:30:12', title: '华东区域鲜花满减券', actionText: '去使用' },
          ],
          recommendTitle: '猜你喜欢',
        }),
        demoBlockContext('pay-success-benefits-no-activity'),
      ),
  },
  {
    // 边界：只有一张优惠券（真实数据 `pay-success.coupons` 的第一项）
    name: 'single-coupon',
    label: '单张优惠券',
    render: () =>
      paySuccessBenefitsBlock.render(
        paySuccessBenefitsBlock.props.parse({
          coupons: [{ id: 'ps-c1', amountInt: '2', amountDec: '.66', countdown: '40:30:12', title: '华东区域鲜花满减券', actionText: '去使用' }],
          recommendTitle: '猜你喜欢',
        }),
        demoBlockContext('pay-success-benefits-single-coupon'),
      ),
  },
]
