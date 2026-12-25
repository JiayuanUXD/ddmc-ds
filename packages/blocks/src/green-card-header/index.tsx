import React, { useEffect, useRef, useState } from 'react'
import type { z } from 'zod'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { HeaderIconButton } from '../header-parts.js'
import { defineBlock, type BlockContext } from '../define.js'
import { greenCardHeaderDef, type greenCardHeaderProps } from './green-card-header.contract.js'

const benefitIcons = {
  Vip: 'Member price',
  Gift: 'Member free',
  'Coupon 1': 'Member coupon',
  Coffee: 'Member coffee',
  Calendar: 'Member calendar',
  Delivery: 'Member delivery',
} as const

export const greenCardHeaderBlock = defineBlock({
  ...greenCardHeaderDef,
  render: (props, ctx) => <GreenCardHeader props={props} ctx={ctx} />,
})

function GreenCardHeader({
  props,
  ctx,
}: {
  props: z.infer<typeof greenCardHeaderProps>
  ctx: BlockContext<NonNullable<typeof greenCardHeaderDef.events>>
}) {
  const onBack = ctx.handler('back')
  const onCartPress = ctx.handler('cartPress')
  const onRenewPress = ctx.handler('renewPress')
  const onShortcutPress = ctx.handler('shortcutPress')

  const illustrated = Boolean(props.medal)
  const gold = illustrated ? vars.profileHeader.statusColor : vars.color.member.gold
  const guest = props.membership === 'guest'
  const expired = props.membership === 'expired'

  const anchored = illustrated && (props.membership === 'member' || expired)
  const root = useRef<HTMLDivElement>(null)
  const navigation = useRef<HTMLDivElement>(null)
  const rail = useRef<HTMLElement>(null)
  const [current, setCurrent] = useState('')
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const header = root.current
    const bar = navigation.current
    const scroll = header?.closest<HTMLElement>('[data-part="secondary-scroll-content"]')
    if (!anchored || !header || !scroll || !bar) return
    const ids = new Set(props.shortcuts.map((item) => item.id))
    const floors = Array.from(scroll.querySelectorAll<HTMLElement>('[data-benefit]')).filter((el) =>
      ids.has(el.dataset.benefit!),
    )
    const update = () => {
      const boundary = scroll.getBoundingClientRect().top + bar.offsetHeight
      setScrolled(scroll.scrollTop > 0)
      let active = ''
      for (const floor of floors) {
        if (floor.getBoundingClientRect().top > boundary + 1) break
        active = floor.dataset.benefit!
      }
      // 最后一项可能没有足够的剩余内容滚到顶端。
      if (scroll.scrollTop + scroll.clientHeight >= scroll.scrollHeight - 1 && scroll.scrollTop > 0) {
        active = floors.at(-1)?.dataset.benefit ?? active
      }
      setCurrent(active)
    }
    update()
    scroll.addEventListener('scroll', update, { passive: true })
    const observer = new ResizeObserver(update)
    observer.observe(scroll)
    floors.forEach((floor) => observer.observe(floor))
    return () => {
      observer.disconnect()
      scroll.removeEventListener('scroll', update)
    }
  }, [anchored, props.shortcuts, props.membership])

  useEffect(() => {
    const row = rail.current
    const tab = row?.querySelector<HTMLElement>('[aria-current="location"]')
    if (!row || !tab) return
    const bounds = row.getBoundingClientRect()
    const rect = tab.getBoundingClientRect()
    if (rect.left < bounds.left || rect.right > bounds.right) {
      row.scrollLeft += rect.left - bounds.left + (rect.width - bounds.width) / 2
    }
  }, [current])

  function jump(id: string) {
    const scroll = root.current?.closest<HTMLElement>('[data-part="secondary-scroll-content"]')
    const floor = Array.from(scroll?.querySelectorAll<HTMLElement>('[data-benefit]') ?? []).find(
      (el) => el.dataset.benefit === id,
    )
    if (scroll && floor && navigation.current) {
      scroll.scrollTop +=
        floor.getBoundingClientRect().top - scroll.getBoundingClientRect().top - navigation.current.offsetHeight
    } else {
      onShortcutPress?.({ id })
    }
  }

  const titleBar = (
    <div
      className="relative flex items-center justify-between"
      style={{ height: illustrated ? vars.size['42'] : vars.size['44'], color: gold }}
    >
      {illustrated ? (
        <OptionalPressable
          aria-label="返回"
          onPress={onBack}
          className="flex items-center justify-center"
          style={{ width: vars.size['44'], height: vars.size['44'] }}
        >
          <Icon name="Left 2" size={24} />
        </OptionalPressable>
      ) : (
        <HeaderIconButton label="返回" icon="Left 2" tone="inverse" onPress={onBack} />
      )}
      <span className="absolute left-0 right-0 text-center type-header-18 pointer-events-none">{props.title}</span>
      {illustrated ? (
        <div className="flex items-center" style={{ gap: vars.space['8'], paddingRight: vars.space['9'] }}>
          <OptionalPressable
            aria-label="购物车"
            onPress={onCartPress}
            className="flex items-center justify-center"
            style={{ width: vars.size['44'], height: vars.size['44'] }}
          >
            <Icon name="Cart2" size={24} />
          </OptionalPressable>
          <Icon name="More" size={24} />
        </div>
      ) : (
        <HeaderIconButton label="购物车" icon="Cart2" tone="inverse" onPress={onCartPress} />
      )}
    </div>
  )

  return (
    <div
      ref={root}
      className="flex flex-col"
      style={{
        paddingTop: illustrated ? vars.layout.safeArea.top : vars.statusBar.height,
        paddingBottom: vars.space['14'],
        background: illustrated ? vars.greenCardHeader.backdrop : vars.gradient.memberGreenDeep,
        gap: illustrated ? vars.space['9'] : vars.space['10'],
      }}
    >
      {guest ? <div style={{height:vars.size['42']}}><div className="absolute inset-x-0 top-0 z-sticky" style={{background:vars.greenCardHeader.backdrop,paddingTop:vars.layout.safeArea.top}}>{titleBar}</div></div> : anchored ? (
        <div style={{ height: vars.size['42'] }}>
          <div
            ref={navigation}
            className="absolute inset-x-0 top-0 z-sticky"
            style={{
              paddingTop: vars.layout.safeArea.top,
              color: gold,
              background: scrolled ? vars.greenCardHeader.backdrop : undefined,
              clipPath: current ? undefined : `inset(0 0 calc(${vars.size['36']} - ${vars.size['1']}) 0)`,
              pointerEvents: 'none',
            }}
          >
            <div className="pointer-events-auto">{titleBar}</div>
            <nav
              ref={rail}
              aria-label="会员权益"
              className="flex overflow-x-auto"
              style={{
                height: `calc(${vars.size['36']} - ${vars.size['1']})`,
                scrollbarWidth: 'none',
                visibility: current ? 'visible' : 'hidden',
                pointerEvents: current ? 'auto' : 'none',
              }}
            >
              {props.shortcuts.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  aria-current={current === item.id ? 'location' : undefined}
                  onClick={() => jump(item.id)}
                  className="relative shrink-0 flex items-center justify-center type-standard-14"
                  style={{ paddingInline: vars.space['12'] }}
                >
                  {item.label}
                  {item.badge && (
                    <span
                      className="absolute top-0 right-0 type-standard-9 text-inverse"
                      style={{
                        background: vars.color.status.error,
                        paddingInline: vars.space['3'],
                        borderRadius: `${vars.radius.full} ${vars.radius.full} ${vars.radius.full} 0`,
                      }}
                    >
                      {item.badge}
                    </span>
                  )}
                  {current === item.id && (
                    <span
                      className="absolute"
                      style={{
                        width: vars.size['12'],
                        height: vars.size['2'],
                        bottom: vars.space['5'],
                        background: gold,
                      }}
                    />
                  )}
                </button>
              ))}
            </nav>
          </div>
        </div>
      ) : (
        titleBar
      )}

      {(guest || expired) && (
        <p
          className="type-standard-12 text-inverse"
          style={{
            paddingInline: vars.space['12'],
            height: guest ? vars.size['36'] : vars.size['28'],
            paddingTop: guest ? vars.space['6'] : undefined,
          }}
        >
          <span
            className="float-right flex items-center type-standard-9"
            style={{
              padding: vars.space['2'],
              borderRadius: vars.radius.full,
              border: `${vars.size['1']} solid currentColor`,
              opacity: vars.opacity.mask,
            }}
          >
            <Icon name="Calculator" size={12} /> 明细
          </span>
          过去半年下了 <strong className="type-price-20">{guest ? '3' : '30'}</strong> 单， 错过约{' '}
          <strong className="type-price-20">{guest ? '9940.9' : '99940.9'}</strong> 元优惠
        </p>
      )}
      {!guest && !expired && props.tickers.length > 0 && (
        <div
          className="flex overflow-x-auto"
          style={{
            paddingLeft: vars.space['12'],
            paddingRight: vars.space['12'],
            gap: vars.space['8'],
            scrollbarWidth: 'none',
          }}
        >
          {props.tickers.map((text, idx) => (
            <span
              key={idx}
              className={
                illustrated
                  ? 'shrink-0 type-standard-12 text-inverse whitespace-nowrap flex items-center'
                  : 'shrink-0 type-standard-11 text-inverse whitespace-nowrap'
              }
              style={{
                backgroundColor: illustrated
                  ? `color-mix(in srgb, ${vars.color.bg.mask} 65%, transparent)`
                  : vars.color.bg.mask,
                gap: vars.space['5'],
                borderRadius: vars.radius.full,
                paddingLeft: illustrated ? vars.space['3'] : vars.space['10'],
                paddingRight: vars.space['10'],
                paddingTop: illustrated ? vars.space['3'] : vars.space['4'],
                paddingBottom: illustrated ? vars.space['3'] : vars.space['4'],
              }}
            >
              {props.avatar && (
                <img
                  src={props.avatar}
                  alt=""
                  className="rounded-full"
                  style={{ width: `calc(${vars.size['24']} - ${vars.size['2']})` }}
                />
              )}
              {text}
            </span>
          ))}
        </div>
      )}

      {guest ? (
        <div
          className="text-center type-header-18"
          style={{
            background: vars.greenCardHeader.card,
            color: gold,
            borderRadius: vars.radius.card,
            padding: vars.space['16'],
            marginInline: vars.space['12'],
          }}
        >
          开通会员预计可省 <strong className="type-price-24">806</strong> 元/年
        </div>
      ) : (
        <div style={{ paddingInline: vars.space['12'], paddingTop: illustrated ? vars.space['2'] : undefined }}>
          <div
            className="relative flex flex-col"
            style={{
              background: illustrated ? vars.greenCardHeader.card : vars.gradient.memberGreen,
              borderRadius: vars.radius.card,
              padding: illustrated ? vars.space['12'] : vars.space['14'],
              paddingInline: illustrated ? `calc(${vars.space['16']} + ${vars.space['6']})` : undefined,
              paddingTop: illustrated ? vars.space['16'] : undefined,
              gap: illustrated ? `calc(${vars.space['16']} + ${vars.space['6']})` : vars.space['12'],
              boxShadow: illustrated ? undefined : `inset 0 0 0 ${vars.size['1']} ${gold}`,
            }}
          >
            {illustrated && (
              <div
                aria-hidden
                className="absolute pointer-events-none"
                style={{
                  inset: vars.space['6'],
                  bottom: '37%',
                  borderRadius: vars.radius['9'],
                  border: `${vars.size['1']} solid ${vars.couponCard.memberBorder}`,
                  maskImage: 'linear-gradient(to bottom, currentColor, transparent)',
                }}
              />
            )}
            <div className="flex items-start justify-between" style={{ gap: vars.space['8'] }}>
              <div className="flex flex-col min-w-0 flex-1" style={{ gap: illustrated ? vars.space['6'] : vars.space['4'] }}>
                <div
                  className="flex items-center"
                  style={{ gap: vars.space['3'], color: expired ? vars.color.text.inverse : gold }}
                >
                  <span className={illustrated ? 'type-header-16 truncate' : 'type-header-18 text-inverse truncate'}>
                    {props.userName}
                  </span>
                  <Icon name={illustrated ? 'Member crown' : 'Vip'} size={illustrated ? 24 : 16} />
                </div>
                <span
                  className="flex items-center type-standard-12"
                  style={{
                    color: illustrated ? gold : vars.color.text.inverse,
                    opacity: vars.opacity.mask,
                  }}
                >
                  {expired ? '绿卡会员已到期 ›' : props.expiryText}
                  {illustrated && !expired && <Icon name="Right 2" size={12} />}
                </span>
              </div>
              {props.medal ? (
                <img
                  src={props.medal}
                  alt="绿卡九周年"
                  className="absolute rounded-full"
                  style={{ right: vars.space['24'], top: `calc(-1 * ${vars.space['5']})`, width: '23%' }}
                />
              ) : (
                <span
                  className="shrink-0 flex items-center justify-center type-header-14"
                  style={{
                    width: vars.size['44'],
                    height: vars.size['44'],
                    borderRadius: vars.radius.full,
                    background: vars.couponCard.memberDivider,
                    color: vars.couponCard.memberUseText,
                  }}
                >
                  V9
                </span>
              )}
            </div>
            <div className="flex items-center justify-between" style={{ gap: vars.space['8'] }}>
              <OptionalPressable
                onPress={onRenewPress}
                className="hit-area-min-y relative flex items-center justify-center text-center type-header-12"
                style={{
                  background: illustrated ? vars.couponCard.memberDivider : vars.couponCard.memberDivider,
                  color: illustrated ? vars.profileHeader.actionColor : vars.couponCard.memberUseText,
                  borderRadius: vars.radius.full,
                  height: illustrated ? vars.size['24'] : vars.size['28'],
                  paddingInline: vars.space['15'],
                }}
              >
                {expired && (
                  <span
                    className="absolute bottom-full whitespace-nowrap text-inverse type-standard-10"
                    style={{
                      background: vars.color.status.error,
                      padding: vars.space['2'],
                      borderRadius: `${vars.radius.full} ${vars.radius.full} ${vars.radius.full} 0`,
                      marginBottom: vars.space['3'],
                    }}
                  >
                    开卡送188元礼包
                  </span>
                )}
                <span>{expired ? '立即开通' : props.renewText}</span>
              </OptionalPressable>
              <div className="flex items-center" style={{ gap: vars.space['4'], color: gold }}>
                <span className="type-standard-12" style={{ opacity: illustrated ? vars.opacity.mask : undefined }}>
                  累计已省
                </span>
                <span className={illustrated ? 'type-price-14' : 'type-price-16'}><span className="gc-yen">¥</span>{props.savedAmount}</span>
                {illustrated && <Icon name="Calculator" size={12} />}
              </div>
            </div>
          </div>
        </div>
      )}

      {!guest && (
        <div
          className={illustrated ? 'flex overflow-x-auto' : 'grid grid-cols-5'}
          style={{
            scrollbarWidth: 'none',
            paddingTop: illustrated ? vars.space['6'] : undefined,
            paddingLeft: illustrated ? vars.space['9'] : vars.space['6'],
            paddingRight: vars.space['6'],
          }}
        >
          {props.shortcuts.map((item) => (
            <OptionalPressable
              key={item.id}
              onPress={anchored || onShortcutPress ? () => jump(item.id) : undefined}
              className="relative flex flex-col items-center text-center cursor-pointer"
              style={{
                minHeight: vars.size['44'],
                gap: illustrated ? vars.space['8'] : vars.space['6'],
                flex: illustrated ? '0 0 18.33%' : undefined,
              }}
            >
              <div
                className="relative flex items-center justify-center"
                style={{
                  width: vars.size['36'],
                  height: vars.size['36'],
                  borderRadius: vars.radius.full,
                  background: illustrated ? vars.couponCard.memberDivider : vars.couponCard.memberDivider,
                  color: illustrated ? vars.greenCardHeader.badgeInk : vars.couponCard.memberUseText,
                }}
              >
                <Icon name={illustrated ? benefitIcons[item.icon] : item.icon} size={illustrated ? 24 : 16} />
                {item.badge && (
                  <span
                    className={
                      illustrated
                        ? 'absolute whitespace-nowrap type-standard-10 text-inverse'
                        : 'absolute whitespace-nowrap type-standard-9 text-inverse'
                    }
                    style={{
                      top: illustrated ? `calc(-1 * ${vars.space['5']})` : vars.space['1'],
                      left: illustrated ? vars.size['20'] : vars.space['16'],
                      paddingBlock: illustrated ? vars.space['2'] : undefined,
                      backgroundColor: vars.color.status.error,
                      borderRadius: `${vars.radius.full} ${vars.radius.full} ${vars.radius.full} 0`,
                      paddingLeft: vars.space['4'],
                      paddingRight: vars.space['4'],
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </div>
              <span
                className={illustrated ? 'type-standard-12 truncate' : 'type-standard-11 text-inverse truncate'}
                style={{ color: illustrated ? gold : undefined }}
              >
                {item.label}
              </span>
            </OptionalPressable>
          ))}
        </div>
      )}
    </div>
  )
}

export default greenCardHeaderBlock
