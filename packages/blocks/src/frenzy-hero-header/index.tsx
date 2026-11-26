import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { frenzyHeroHeaderDef } from './frenzy-hero-header.contract.js'

export const frenzyHeroHeaderBlock = defineBlock({
  ...frenzyHeroHeaderDef,
  render: (props, ctx) => {
    const onBack = ctx.handler('back')
    const onSubscribeToggle = ctx.handler('subscribeToggle')
    const onSharePress = ctx.handler('sharePress')
    const onCartPress = ctx.handler('cartPress')
    const onNoticeAction = ctx.handler('noticeAction')
    const onFlashItemPress = ctx.handler('flashItemPress')

    return (
      <div
        className="flex flex-col"
        style={{
          paddingTop: vars.statusBar.height,
          paddingBottom: vars.space['12'],
          background: vars.gradient.promoRed,
          gap: vars.space['8'],
        }}
      >
        <div
          className="flex items-center justify-between"
          style={{
            height: vars.size['44'],
            paddingLeft: vars.space['3'],
            paddingRight: vars.space['3'],
          }}
        >
          <div className="flex items-center" style={{ gap: vars.space['6'] }}>
            <OptionalPressable
              aria-label="返回"
              onPress={onBack && (() => onBack())}
              className="flex shrink-0 items-center justify-center text-center cursor-pointer"
              style={{ width: vars.size['44'], height: vars.size['44'] }}
            >
              <Icon name="Left 2" size={24} className="icon-inverse" />
            </OptionalPressable>

            <span className="type-header-20 text-inverse">{props.title}</span>

            <OptionalPressable
              onPress={onSubscribeToggle && (() => onSubscribeToggle())}
              className="hit-area-min-y relative bg-card flex items-center justify-center text-center type-header-11 text-price cursor-pointer"
              style={{
                borderRadius: vars.radius.full,
                height: vars.size['24'],
                paddingLeft: vars.space['10'],
                paddingRight: vars.space['10'],
              }}
            >
              {props.subscribed ? '已订阅' : '+ 订阅'}
            </OptionalPressable>
          </div>

          <div className="flex shrink-0 items-center">
            <OptionalPressable
              aria-label="分享"
              onPress={onSharePress && (() => onSharePress())}
              className="flex items-center justify-center text-center cursor-pointer"
              style={{ width: vars.size['44'], height: vars.size['44'] }}
            >
              <Icon name="Share2" size={24} className="icon-inverse" />
            </OptionalPressable>
            <OptionalPressable
              aria-label="购物车"
              onPress={onCartPress && (() => onCartPress())}
              className="flex items-center justify-center text-center cursor-pointer"
              style={{ width: vars.size['44'], height: vars.size['44'] }}
            >
              <Icon name="Cart2" size={24} className="icon-inverse" />
            </OptionalPressable>
          </div>
        </div>

        <div style={{ paddingLeft: vars.space['9'], paddingRight: vars.space['9'] }}>
          <div
            className="bg-card flex items-center justify-between"
            style={{
              borderRadius: vars.radius.full,
              paddingLeft: vars.space['12'],
              paddingRight: vars.space['6'],
              paddingTop: vars.space['6'],
              paddingBottom: vars.space['6'],
              gap: vars.space['8'],
            }}
          >
            <span className="type-standard-12 text-primary flex-1 min-w-0 truncate">{props.noticeText}</span>
            <OptionalPressable
              onPress={onNoticeAction && (() => onNoticeAction())}
              className="hit-area-min-y relative flex shrink-0 items-center justify-center text-center type-header-11 text-inverse cursor-pointer"
              style={{
                background: vars.gradient.promoRedStrong,
                borderRadius: vars.radius.full,
                height: vars.size['24'],
                paddingLeft: vars.space['10'],
                paddingRight: vars.space['10'],
              }}
            >
              {props.noticeActionText}
            </OptionalPressable>
          </div>
        </div>

        <div
          className="flex items-center justify-center"
          style={{ gap: vars.space['6'], paddingTop: vars.space['2'] }}
        >
          <span className="type-header-20 text-inverse">{props.bannerLead}</span>
          <Icon name="Right 2" size={16} className="icon-inverse" />
        </div>

        <div style={{ paddingLeft: vars.space['9'], paddingRight: vars.space['9'] }}>
          <div
            className="bg-card grid grid-cols-3"
            style={{
              borderRadius: vars.radius.card,
              padding: vars.space['8'],
              gap: vars.space['8'],
            }}
          >
            {props.flashItems.map((item) => (
              <OptionalPressable
                key={item.id}
                onPress={onFlashItemPress && (() => onFlashItemPress({ id: item.id }))}
                className="flex flex-col text-left cursor-pointer"
                style={{ gap: vars.space['4'] }}
              >
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-full aspect-square object-cover bg-page"
                  style={{ borderRadius: vars.radius['8'] }}
                />
                <span className="type-standard-12 text-primary line-clamp-2">{item.title}</span>
                <span className="type-standard-10 text-price truncate">{item.hint}</span>
                <div
                  className="flex items-center justify-between"
                  style={{
                    background: vars.gradient.promoRed,
                    borderRadius: vars.radius.full,
                    paddingLeft: vars.space['6'],
                    paddingRight: vars.space['3'],
                    paddingTop: vars.space['3'],
                    paddingBottom: vars.space['3'],
                  }}
                >
                  <div className="flex flex-col">
                    <span className="type-price-12 text-inverse">{`¥${item.price}`}</span>
                    <span className="type-strike-10 text-inverse" style={{ opacity: vars.opacity.mask }}>
                      {`¥${item.originPrice}`}
                    </span>
                  </div>
                  <span
                    className="bg-card type-header-10 text-price"
                    style={{
                      borderRadius: vars.radius.full,
                      paddingLeft: vars.space['5'],
                      paddingRight: vars.space['5'],
                      paddingTop: vars.space['2'],
                      paddingBottom: vars.space['2'],
                    }}
                  >
                    闭眼买
                  </span>
                </div>
              </OptionalPressable>
            ))}
          </div>
        </div>
      </div>
    )
  },
})

export default frenzyHeroHeaderBlock
