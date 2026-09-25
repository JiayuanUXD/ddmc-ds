import type { Demo } from '@ddmc-ds/ui'
import { CouponCard } from './CouponCard.js'

export const demos: Demo[] = [
  {
    name: 'regular-use',
    label: '普通券·去使用',
    render: () => (
      <div style={{ width: 357 }}>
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
      <div style={{ width: 357 }}>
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
      <div style={{ width: 357 }}>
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
      <div style={{ width: 357 }}>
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
