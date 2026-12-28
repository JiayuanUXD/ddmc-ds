import React, { useState } from 'react'
import { StatusBar, Icon, CartButton } from '@ddmc-ds/ui'
import { Price, RankBanner } from '@ddmc-ds/biz'
import { vars } from '@ddmc-ds/tokens'
const groups = ['全部', '果蔬鲜花', '预制菜面点', '肉禽水产', '休百粮油']
const category: Record<string, number> = { 'gc-vp1': 1, 'gc-vp2': 3, 'gc-vp3': 1, oil: 4, cod: 3, coffee: 4, berry: 1 }
export function Exclusive({
  products,
  back,
}: {
  products: { id: string; title: string; image: string }[]
  back: () => void
}) {
  const [group, setGroup] = useState<number | null>(null)
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [opened, setOpened] = useState(true)
  const [cart, setCart] = useState(false)
  const items = products.filter((p) => (cart ? (counts[p.id] ?? 1) > 0 : group===null || group===0 || (group===1 ? ['gc-vp1','gc-vp2','gc-vp3','oil','berry'].includes(p.id) : category[p.id]===group)))
  return (
    <div
      className="absolute inset-x-0 top-0 flex flex-col bg-card"
      style={{ bottom: `calc(${vars.layout.safeArea.bottom} + ${vars.size['44']})`, zIndex: vars.z.dropdown }}
    >
      <div style={{ flexShrink:0,background: 'var(--green-card-header-badge-ink)', color: vars.profileHeader.statusColor }}>
        <StatusBar density="compact" theme="light" />
        <div className="flex items-center justify-between type-header-16" style={{ height: vars.size['42'], paddingInline: vars.space['10'] }}>
          <button aria-label="返回" onClick={cart ? () => setCart(false) : back}>
            <Icon name="Left 2" size={24} />
          </button>
          {cart ? '购物车' : '绿卡专享价'}
          <button aria-label="购物车" onClick={() => setCart(!cart)}>
            <Icon name="Cart2" size={24} />
          </button>
        </div>
        {!cart && (
          <div className="flex items-center justify-between type-header-14" style={{ height: vars.size['44'], paddingInline: vars.space['12'] }}>
            {groups.map((g, i) => (
              <button
                key={g}
                aria-pressed={(group ?? 1) === i}
                style={
                  (group ?? 1) === i
                    ? {
                        background: vars.profileHeader.statusColor,
                        color: vars.greenCardHeader.badgeInk,
                        borderRadius: vars.radius['16'],
                        padding: 'var(--space-2) var(--space-9)',
                      }
                    : {}
                }
                onClick={() => setGroup(i)}
              >
                {g}
              </button>
            ))}
          </div>
        )}
      </div>
      <div key={String(group) + String(cart)} className="overflow-y-auto" style={{ paddingInline: vars.space['12'] }}>
        {!items.length && (
          <div className="text-center text-tertiary" style={{ padding: vars.space['32'] }}>
            暂无专享商品
          </div>
        )}
        {items.map((p) => {
          const first = p.id === 'gc-vp1',
            promo = first || p.id === 'gc-vp2' || p.id === 'gc-vp3',
            n = counts[p.id] ?? 1
          return (
            <article
              key={p.id}
              className="gc-price-row flex type-standard-11"
              style={{ padding: 'var(--space-10) var(--space-6) var(--space-12) 0', gap: vars.space['9'], borderBottom: 'var(--size-1) solid ' + vars.color.border.divider }}
            >
              <div className="relative shrink-0" style={{ width: 'var(--product-card-single-col-image-size)' }}>
                <img src={p.image} alt="" style={{ width: 'var(--product-card-single-col-image-size)', height: 'var(--product-card-single-col-image-size)', objectFit: 'contain' }} />
                {first && (
                  <span
                    className="absolute top-0 right-0 text-inverse type-header-10"
                    style={{
                      background: vars.color.status.info,
                      paddingInline: vars.space['4'],
                      borderRadius: vars.radius['3'],
                    }}
                  >
                    冷鲜
                  </span>
                )}
              </div>
              <div className="flex flex-col flex-1" style={{ gap: vars.space['6'], color: vars.color.brand.default }}>
                <div className="type-standard-14 text-primary">
                  <span
                    className="gc-new type-header-10 text-inverse"
                    style={{ background: vars.color.status.error, borderRadius: vars.radius['3'], padding: 'var(--space-1) var(--space-3)' }}
                  >
                    新品
                  </span>{' '}
                  {p.id === 'oil' ? '润年冷榨有机山茶油 2L/瓶' : p.title}
                </div>
                <div>
                  {first && <span className="gc-star">五星</span>} 利益点｜利益点｜利益点
                </div>
                {promo && (
                  <div className="text-price">
                    {first && (
                      <button
                        className="float-right text-tertiary"
                        aria-label="商品详情"
                        onClick={() => setOpened(!opened)}
                      >
                        {opened ? '⌄' : '⌃'}
                      </button>
                    )}
                    {first && (
                      <span className="gc-chip" style={{ color: vars.color.brand.default }}>
                        明日送达
                      </span>
                    )}{' '}
                    <span className="gc-chip">特惠</span>{' '}
                    <span className="gc-chip">
                      <b>省</b>省1.8元
                    </span>
                  </div>
                )}
                {promo && p.id !== 'gc-vp3' && (!first || opened) && (
                  <span style={{ color: 'var(--product-card-order-count-text)' }}>2.1万人已下单</span>
                )}
                {first && opened && <span>9月12日生产</span>}
                <div className="flex items-center justify-between">
                  <Price size="card" layout="stacked" tone="member" value="217.55" regularPrice="259.55" unit="/份" />
                  <CartButton
                    size="large"
                    badge={{ count: n }}
                    onPress={() => setCounts({ ...counts, [p.id]: n + 1 })}
                  />
                </div>
                {first && (
                  <div className="gc-list-rank"><RankBanner text={<>蔬菜榜第<span className="text-price">1</span>名</>}/></div>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
