import { Exclusive } from './exclusive.js'
import { Account } from './account.js'
import { Payment, plans, bubble } from './payment.js'
import './payment.css'
import React, { useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { greenCardTabBarDef } from './green-card-tab-bar.contract.js'

const TABS = [
  { key: 'home' as const, label: '绿卡首页', icon: 'Home' as const },
  { key: 'price' as const, label: '专享价', icon: 'Member price outline' as const },
  { key: 'bill' as const, label: '省钱账单', icon: 'Receipt' as const },
  { key: 'mine' as const, label: '我的绿卡', icon: 'User' as const },
]

export const greenCardTabBarBlock = defineBlock({
  ...greenCardTabBarDef,
  render: (props, ctx) => {
    const onTabChange = ctx.handler('tabChange')

    return (
      <GreenCardFooter
        {...props}
        dismiss={ctx.handler('dismissPayment')}
        goods={[
          ...(props.products ?? []),
          ...[...(props.extras ?? []), ...(props.trials ?? [])].filter((p) =>
            ['oil', 'berry', 'cod', 'coffee'].includes(p.id),
          ),
        ]}
        onTabChange={onTabChange}
        onEnroll={ctx.handler('enroll')}
      />
    )
  },
})

function GreenCardFooter({
  paymentOpen,
  dismiss,
  goods,
  activeTab,
  membership,
  onTabChange,
  onEnroll,
}: {
  goods: { id: string; title: string; image: string }[]
  paymentOpen?: boolean
  dismiss?: () => void
  activeTab: 'home' | 'day' | 'price' | 'bill' | 'mine'
  membership?: 'guest' | 'member' | 'expired'
  onTabChange?: (event: { tab: 'home' | 'day' | 'price' | 'bill' | 'mine' }) => void
  onEnroll?: () => void
}) {
  const [plan, setPlan] = useState('连续包年')
  const [accepted, setAccepted] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [method, choose] = useState('支付宝支付')
  const bar = React.useRef<HTMLDivElement>(null)
  const price = Boolean(membership && activeTab === 'price')
  const cmsPage = !!membership && (activeTab === 'day' || activeTab === 'bill')
  const mine = Boolean(membership && activeTab === 'mine')
  const jump = (id: string) => {
    const root = bar.current?.closest('[data-part="secondary-fixed-footer"]')?.parentElement
    onTabChange?.({ tab: 'home' })
    requestAnimationFrame(() => {
      const scroll = root?.querySelector<HTMLElement>('[data-part="secondary-scroll-content"]')
      const target = root?.querySelector<HTMLElement>(`[data-benefit="${id}"]`)
      const nav = root?.querySelector<HTMLElement>('nav[aria-label="会员权益"]')?.parentElement
      if (scroll && target)
        scroll.scrollTop +=
          target.getBoundingClientRect().top - scroll.getBoundingClientRect().top - (nav?.offsetHeight ?? 0)
    })
  }
  React.useEffect(() => {
    const scroll = bar.current
      ?.closest('[data-part="secondary-fixed-footer"]')
      ?.parentElement?.querySelector<HTMLElement>('[data-part="secondary-scroll-content"]')
    if (!scroll || (!mine && !price && !cmsPage)) return
    // 弹层归还焦点时，仅允许商品列表滚动，避免带动设备外框。
    const device = scroll.parentElement?.parentElement
    const resetFrame = () => {
      if (device?.scrollTop) device.scrollTop = 0
    }
    resetFrame()
    device?.addEventListener('scroll', resetFrame)
    scroll.inert = true
    return () => {
      device?.removeEventListener('scroll', resetFrame)
      scroll.inert = false
    }
  }, [mine, price, cmsPage])
  const selected = plans.find((option) => option.label === plan) ?? plans[0]
  const showEnrollment = membership === 'guest' || membership === 'expired'
  const tabs = showEnrollment
      ? [TABS[0], { key: 'day' as const, label: '会员日', icon: 'Calendar' as const }, ...TABS.slice(1)]
      : TABS

  return (
    <>
      {cmsPage && <section aria-label={activeTab === 'day' ? '会员日' : '省钱账单'} className="absolute inset-0 bg-card" style={{zIndex:vars.z.dropdown,paddingTop:vars.layout.safeArea.top}}><button type="button" aria-label="返回绿卡首页" className="flex items-center justify-center" style={{width:vars.size['44'],height:vars.size['44']}} onClick={()=>onTabChange?.({tab:'home'})}><Icon name="Left 2" size={24}/></button></section>}
      {price && <Exclusive products={goods} back={() => onTabChange?.({ tab: 'home' })} />}
      {mine && <Account back={() => onTabChange?.({ tab: 'home' })} jump={jump} renew={() => setExpanded(true)} />}
      {membership && typeof document !== 'undefined' && (
        <Payment
          visible={expanded || !!paymentOpen}
          close={() => {
            setExpanded(false)
            if (paymentOpen) dismiss?.()
          }}
          plan={plan}
          select={setPlan}
          accepted={accepted}
          agree={setAccepted}
          method={method}
          choose={choose}
          pay={onEnroll}
        />
      )}
      {showEnrollment && !mine && !price && !cmsPage && (
        <section
          className="bg-card flex flex-col"
          style={{
            borderTopLeftRadius: vars.radius.card,
            borderTopRightRadius: vars.radius.card,
            padding: vars.space['12'],
            paddingBottom: vars.space['6'],
            gap: vars.space['10'],
            boxShadow: vars.shadow.level2,
          }}
        >
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="flex justify-between type-standard-11 text-tertiary"
            aria-expanded={expanded}
          >
            <span>
              {plan.endsWith('卡会员')
                ? `${plan}，到期不自动续费`
                : `到期按${selected.price}元/${plan === '连续包年' ? '年' : '季'}自动续费，可随时关闭`}
            </span>
            <span className="flex items-center">
              {expanded ? '收起' : '展开'}
              <Icon name={expanded ? 'Down 2' : 'Up 2'} size={16} />
            </span>
          </button>

          <div
            className="flex overflow-x-auto"
            style={{ gap: vars.space['6'], paddingTop: vars.space['6'], scrollbarWidth: 'none' }}
          >
            {plans.map((option) => (
              <button
                key={option.label}
                type="button"
                aria-pressed={plan === option.label}
                onClick={() => setPlan(option.label)}
                className="relative shrink-0 type-standard-12"
                style={{
                  padding: vars.space['9'],
                  borderRadius: vars.radius['9'],
                  border: `${vars.size['1']} solid ${plan === option.label ? vars.profileHeader.statusColor : 'transparent'}`,
                  background: plan === option.label ? vars.couponCard.memberBg : vars.color.bg.page,
                }}
              >
                {option.offer && (
                  <span
                    className="absolute left-0 type-standard-10 text-inverse"
                    style={{
                      top: `calc(-1 * ${vars.space['6']})`,
                      ...bubble,
                      padding: vars.space['2'],
                    }}
                  >
                    {option.offer}
                  </span>
                )}
                {option.label} <strong className="type-price-16"><span className="gc-yen">¥</span>{option.price}</strong>
              </button>
            ))}
          </div>
          <p className="type-standard-11 text-secondary flex items-center" style={{ gap: vars.space['5'] }}>
            <span className="text-tertiary">支付方式</span>
            <button
              type="button"
              className="flex items-center"
              style={{ gap: vars.space['5'] }}
              onClick={() => setExpanded(true)}
            >
              {method} {method === '抖音支付' && <span className="text-price">本单立减10–30元</span>}
              <Icon name="Up 2" size={12} />
            </button>
          </p>
          <button
            type="button"
            disabled={!accepted}
            onClick={onEnroll}
            className="flex justify-between items-center type-header-14"
            style={{
              background: vars.couponCard.memberButtonBg,
              borderRadius: vars.radius.full,
              overflow: 'hidden',
              color: vars.profileHeader.actionColor,
              paddingRight: vars.space['18'],
            }}
          >
            <span
              className="text-left"
              style={{
                background: vars.gradient.memberGreenDeep,
                color: vars.profileHeader.statusColor,
                width: '72%',
                paddingBlock: vars.space['9'],
                paddingLeft: vars.space['16'],
                clipPath: 'polygon(0 0,100% 0,92% 100%,0 100%)',
              }}
            >
              <span>
                {plan} <strong className="type-price-20"><span className="gc-yen">¥</span>{selected.price}</strong>
              </span>
              {plan === '连续包年' && (
                <s
                  className="type-standard-10 text-inverse"
                  style={{ opacity: vars.opacity.mask, marginLeft: vars.space['6'] }}
                >
                  <span className="gc-yen">¥</span>108
                </s>
              )}
            </span>
            <span className="whitespace-nowrap">签约并支付</span>
          </button>
          <label
            className="flex items-center justify-center type-standard-10 text-tertiary"
            style={{ gap: vars.space['4'] }}
          >
            <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
            已阅读并同意<span className="text-member">《绿卡会员服务协议》</span>和
            <span className="text-member">《自动续费协议》</span>
          </label>
        </section>
      )}
      <div
        ref={bar}
        hidden={cmsPage}
        className={cmsPage ? 'hidden' : tabs.length === 5 ? 'bg-card grid grid-cols-5' : 'bg-card grid grid-cols-4'}
        style={
          membership
            ? undefined
            : {
                borderTop: `${vars.size['1']} solid ${vars.color.border.divider}`,
                paddingTop: vars.space['6'],
                paddingBottom: vars.space['6'],
              }
        }
      >
        {tabs.map((tab) => {
          const active = tab.key === activeTab
          return (
            <OptionalPressable
              key={tab.key}
              onPress={onTabChange && (() => onTabChange({ tab: tab.key }))}
              className="flex flex-col items-center justify-center text-center cursor-pointer"
              style={{
                minHeight: vars.size['44'],
                gap: vars.space['3'],
                color: active ? vars.color.member.gold : vars.color.text.primary,
              }}
            >
              <span
                className="relative flex items-center justify-center"
                style={{ color: membership ? vars.color.text.primary : undefined }}
              >
                {membership && active && (tab.key === 'home' || tab.key === 'mine' || price) && (
                  <span
                    aria-hidden
                    className="absolute inset-0"
                    style={{
                      background: `linear-gradient(to bottom, transparent 28%, ${vars.profileHeader.statusColor} 88%)`,
                      clipPath:
                        tab.key === 'mine'
                          ? 'circle(38%)'
                          : price
                            ? 'polygon(8% 28%,32% 40%,50% 16%,68% 40%,92% 28%,84% 82%,16% 82%)'
                            : 'polygon(12% 42%, 50% 12%, 88% 42%, 88% 84%, 80% 90%, 20% 90%, 12% 84%)',
                    }}
                  />
                )}
                {tab.key === 'mine' && mine && (
                  <span
                    className="absolute top-0 right-0"
                    style={{
                      background: vars.color.status.error,
                      width: vars.size['6'],
                      height: vars.size['6'],
                      borderRadius: vars.radius.full,
                    }}
                  />
                )}
                <span className="relative flex">
                  <Icon name={membership && tab.key === 'bill' ? 'Member bill' : tab.icon} size={24} />
                </span>
              </span>
              <span className="type-standard-10">{tab.label}</span>
            </OptionalPressable>
          )
        })}
      </div>
    </>
  )
}

export default greenCardTabBarBlock
