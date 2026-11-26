import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Badge, Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { miniProductFeedDef } from './mini-product-feed.contract.js'

export const miniProductFeedBlock = defineBlock({
  ...miniProductFeedDef,
  render: (props, ctx) => {
    const onBack = ctx.handler('back')
    const onShare = ctx.handler('share')
    const onAddCart = ctx.handler('addCart')
    const onCartPress = ctx.handler('cartPress')
    const onFavorite = ctx.handler('favorite')

    return (
      <div
        className="flex flex-col"
        style={{
          background: vars.gradient.memberGreenDeep,
          paddingTop: vars.statusBar.height,
          paddingLeft: vars.space['10'],
          paddingRight: vars.space['10'],
          paddingBottom: vars.space['16'],
          gap: vars.space['10'],
        }}
      >
        <div className="flex items-center justify-between" style={{ height: vars.size['44'] }}>
          <OptionalPressable
            aria-label="返回"
            onPress={onBack && (() => onBack())}
            className="flex items-center justify-center text-center cursor-pointer"
            style={{
              width: vars.size['44'],
              height: vars.size['44'],
              borderRadius: vars.radius.full,
              backgroundColor: vars.color.bg.mask,
            }}
          >
            <Icon name="Left 2" size={24} className="icon-inverse" />
          </OptionalPressable>
          <OptionalPressable
            aria-label="分享"
            onPress={onShare && (() => onShare())}
            className="flex items-center justify-center text-center cursor-pointer"
            style={{
              width: vars.size['44'],
              height: vars.size['44'],
              borderRadius: vars.radius.full,
              backgroundColor: vars.color.bg.mask,
            }}
          >
            <Icon name="Share" size={24} className="icon-inverse" />
          </OptionalPressable>
        </div>

        <div
          className="bg-card flex flex-col overflow-hidden"
          style={{ borderRadius: vars.radius.card, padding: vars.space['12'], gap: vars.space['10'] }}
        >
          <div className="relative w-full aspect-square overflow-hidden bg-page" style={{ borderRadius: vars.radius['8'] }}>
            <img src={props.image} alt={props.title} className="w-full h-full object-cover" />
            <span
              className="absolute type-standard-11 text-inverse"
              style={{
                right: vars.space['8'],
                bottom: vars.space['8'],
                backgroundColor: vars.color.bg.mask,
                borderRadius: vars.radius.full,
                paddingLeft: vars.space['8'],
                paddingRight: vars.space['8'],
                paddingTop: vars.space['2'],
                paddingBottom: vars.space['2'],
              }}
            >
              {props.imageCounter}
            </span>
          </div>

          <div
            className="bg-page flex items-center"
            style={{ borderRadius: vars.radius['6'], padding: vars.space['8'], gap: vars.space['8'] }}
          >
            <span className="type-standard-12 text-tertiary shrink-0">{props.reviewCountText}</span>
            <span className="type-standard-12 text-primary truncate">{props.reviewQuote}</span>
          </div>

          <div className="flex items-center justify-between" style={{ gap: vars.space['8'] }}>
            <div className="flex items-baseline" style={{ gap: vars.space['4'] }}>
              <span className="type-price-24 text-brand">{`¥${props.memberPrice}`}</span>
              <span
                className="type-standard-10 text-inverse bg-brand"
                style={{ borderRadius: vars.radius['3'], paddingLeft: vars.space['4'], paddingRight: vars.space['4'] }}
              >
                绿卡价
              </span>
              <span className="type-standard-11 text-tertiary">{props.unit}</span>
              <span className="type-price-14 text-status-error">{`¥${props.normalPrice}`}</span>
            </div>
            <span className="type-standard-11" style={{ color: vars.couponCard.memberAccent }}>
              {props.recentOrderText}
            </span>
          </div>

          <div className="flex items-center" style={{ gap: vars.space['6'] }}>
            {props.badges.map((b, idx) => (
              <span
                key={idx}
                className={['shrink-0 type-standard-10 text-inverse', idx === 0 ? 'bg-brand' : ''].join(' ')}
                style={{
                  backgroundColor: idx === 0 ? undefined : vars.color.status.error,
                  borderRadius: vars.radius['3'],
                  paddingLeft: vars.space['4'],
                  paddingRight: vars.space['4'],
                }}
              >
                {b}
              </span>
            ))}
            <span className="type-header-16 text-primary truncate">{props.title}</span>
          </div>

          <div
            className="flex items-center justify-between"
            style={{
              background: vars.couponCard.memberBg,
              borderRadius: vars.radius['6'],
              paddingLeft: vars.space['8'],
              paddingRight: vars.space['8'],
              paddingTop: vars.space['6'],
              paddingBottom: vars.space['6'],
            }}
          >
            <div className="flex items-center" style={{ gap: vars.space['6'] }}>
              <span
                className="type-standard-10 text-inverse"
                style={{
                  backgroundColor: vars.color.member.gold,
                  borderRadius: vars.radius['3'],
                  paddingLeft: vars.space['4'],
                  paddingRight: vars.space['4'],
                }}
              >
                TOP
              </span>
              <span className="type-standard-12" style={{ color: vars.couponCard.memberAccent }}>
                {props.rankText}
              </span>
            </div>
            <Icon name="Right 2" size={12} className="icon-tertiary" />
          </div>

          <div className="flex items-center" style={{ gap: vars.space['8'], paddingTop: vars.space['4'] }}>
            <OptionalPressable
              aria-label="购物车"
              onPress={onCartPress && (() => onCartPress())}
              className="relative flex shrink-0 items-center justify-center text-center cursor-pointer"
              style={{ width: vars.size['44'], height: vars.size['44'] }}
            >
              <Icon name="Cart2" size={24} className="icon-primary" />
              {props.cartCount > 0 && (
                <span className="absolute" style={{ top: vars.space['2'], right: vars.space['2'] }}>
                  <Badge count={props.cartCount} />
                </span>
              )}
            </OptionalPressable>
            <OptionalPressable
              aria-label="收藏"
              onPress={onFavorite && (() => onFavorite())}
              className="flex shrink-0 items-center justify-center text-center cursor-pointer"
              style={{ width: vars.size['44'], height: vars.size['44'] }}
            >
              <Icon name="Star" size={24} className="icon-primary" />
            </OptionalPressable>
            <OptionalPressable
              onPress={onAddCart && (() => onAddCart())}
              className="flex flex-1 items-center justify-center text-center bg-brand type-header-16 text-inverse cursor-pointer"
              style={{ height: vars.size['44'], borderRadius: vars.radius.full }}
            >
              加入购物车
            </OptionalPressable>
          </div>
        </div>
      </div>
    )
  },
})

export default miniProductFeedBlock
