import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, Sheet } from '@ddmc-ds/ui'
export const bubble = {
  background: vars.color.status.error,
  color: vars.color.text.inverse,
  borderRadius: `${vars.radius.full} ${vars.radius.full} ${vars.radius.full} 0`,
  padding: vars.space['3'],
}
const rail = { gap: vars.space['6'], scrollbarWidth: 'none' as const }
const offers = [
  ['开卡奖励券', '除常温奶、大米可用', '¥20'],
  ['叮咚买菜', '90天会员', '¥38.00'],
  ['绿卡专享券', '每周可领', '会员专享'],
]
const partners = [
  ['肯德基', '3个月会员', '¥38'],
  ['喜马拉雅', '6个月会员', '¥138'],
]
export const plans = [
  { label: '连续包年', price: 88, original: 168, monthly: '7.4', offer: '开卡送188元礼包' },
  { label: '连续包季', price: 30, original: 50, monthly: '10' },
  { label: '年卡会员', price: 108, original: 180, monthly: '9', offer: '送20元无门槛券' },
  { label: '季卡会员', price: 50, original: 50, monthly: '16.7' },
]
export function Payment({
  visible,
  close,
  plan,
  select,
  accepted,
  agree,
  pay,
  method,
  choose,
}: {
  visible: boolean
  close: () => void
  plan: string
  select: (s: string) => void
  accepted: boolean
  agree: (b: boolean) => void
  pay?: () => void
  method: string
  choose: (s: string) => void
}) {
  const current = plans.find((p) => p.label === plan) ?? plans[0]
  const annual = plan === '连续包年'
  return (
    <Sheet visible={visible} onClose={close} title="开卡支付面板" className="green-card-payment">
      <div
        className="gc-pay flex flex-col"
        style={{ padding: vars.space['12'], paddingBottom: vars.space['24'], gap: vars.space['12'] }}
      >
        <button
          className="flex justify-between type-standard-12 text-tertiary"
          onClick={close}
          aria-label="收起开卡支付面板"
        >
          <span className="flex items-center">
            {plan.endsWith('卡会员')
              ? `${plan}，到期不自动续费`
              : `到期按${current.price}元/${annual ? '年' : '季'}自动续费，可随时关闭`}{' '}
            <Icon name="Question circle" size={12} />
          </span>
          <span className="flex items-center">
            收起
            <Icon name="Up 2" size={16} />
          </span>
        </button>
        <div className="flex overflow-x-auto" style={{ ...rail, paddingTop: vars.space['9'] }}>
          {plans.map((p) => (
            <button
              className="relative flex flex-col text-left shrink-0"
              key={p.label}
              aria-pressed={plan === p.label}
              onClick={() => select(p.label)}
              style={{
                flexBasis: '29%',
                height: 'var(--green-card-tab-bar-method-height)',
                alignItems: 'flex-start',
                border: `${vars.size['1']} solid ${vars.profileHeader.statusColor}`,
                borderRadius: vars.radius['9'],
                padding: vars.space['9'],
                paddingTop: vars.space['15'],
                gap: vars.space['4'],
                background: plan === p.label ? vars.couponCard.memberDivider : vars.color.bg.card,
              }}
            >
              {p.offer && p === plans[0] && (
                <span
                  className="absolute left-0 type-standard-10"
                  style={{ ...bubble, top: `calc(-1 * ${vars.space['9']})` }}
                >
                  {p.offer}
                </span>
              )}
              <span className="type-header-14">{p.label}</span>
              <span className="type-price-28 whitespace-nowrap">
                <small className="type-price-12"><span className="gc-yen">¥</span></small>
                {p.price} <s className="type-standard-11 text-tertiary"><span className="gc-yen">¥</span>{p.original}</s>
              </span>
              <span
                className="type-standard-11"
                style={{
                  background: vars.checkoutMemberCard.badgeBg,
                  color: vars.profileHeader.actionColor,
                  borderRadius: vars.radius.full,
                  padding: vars.space['4'],
                }}
              >
                折合{p.monthly}元/月
              </span>
            </button>
          ))}
        </div>
        <div
          className="gc-gifts flex flex-col"
          style={{
            background: vars.checkoutMemberCard.badgeBg,
            padding: vars.space['9'],
            borderRadius: vars.radius.card,
            gap: vars.space['9'],
          }}
        >
          {[offers, partners].map((items, i) => (
            <React.Fragment key={i}>
              <h3 className="type-header-14" style={{ color: vars.couponCard.memberAccent }}>
                {i ? '联合会员4选1' : '专享礼买1送3'}{' '}
                <span className="type-standard-11 inline-flex items-center">
                  最高价值<span className="gc-yen">¥</span>{i ? '138.00' : '161.8'} <Icon name="Question circle" size={12} />
                </span>
              </h3>
              <div className="flex overflow-x-auto" style={rail}>
                {items.map(([name, sub, price]) => (
                  <div
                    key={name}
                    className="bg-card flex items-center shrink-0"
                    style={{
                      ...rail,
                      flexBasis: items === partners ? '54%' : '46%',
                      height: 'var(--green-card-tab-bar-reward-height)',
                      overflow: 'hidden',
                      padding: vars.space['6'],
                      borderRadius: vars.radius['9'],
                      border: `${vars.size['1']} solid ${vars.profileHeader.statusColor}`,
                    }}
                  >
                    {name === '开卡奖励券' ? (
                      <span className="gc-reward">
                        <span>
                          <span className="gc-yen">¥</span><strong className="type-price-24">20</strong>
                        </span>
                        无门槛
                      </span>
                    ) : (
                      <span aria-hidden className={'gc-logo logo-' + name} />
                    )}
                    <span className="flex flex-col type-header-11" style={{ gap: vars.space['3'] }}>
                      <span className="flex items-center">
                        {name === '开卡奖励券' && (
                          <span style={{ color: vars.profileHeader.statusColor }}>
                            <Icon name="Member crown" size={12} />
                          </span>
                        )}
                        {name}
                      </span>
                      <span className="type-standard-9 text-tertiary">{sub}</span>
                      {name !== '开卡奖励券' && <span className="type-price-12 text-price"><span className="gc-yen">¥</span>{price.slice(1)}</span>}
                    </span>
                  </div>
                ))}
              </div>
            </React.Fragment>
          ))}
        </div>
        <div>
          <span className="type-standard-12 text-tertiary">支付方式</span>
          <div className="flex overflow-x-auto" style={{ ...rail, paddingTop: vars.space['9'] }}>
            {['支付宝支付', '抖音支付', '微信支付'].map((m, i) => (
              <button
                key={m}
                onClick={() => choose(m)}
                aria-pressed={method === m}
                className="relative flex items-center type-header-12 shrink-0"
                style={{
                  flexBasis: '46%',
                  height: vars.size['36'],
                  padding: vars.space['9'],
                  borderRadius: vars.radius['9'],
                  background: method === m ? vars.color.brand.subtle : vars.color.bg.page,
                  border: `${vars.size['1']} solid ${method === m ? vars.color.brand.default : 'transparent'}`,
                }}
              >
                {i === 1 && (
                  <span
                    className="absolute left-0 type-standard-10"
                    style={{ ...bubble, top: `calc(-1 * ${vars.space['9']})` }}
                  >
                    本单立减10–30元
                  </span>
                )}
                {i===2 ? <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" style={{marginRight:vars.space['6']}}><path fill="var(--color-brand-default)" d="M12 2C5.9 2 1 6 1 11c0 3 1.8 5.7 4.3 7.3l-.8 3.4 4-2.2c1.1.3 2.3.5 3.5.5 6.1 0 11-4 11-9 0-1.2-.3-2.3-.8-3.4l-12 7.1c-.5.3-1 .1-1.2-.3L6 9.8c-.2-.4.1-.6.4-.4l3.8 2.1 11.2-5C19.5 3.7 16 2 12 2z"/></svg> : <span aria-hidden className={'gc-method method-' + i} />}
                {m}
                <span
                  className="ml-auto flex items-center justify-center"
                  style={{
                    width: vars.size['14'],
                    height: vars.size['14'],
                    borderRadius: vars.radius.full,
                    background: method === m ? vars.color.brand.default : vars.color.bg.card,
                    border: `${vars.size['1']} solid ${method === m ? vars.color.brand.default : vars.color.text.disabled}`,
                  }}
                >
                  {method === m && <svg aria-hidden="true" width="12" height="12" viewBox="0 0 16 16"><path d="m3 8 3.4 3.5L13 5" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                </span>
              </button>
            ))}
          </div>
        </div>
        <div
          className="text-center type-standard-11"
          style={{
            background: vars.checkoutMemberCard.badgeBg,
            color: vars.couponCard.memberAccent,
            paddingTop: vars.space['9'],
            borderRadius: vars.radius['9'],
          }}
        >
          {annual ? (
            <>
              绿卡特价已减<strong className="text-price"><span className="gc-yen">¥</span>15</strong>，限时特惠已减
              <strong className="text-price"><span className="gc-yen">¥</span>80</strong>
            </>
          ) : (
            plan
          )}
          <button
            disabled={!accepted}
            onClick={pay}
            className="relative w-full flex items-center justify-between type-header-16"
            style={{
              marginTop: vars.space['12'],
              background: vars.couponCard.memberDivider,
              color: vars.profileHeader.actionColor,
              borderRadius: vars.radius.full,
              paddingRight: vars.space['18'],
            }}
          >
            {annual && (
              <span
                className="absolute left-0 type-standard-10"
                style={{ ...bubble, top: `calc(-1 * ${vars.space['10']})` }}
              >
                限时优惠券再减<span className="gc-yen">¥</span>15
              </span>
            )}
            <span
              className="gc-total type-header-14 text-left"
              style={{
                background: vars.greenCardHeader.badgeInk,
                color: vars.profileHeader.statusColor,
                borderRadius: vars.radius.full,
                width: '69%',
                padding: vars.space['9'],
              }}
            >
              {plan} <strong className="type-price-20"><span className="gc-yen">¥</span>{annual ? 73 : current.price}</strong>{' '}
              <s className="type-standard-11"><span className="gc-yen">¥</span>{current.original}</s>
            </span>
            签约并支付
          </button>
        </div>
        <label className="flex items-center justify-center type-standard-10 text-member">
          <input type="checkbox" checked={accepted} onChange={(e) => agree(e.target.checked)} />
          <span className="text-tertiary">已阅读并同意</span>《绿卡服务协议》《自动续费协议》和《联合会员协议》
        </label>
      </div>
    </Sheet>
  )
}
