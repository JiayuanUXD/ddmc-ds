import { vars } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui'
import { CouponCard } from './CouponCard.js'

// 示例容器宽 = 页面里的卡片宽 = 参考机型屏宽 − 左右页边距（layout.screen.width − 2 × space.page.gutter，设计负责人 2026-09-30
// 决定 D-7 起为 390 − 2×9 = 372）。原来写死 357，是旧机型 375 − 2×9（ddds src/dev/component-docs/业务组件.tsx:42-48），接手 T2 修复轮 1（评审 M-7）改为由设计变量推导。
export const demos: Demo[] = [
  {
    name: 'regular-use',
    label: '普通券·去使用',
    render: () => (
      <div style={{ width: `calc(${vars.layout.screen.width} - 2 * ${vars.space.page.gutter})` }}>
        <CouponCard
          amount="8"
          threshold="满 55 元使用"
          title="正大品牌优惠券"
          remainingHint="剩 3 天"
          expiry="有效期至 2026-08-31 23:59"
          scope="限指定商品可用"
          onButtonPress={() => {}}
          onScopePress={() => {}}
        />
      </div>
    ),
  },
  {
    name: 'regular-claim',
    label: '普通券·待领取',
    render: () => (
      <div style={{ width: `calc(${vars.layout.screen.width} - 2 * ${vars.space.page.gutter})` }}>
        <CouponCard
          amount="8"
          threshold="满 55 元使用"
          title="正大品牌优惠券"
          expiry="有效期至 2026-08-31 23:59"
          button="claim"
          onButtonPress={() => {}}
        />
      </div>
    ),
  },
  {
    name: 'member-use',
    label: '会员券·去使用',
    render: () => (
      <div style={{ width: `calc(${vars.layout.screen.width} - 2 * ${vars.space.page.gutter})` }}>
        <CouponCard
          type="member"
          amount="8"
          threshold="满 55 元使用"
          title="正大品牌会员券"
          memberBadge
          expiry="有效期至 2026-08-31 23:59"
          scope="限指定商品可用"
          onButtonPress={() => {}}
          onScopePress={() => {}}
        />
      </div>
    ),
  },
  {
    name: 'member-expanded',
    label: '会员券·已膨胀',
    render: () => (
      <div style={{ width: `calc(${vars.layout.screen.width} - 2 * ${vars.space.page.gutter})` }}>
        <CouponCard
          type="member"
          amount="8"
          threshold="满 55 元使用"
          title="正大品牌会员券"
          memberBadge
          note="已膨胀"
          expanded
          expiry="有效期至 2026-08-31 23:59"
          button="expand"
          onButtonPress={() => {}}
        />
      </div>
    ),
  },
]
