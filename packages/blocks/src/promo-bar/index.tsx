import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, Pressable } from '@ddmc-ds/ui'
import type { Demo } from '@ddmc-ds/ui'
import { defineBlock, demoBlockContext } from '../define.js'
import { promoBarDef } from './promo-bar.contract.js'

type RowBadgeData = { label: string; style: 'discount' | 'surge' | 'top' }
type Coupon = { label: string; style: 'gold' | 'red' }

const chipHeight: CSSProperties = { height: vars.size['18'] }
const hairline = (color: string): CSSProperties => ({ borderWidth: vars.size['0-5'], borderStyle: 'solid', borderColor: color })

/**
 * 行首标签：discount=满折（红底白字实心）、surge=膨胀（金色渐变，文案自带"膨胀"前缀）、
 * top=榜单（金色渐变）。ddds 的膨胀/TOP 标签另有斜体艺术字与火焰箭头贴图，属于纯装饰性图形，
 * 新实现简化为纯色渐变胶囊 + 常规字重文字（见 rules.md 的视觉简化说明）。
 */
function RowBadge({ badge }: { badge: RowBadgeData }) {
  if (badge.style === 'top') {
    return (
      <span
        className="type-standard-12 flex w-32 shrink-0 items-center justify-center rounded-2 whitespace-nowrap"
        style={{ ...chipHeight, backgroundImage: vars.promoBar.topTagBg, color: vars.promoBar.topTagText }}
      >
        {badge.label}
      </span>
    )
  }
  if (badge.style === 'surge') {
    return (
      <span
        className="type-standard-11 flex shrink-0 items-center rounded-2 px-4 whitespace-nowrap"
        style={{ ...chipHeight, backgroundImage: vars.promoBar.surgeBg, color: vars.promoBar.surgeText, ...hairline(vars.promoBar.surgeBorder) }}
      >
        {badge.label}
      </span>
    )
  }
  return (
    <span className="type-standard-12 flex shrink-0 items-center rounded-2 px-4 whitespace-nowrap text-inverse" style={{ ...chipHeight, background: vars.promoBar.discountBg }}>
      {badge.label}
    </span>
  )
}

function CouponChip({ coupon }: { coupon: Coupon }) {
  const isGold = coupon.style === 'gold'
  return (
    <span
      className="type-standard-12 flex shrink-0 items-center rounded-2 px-4 whitespace-nowrap"
      style={{
        ...chipHeight,
        background: isGold ? vars.promoBar.goldChipBg : vars.promoBar.redChipBg,
        color: isGold ? vars.promoBar.goldChipText : vars.color.price.default,
        ...hairline(isGold ? vars.promoBar.goldChipBorder : vars.promoBar.redChipBorder),
      }}
    >
      {coupon.label}
    </span>
  )
}

export const promoBarBlock = defineBlock({
  ...promoBarDef,
  render: (props, ctx) => (
    <Pressable onPress={() => ctx.emit('press')} className="mx-page-gutter mt-page-gutter flex flex-col rounded-card bg-card p-card-padding">
      {props.rows.map((row, i) => (
        <div key={`${row.title}-${i}`} className="flex h-36 items-center gap-24">
          <span className="type-standard-14 w-28 shrink-0 whitespace-nowrap text-secondary">{row.title}</span>
          <div className="flex min-w-0 flex-1 items-center gap-6">
            <div className="flex min-w-0 flex-1 items-center gap-6 overflow-hidden">
              {row.badge && <RowBadge badge={row.badge} />}
              {row.text && <span className="type-standard-14 whitespace-nowrap text-primary">{row.text}</span>}
              {row.coupons.map((coupon, j) => (
                <CouponChip key={`${coupon.label}-${j}`} coupon={coupon} />
              ))}
            </div>
            <Icon name="Right 2" size={16} className="icon-tertiary" />
          </div>
        </div>
      ))}
    </Pressable>
  ),
})

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（活动 + 领券 + 榜单）',
    render: () =>
      promoBarBlock.render(
        {
          rows: [
            { title: '活动', badge: { label: '满折', style: 'discount' }, text: '第2件立享7.5折', coupons: [] },
            {
              title: '领券',
              badge: { label: '膨胀 最高至8元', style: 'surge' },
              coupons: [
                { label: '满55减4', style: 'gold' },
                { label: '满30减2', style: 'red' },
              ],
            },
            { title: '榜单', badge: { label: 'TOP', style: 'top' }, text: '水果人气榜第2名', coupons: [] },
          ],
        },
        demoBlockContext('promo-bar-demo'),
      ),
  },
]
