import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Badge, Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { profileMemberHeaderDef } from './profile-member-header.contract.js'

export const profileMemberHeaderBlock = defineBlock({
  ...profileMemberHeaderDef,
  render: (props, ctx) => {
    const onServicePress = ctx.handler('servicePress')
    const onSettingsPress = ctx.handler('settingsPress')
    const onNoticePress = ctx.handler('noticePress')
    const onRenewPress = ctx.handler('renewPress')

    return (
      <div
        className="flex flex-col bg-brand-subtle"
        style={{
          paddingTop: vars.statusBar.height,
          paddingLeft: vars.space['12'],
          paddingRight: vars.space['12'],
          paddingBottom: vars.space['10'],
          gap: vars.space['12'],
        }}
      >
        <div className="flex items-center justify-between" style={{ gap: vars.space['8'] }}>
          <div className="flex items-center min-w-0 flex-1" style={{ gap: vars.space['10'] }}>
            <img
              src={props.avatar}
              alt={props.nickname}
              className="shrink-0 object-cover bg-card"
              style={{
                width: vars.size['44'],
                height: vars.size['44'],
                borderRadius: vars.radius.full,
              }}
            />
            <div className="flex flex-col min-w-0" style={{ gap: vars.space['4'] }}>
              <span className="type-header-18 text-primary truncate">{props.nickname}</span>
              <div className="flex items-center" style={{ gap: vars.space['6'] }}>
                <span
                  className="inline-flex items-center bg-brand type-standard-10 text-inverse"
                  style={{
                    borderRadius: vars.radius['3'],
                    paddingLeft: vars.space['4'],
                    paddingRight: vars.space['4'],
                    gap: vars.space['2'],
                  }}
                >
                  <Icon name="Vip" size={16} className="icon-inverse" />
                  <span>{props.memberYears}</span>
                </span>
                <span className="type-standard-12 text-tertiary">{props.phone}</span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center">
            <OptionalPressable
              aria-label="客服"
              onPress={onServicePress && (() => onServicePress())}
              className="flex items-center justify-center text-center cursor-pointer"
              style={{ width: vars.size['44'], height: vars.size['44'] }}
            >
              <Icon name="Headphones" size={24} className="icon-primary" />
            </OptionalPressable>
            <OptionalPressable
              aria-label="设置"
              onPress={onSettingsPress && (() => onSettingsPress())}
              className="flex items-center justify-center text-center cursor-pointer"
              style={{ width: vars.size['44'], height: vars.size['44'] }}
            >
              <Icon name="Settings" size={24} className="icon-primary" />
            </OptionalPressable>
            <OptionalPressable
              aria-label="通知"
              onPress={onNoticePress && (() => onNoticePress())}
              className="relative flex items-center justify-center text-center cursor-pointer"
              style={{ width: vars.size['44'], height: vars.size['44'] }}
            >
              <Icon name="Bell" size={24} className="icon-primary" />
              {props.noticeCount > 0 && (
                <span className="absolute" style={{ top: vars.space['4'], right: vars.space['4'] }}>
                  <Badge count={props.noticeCount} />
                </span>
              )}
            </OptionalPressable>
          </div>
        </div>

        <div
          className="flex flex-col"
          style={{
            background: vars.gradient.memberGreen,
            borderRadius: vars.radius.card,
            padding: vars.space['10'],
            gap: vars.space['10'],
          }}
        >
          <div className="flex items-center justify-between" style={{ gap: vars.space['8'] }}>
            <div className="flex items-center min-w-0" style={{ gap: vars.space['6'] }}>
              <span className="inline-flex shrink-0" style={{ color: vars.color.member.gold }}>
                <Icon name="Vip" size={16} />
              </span>
              <span className="type-header-14 text-inverse truncate">
                {`累计为您节省 ¥${props.savedAmount}`}
              </span>
            </div>

            <OptionalPressable
              onPress={onRenewPress && (() => onRenewPress())}
              className="hit-area-min-y relative flex shrink-0 items-center justify-center text-center type-header-12 cursor-pointer"
              style={{
                background: vars.gradient.memberGold,
                color: vars.couponCard.memberUseText,
                height: vars.size['28'],
                borderRadius: vars.radius.full,
                paddingLeft: vars.space['10'],
                paddingRight: vars.space['8'],
                gap: vars.space['2'],
              }}
            >
              <span>{props.renewText}</span>
              <Icon name="Right 2" size={12} />
            </OptionalPressable>
          </div>

          <div className="grid grid-cols-3" style={{ gap: vars.space['6'] }}>
            <div
              className="bg-card flex flex-col justify-between"
              style={{ borderRadius: vars.radius['8'], padding: vars.space['8'], gap: vars.space['6'] }}
            >
              <div className="flex flex-col" style={{ gap: vars.space['2'] }}>
                <span className="type-header-14 text-primary">开卡礼</span>
                <span
                  className="type-standard-9 truncate"
                  style={{
                    background: vars.couponCard.memberBg,
                    color: vars.couponCard.memberAccent,
                    borderRadius: vars.radius['3'],
                    paddingLeft: vars.space['4'],
                    paddingRight: vars.space['4'],
                  }}
                >
                  送39.9+60天会员
                </span>
              </div>
              <span className="type-standard-11 text-brand">已解锁2项好礼</span>
            </div>

            <div
              className="bg-card flex flex-col items-center text-center justify-between"
              style={{ borderRadius: vars.radius['8'], padding: vars.space['8'], gap: vars.space['4'] }}
            >
              <span className="type-header-14 text-primary">免费领菜</span>
              <img
                src={props.freeVegImage}
                alt="免费领菜"
                className="object-cover bg-page"
                style={{ width: vars.size['44'], height: vars.size['44'], borderRadius: vars.radius['6'] }}
              />
              <span className="type-standard-11 text-brand">✓ 已领取</span>
            </div>

            <div
              className="bg-card flex flex-col items-center text-center justify-between"
              style={{ borderRadius: vars.radius['8'], padding: vars.space['8'], gap: vars.space['4'] }}
            >
              <span className="type-header-14 text-primary">绿卡专享券</span>
              <div
                className="w-full flex flex-col items-center"
                style={{
                  background: vars.couponCard.memberBg,
                  borderRadius: vars.radius['6'],
                  paddingTop: vars.space['4'],
                  paddingBottom: vars.space['4'],
                }}
              >
                <span className="type-price-16" style={{ color: vars.couponCard.memberAccent }}>
                  {`¥${props.couponAmount}`}
                </span>
                <span className="type-standard-10 text-tertiary">全场通用</span>
              </div>
              <span className="type-standard-11 text-tertiary">已领取</span>
            </div>
          </div>
        </div>
      </div>
    )
  },
})

export default profileMemberHeaderBlock
