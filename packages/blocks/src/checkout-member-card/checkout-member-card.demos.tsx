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
]
