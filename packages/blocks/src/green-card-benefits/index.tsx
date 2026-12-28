import React from 'react'
import { Price } from '@ddmc-ds/biz'
import { vars } from '@ddmc-ds/tokens'
import { CartButton, Icon, OptionalPressable } from '@ddmc-ds/ui'
import { Overview, DaySale, CompareBenefit, MemberOffers, MemberPrices, Privilege, StudyTrips } from './membership.js'
import { defineBlock } from '../define.js'
import { greenCardBenefitsDef } from './green-card-benefits.contract.js'

export const greenCardBenefitsBlock = defineBlock({
  ...greenCardBenefitsDef,
  render: (props, ctx) => {
    const onProductAdd = ctx.handler('productAdd')
    const onViewAllVip = ctx.handler('viewAllVip')
    const onFreePickPress = ctx.handler('freePickPress')
    const onCouponClaim = ctx.handler('couponClaim')
    const onPrivilegePress = ctx.handler('privilegePress')

    const guest = props.membership === 'guest'
    const expired = props.membership === 'expired'
    const isRedesign = props.membership !== undefined
    const member = props.membership === 'member'
    const gated = guest || expired
    const priceSection = (
      <div data-benefit="price"
        className="bg-card flex flex-col"
        style={{ borderRadius: vars.radius.card, padding: vars.space['12'], gap: vars.space['10'] }}
      >
        <div className="flex items-baseline" style={{ gap: vars.space['8'] }}>
          <span className="type-header-16 text-primary">绿卡专享价</span>
          <span className="type-standard-12 text-tertiary">会员甄选，好物超值</span>
        </div>

        {!expired && <div
          className="flex items-center"
          style={{
            background: vars.checkoutMemberCard.badgeBg,
            borderRadius: vars.radius['8'],
            padding: vars.space['10'],
            gap: vars.space['10'],
          }}
        >
          <img
            src={props.featured.image}
            alt={props.featured.title}
            className="shrink-0 object-cover bg-card"
            style={{
              width: vars.size['72'],
              height: vars.size['72'],
              borderRadius: vars.radius['6'],
            }}
          />
          <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['4'] }}>
            <span className="type-header-14 text-primary line-clamp-2">{props.featured.title}</span>
            {props.featured.tag && (
              <span className="type-standard-11 text-brand truncate">{props.featured.tag}</span>
            )}
            <div className="flex items-center justify-between">
              <div className="flex items-baseline" style={{ gap: vars.space['4'] }}>
                <span className="type-price-20 text-brand"><span className="gc-yen">¥</span>{props.featured.memberPrice}</span>
                <span className="type-strike-12 text-tertiary"><span className="gc-yen">¥</span>{props.featured.originPrice}</span>
              </div>
              <CartButton
                size="large"
                onPress={onProductAdd && (() => onProductAdd({ id: props.featured.id }))}
              />
            </div>
          </div>
        </div>}

        <div className="grid grid-cols-3" style={{ gap: vars.space['8'] }}>
          {(expired ? [...props.vipProducts, ...props.vipProducts] : props.vipProducts).map((item, index) => (
            <div
              key={`${item.id}-${index}`}
              className="bg-page flex flex-col"
              style={{ borderRadius: vars.radius['8'], padding: vars.space['6'], gap: vars.space['4'] }}
            >
              <img
                src={item.image}
                alt={item.title}
                className="w-full aspect-square object-cover bg-card"
                style={{ borderRadius: vars.radius['6'] }}
              />
              <span className="type-standard-12 text-primary line-clamp-2">{item.title}</span>
              <div className="flex items-center justify-between" style={{ paddingTop: vars.space['2'] }}>
                {expired ? (
                  <Price size="compact" layout="stacked" tone="member" value={item.memberPrice} unit="/份" regularPrice={item.originPrice} />
                ) : (
                  <div className="flex flex-col">
                    <span className="type-price-14 text-brand"><span className="gc-yen">¥</span>{item.memberPrice}</span>
                    <span className="type-strike-10 text-tertiary"><span className="gc-yen">¥</span>{item.originPrice}</span>
                  </div>
                )}
                <CartButton size="medium" onPress={onProductAdd && (() => onProductAdd({ id: item.id }))} />
              </div>
            </div>
          ))}
        </div>

        <OptionalPressable
          onPress={onViewAllVip && (() => onViewAllVip())}
          className="w-full flex items-center justify-center text-center type-header-14 cursor-pointer"
          style={{
            height: vars.size['44'],
            borderRadius: vars.radius.full,
            background: vars.couponCard.memberDivider,
            color: vars.couponCard.memberUseText,
            gap: vars.space['4'],
          }}
        >
          <span>查看全部绿卡价商品</span>
          <Icon name="Right 2" size={16} />
        </OptionalPressable>
      </div>

    )
    return (
      <div className="flex flex-col bg-page" style={{ paddingBottom: member ? vars.space['32'] : vars.space['16'],
        paddingInline: isRedesign ? undefined : vars.space['9'], gap: isRedesign ? vars.space['9'] : vars.space['10'] }}>
        {guest && <Overview data={props} />}
        {gated && <DaySale data={props} ctx={ctx} />}
        {member && props.artwork ? <MemberPrices data={props} ctx={ctx} /> : !gated && priceSection}
        {props.artwork ? <MemberOffers data={props} ctx={ctx} /> : (
          <>
            {props.freePicks.length > 0 && (
              <div
                className="bg-card flex flex-col"
                style={{ borderRadius: vars.radius.card, padding: vars.space['12'], gap: vars.space['10'] }}
              >
                <div className="flex items-baseline justify-between">
                  <div className="flex items-baseline" style={{ gap: vars.space['8'] }}>
                    <span className="type-header-16 text-primary">免费领菜 每天领1款</span>
                    <span className="type-standard-12 text-tertiary">天天0元享</span>
                  </div>
                  <span className="type-standard-11 text-tertiary">满39元可享</span>
                </div>

                <div className="grid grid-cols-3" style={{ gap: vars.space['8'] }}>
                  {props.freePicks.map((item) => (
                    <div
                      key={item.id}
                      className="bg-page flex flex-col items-center text-center"
                      style={{ borderRadius: vars.radius['8'], padding: vars.space['8'], gap: vars.space['6'] }}
                    >
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-full aspect-square object-cover bg-card"
                        style={{ borderRadius: vars.radius['6'] }}
                      />
                      <span className="type-standard-12 text-primary line-clamp-2 w-full text-left">{item.title}</span>
                      <span className="type-strike-10 text-tertiary w-full text-left"><span className="gc-yen">¥</span>{item.originPrice}</span>
                      <OptionalPressable
                        onPress={onFreePickPress && (() => onFreePickPress({ id: item.id }))}
                        className="hit-area-min-y relative w-full flex items-center justify-center text-center type-header-12 cursor-pointer"
                        style={{
                          height: vars.size['28'],
                          borderRadius: vars.radius.full,
                          background: vars.couponCard.memberDivider,
                          color: vars.couponCard.memberUseText,
                        }}
                      >
                        {item.buttonText}
                      </OptionalPressable>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div
              className="bg-card flex flex-col"
              style={{ borderRadius: vars.radius.card, padding: vars.space['12'], gap: vars.space['10'] }}
            >
              <div className="flex items-baseline" style={{ gap: vars.space['8'] }}>
                <span className="type-header-16 text-primary">绿卡专享券</span>
                <span className="type-standard-12 text-tertiary">每周可领，可叠加膨胀</span>
              </div>

              <div className="grid grid-cols-4" style={{ gap: vars.space['6'] }}>
                {props.coupons.map((cp) => (
                  <div
                    key={cp.id}
                    className="relative flex flex-col items-center text-center"
                    style={{
                      background: vars.checkoutMemberCard.badgeBg,
                      borderRadius: vars.radius['8'],
                      padding: vars.space['6'],
                      gap: vars.space['4'],
                      boxShadow: `inset 0 0 0 ${vars.size['1']} ${vars.couponCard.memberBorder}`,
                    }}
                  >
                    {cp.expandable && (
                      <span
                        className="type-standard-9 text-inverse"
                        style={{
                          backgroundColor: vars.color.status.error,
                          borderRadius: vars.radius['3'],
                          paddingLeft: vars.space['4'],
                          paddingRight: vars.space['4'],
                        }}
                      >
                        可膨胀
                      </span>
                    )}
                    <div className="flex items-baseline" style={{ color: vars.couponCard.memberAccent }}>
                      <span className="type-price-12"><span className="gc-yen">¥</span></span>
                      <span className="type-price-20">{cp.amount}</span>
                    </div>
                    <span className="type-standard-10" style={{ color: vars.couponCard.memberAccent }}>
                      {cp.threshold}
                    </span>
                    <span className="type-standard-10 text-tertiary truncate w-full">{cp.scope}</span>
                    <OptionalPressable
                      onPress={onCouponClaim && (() => onCouponClaim({ id: cp.id }))}
                      className="hit-area-min-y relative w-full flex items-center justify-center text-center type-standard-10 cursor-pointer"
                      style={{
                        height: vars.size['24'],
                        borderRadius: vars.radius.full,
                        background: cp.claimed ? vars.color.bg.page : vars.couponCard.memberDivider,
                        color: cp.claimed ? vars.color.text.tertiary : vars.couponCard.memberUseText,
                      }}
                    >
                      {cp.claimed ? '已领取' : '立即领取'}
                    </OptionalPressable>
                  </div>
                ))}
              </div>
            </div>

          </>
        )}
        {expired && <MemberPrices data={props} ctx={ctx} />}
        {props.privileges.filter((priv) => !gated || priv.id !== 'member-day').map((priv) => gated && priv.art ? (
          <CompareBenefit key={priv.id} item={priv} onPress={ctx.handler('enroll')} />
        ) : member && priv.art ? (
          <Privilege key={priv.id} item={priv} onPress={onPrivilegePress} />
        ) : (
          <div
            key={priv.id} data-benefit={priv.id}
            className="bg-card flex flex-col"
            style={{ borderRadius: vars.radius.card, padding: vars.space['12'], gap: vars.space['8'] }}
          >
            <div className="flex items-baseline" style={{ gap: vars.space['8'] }}>
              <span className="type-header-16 text-primary">{priv.sectionTitle}</span>
              <span className="type-standard-12 text-tertiary truncate">{priv.sectionSub}</span>
            </div>

            <OptionalPressable
              onPress={onPrivilegePress && (() => onPrivilegePress({ id: priv.id }))}
              className="w-full flex items-center justify-between text-left cursor-pointer"
              style={{
                background: vars.color.member.default,
                borderRadius: vars.radius['8'],
                padding: vars.space['14'],
                gap: vars.space['12'],
              }}
            >
              <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['4'] }}>
                <span className="type-header-16 text-inverse">{gated ? (priv.id === 'free-delivery' ? '开通绿卡会员享受免配送费 6次/月' : '开通绿卡会员享受专属星级客服接待') : priv.headline}</span>
                <span className="type-standard-12 text-inverse" style={{ opacity: vars.opacity.mask }}>
                  {priv.desc}
                </span>
              </div>
              <span
                className="flex shrink-0 items-center justify-center"
                style={{
                  width: vars.size['44'],
                  height: vars.size['44'],
                  borderRadius: vars.radius.full,
                  background: vars.couponCard.memberDivider,
                  color: vars.couponCard.memberUseText,
                }}
              >
                <Icon name={priv.icon} size={24} />
              </span>
              {gated && (
                <span className="bg-card type-standard-12 text-primary" style={{ padding: vars.space['8'], borderRadius: vars.radius['6'] }}>
                  {priv.id === 'free-delivery' ? '当前仅可体验 1 次' : '当前不享受专属客服'}
                </span>
              )}
            </OptionalPressable>
          </div>
        ))}
        {props.artwork && !expired && <StudyTrips cover={props.artwork.study} />}
        {member && <p className="text-center underline type-standard-12 text-tertiary" style={{ paddingBlock: vars.space['24'] }}>绿卡会员权益细则</p>}
      </div>
    )
  },
})

export default greenCardBenefitsBlock
