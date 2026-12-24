import React, { useState } from 'react'
import { Icon, StatusBar } from '@ddmc-ds/ui'
import { vars } from '@ddmc-ds/tokens'

const links = [
  ['day', '绿卡会员日', 'Member calendar'],
  ['free', '免费领菜', 'Member free'],
  ['coupon', '绿卡专享券', 'Member coupon'],
  ['price', '绿卡专享价', 'Member price'],
  ['life', '生活特权', 'Member coffee'],
  ['free-delivery', '免配送费', 'Member delivery'],
] as const
const faq = [
  [
    '绿卡会员资格的有效期多久？',
    '不同套餐的有效期不同。开通后可在「我的绿卡」昵称下方查看到期日，也可在「绿卡会员开通记录」中查看所选套餐。',
  ],
  ['绿卡会员有哪些权益？', '可享会员日、免费领菜、绿卡专享券、绿卡专享价、生活特权和免配送费等权益。'],
  ['为什么一个月6次的免配送权益没用完但还要付配送费？', '基础配送券每日限用一次，具体抵扣金额和适用范围以订单结算页为准。'],
  ['绿卡会员如何关闭自动续费？', '可在上方的自动续费管理中查看当前状态并进行设置。'],
]
const row = {
  paddingInline: vars.space['15'],
  minHeight: `calc(${vars.size['44']} + ${vars.size['4']})`,
  gap: vars.space['6'],
}
export function Account({ back, renew, jump }: { back: () => void; renew: () => void; jump: (id: string) => void }) {
  const [open, setOpen] = useState(0)
  const [auto, setAuto] = useState(false)
  const [history, setHistory] = useState(false)
  return (
    <div
      className="absolute inset-x-0 top-0 flex flex-col bg-page"
      style={{ bottom: `calc(${vars.layout.safeArea.bottom} + ${vars.size['44']})`, zIndex: vars.z.dropdown }}
    >
      <div style={{ background: vars.greenCardHeader.badgeInk, color: vars.profileHeader.statusColor }}>
        <StatusBar density="compact" theme="light" />
        <div className="relative flex items-center justify-center type-header-18" style={{ height: vars.size['44'] }}>
          <button
            aria-label="返回绿卡首页"
            className="absolute left-0 flex items-center justify-center"
            style={{ width: vars.size['44'], height: vars.size['44'] }}
            onClick={back}
          >
            <Icon name="Left 2" size={24} />
          </button>
          我的绿卡
        </div>
      </div>
      <div className="overflow-y-auto flex-1" style={{ scrollbarWidth: 'none' }}>
        <div className="bg-card flex items-center justify-between" style={{ ...row, paddingBlock: vars.space['16'] }}>
          <div>
            <div className="flex items-center type-header-16" style={{ gap: vars.space['5'] }}>
              浦东俞飞鸿
              <span style={{ color: vars.profileHeader.statusColor }}>
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="var(--profile-header-status-color)" d="M1 7l6 2 5-6 5 6 6-2-2 13H3z"/><path fill="var(--color-member-default)" d="M7 11h3l2 4 4-5h3l-7 9h-2z"/></svg>
              </span>
            </div>
            <div className="type-standard-12" style={{ marginTop: vars.space['6'], color: vars.color.member.gold }}>
              2019.10.30 到期
            </div>
          </div>
          <button
            className="type-header-12"
            style={{
              paddingInline: vars.space['18'],
              height: vars.size['30'],
              borderRadius: vars.radius.full,
              background: vars.couponCard.memberDivider,
              color: vars.profileHeader.actionColor,
            }}
            onClick={renew}
          >
            立即续费
          </button>
        </div>
        <section className="bg-card" style={{ marginTop: vars.space['9'] }}>
          <div className="flex items-center type-standard-16" style={row}>
            自动续费管理 <span className="type-standard-14 text-tertiary">{auto ? '已开启' : '已关闭'}</span>
            <button
              className="ml-auto type-standard-11"
              aria-pressed={auto}
              onClick={() => setAuto(!auto)}
              style={{
                color: vars.color.member.gold,
                border: `${vars.size['1']} solid currentColor`,
                padding: vars.space['6'],
                borderRadius: vars.radius.full,
              }}
            >
              {auto ? '关闭' : '开启'}自动续费
            </button>
          </div>
          <button
            className="w-full flex items-center type-standard-16"
            style={{ ...row, borderTop: `${vars.size['1']} solid ${vars.color.border.divider}` }}
            onClick={() => setHistory(!history)}
            aria-expanded={history}
          >
            绿卡会员开通记录<span className="ml-auto text-price type-standard-14">● 您有开卡礼待领取</span>
            <Icon name={history ? 'Up 2' : 'Right 2'} size={16} className="text-tertiary" />
          </button>
          {history && (
            <p className="type-standard-12 text-secondary" style={{ padding: vars.space['15'] }}>
              绿卡会员 · 2019.10.30 到期
            </p>
          )}
        </section>
        <section className="bg-card" style={{ marginBlock: vars.space['9'], paddingBlock: vars.space['18'] }}>
          <h2 className="type-header-16" style={{ marginLeft: vars.space['15'], marginBottom: vars.space['16'] }}>
            会员权益
          </h2>
          <div className="flex overflow-x-auto" style={{ paddingLeft: vars.space['15'], scrollbarWidth: 'none' }}>
            {links.map(([id, label, icon]) => (
              <button
                key={id}
                onClick={() => jump(id)}
                className="flex flex-col items-center type-standard-12 text-secondary"
                style={{ flex: '0 0 18.6%', gap: vars.space['6'] }}
              >
                <span
                  className="flex items-center justify-center"
                  style={{
                    width: vars.size['36'],
                    height: vars.size['36'],
                    borderRadius: vars.radius.full,
                    background: vars.greenCardHeader.badgeInk,
                    color: vars.profileHeader.statusColor,
                  }}
                >
                  <Icon name={icon} size={24} />
                </span>
                {label}
              </button>
            ))}
          </div>
        </section>
        <section className="bg-card">
          <h2 className="type-header-16" style={{ padding: vars.space['18'], paddingInline: vars.space['12'] }}>
            绿卡会员常见问题
          </h2>
          {faq.map(([q, a], i) => (
            <React.Fragment key={q}>
              <button
                className="flex items-center justify-between type-standard-14 text-left w-full"
                style={{ padding: vars.space['15'], paddingInline: vars.space['12'], gap: vars.space['9'] }}
                onClick={() => setOpen(open === i ? -1 : i)}
                aria-expanded={open === i}
              >
                {i + 1}. {q}
                <Icon name={open === i ? 'Up 2' : 'Down 2'} size={16} className="text-tertiary" />
              </button>
              {open === i && (
                <p
                  className="type-standard-12"
                  style={{ padding: vars.space['15'], background: vars.color.brand.subtle, lineHeight: vars.size['16'] }}
                >
                  {a}
                </p>
              )}
            </React.Fragment>
          ))}
        </section>
      </div>
    </div>
  )
}
