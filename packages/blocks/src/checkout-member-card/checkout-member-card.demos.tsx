import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { checkoutMemberCardBlock } from './index.js'

// 接手 T12：示例与契约变体一一同名、props 相同（default＝提单页帧 25720:188930）
export const demos: Demo[] = [
  {
    name: 'default',
    label: '提单页帧（已勾选，25720:188930）',
    render: () =>
      checkoutMemberCardBlock.render(
        checkoutMemberCardBlock.props.parse({
          badgeText: '续费绿卡会员享优惠',
          title: '14天后过期，立即续费年卡会员',
          price: '¥299/年',
          originalPrice: '￥380',
          note: '续费最高送价值39.99元好礼',
          noteHighlight: '39.99元',
          checked: true,
        }),
        demoBlockContext('checkout-member-card-demo-default'),
      ),
  },
  {
    // 多状态：未勾选续费（真实数据 `checkout.memberCard`，checked 取 false）
    name: 'unchecked',
    label: '未勾选续费',
    render: () =>
      checkoutMemberCardBlock.render(
        checkoutMemberCardBlock.props.parse({
          badgeText: '续费绿卡会员享优惠',
          title: '14天后过期，立即续费年卡会员',
          price: '¥299/年',
          originalPrice: '￥380',
          note: '续费最高送价值39.99元好礼',
          noteHighlight: '39.99元',
          checked: false,
        }),
        demoBlockContext('checkout-member-card-demo-unchecked'),
      ),
  },
  {
    // 多状态：不传 originalPrice（可选），不显示原价
    name: 'no-original-price',
    label: '无原价',
    render: () =>
      checkoutMemberCardBlock.render(
        checkoutMemberCardBlock.props.parse({
          badgeText: '续费绿卡会员享优惠',
          title: '14天后过期，立即续费年卡会员',
          price: '¥299/年',
          note: '续费最高送价值39.99元好礼',
          noteHighlight: '39.99元',
          checked: true,
        }),
        demoBlockContext('checkout-member-card-demo-no-original-price'),
      ),
  },
  {
    // 多状态：不传 note 与 noteHighlight（都可选），不显示赠礼说明
    name: 'no-note',
    label: '无赠礼说明',
    render: () =>
      checkoutMemberCardBlock.render(
        checkoutMemberCardBlock.props.parse({
          badgeText: '续费绿卡会员享优惠',
          title: '14天后过期，立即续费年卡会员',
          price: '¥299/年',
          originalPrice: '￥380',
          checked: true,
        }),
        demoBlockContext('checkout-member-card-demo-no-note'),
      ),
  },
]
