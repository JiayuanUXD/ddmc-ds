import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { profileHeaderDef } from './profile-header.contract.js'

export const profileHeaderBlock = defineBlock({
  ...profileHeaderDef,
  render: (props, ctx) => {
    const onAvatarPress = ctx.handler('avatarPress')
    const onSettingsPress = ctx.handler('settingsPress')
    const onMemberCardPress = ctx.handler('memberCardPress')

    const isBlackGold = props.memberType === 'black-gold'
    const isGreenCard = props.memberType === 'green-card'

    return (
      <div className="flex flex-col bg-card overflow-hidden">
        {/* 用户信息栏 */}
        <div
          className="flex items-center justify-between"
          style={{
            paddingLeft: vars.space['9'],
            paddingRight: vars.space['9'],
            paddingTop: vars.space['12'],
            paddingBottom: vars.space['10'],
          }}
        >
          {/* 头像与昵称 */}
          <OptionalPressable
            aria-label={`${props.nickname} 个人资料`}
            onPress={onAvatarPress && (() => onAvatarPress({ nickname: props.nickname }))}
            className="flex items-center text-left"
            style={{ gap: vars.space['8'] }}
          >
            <img
              src={props.avatar}
              alt={props.nickname}
              className="rounded-full object-cover shrink-0 block"
              style={{
                width: vars.size.avatar.md,
                height: vars.size.avatar.md,
              }}
            />
            <div className="flex flex-col" style={{ gap: vars.space['2'] }}>
              <div className="flex items-center" style={{ gap: vars.space['4'] }}>
                <span className="type-header-18 text-primary">{props.nickname}</span>
                {isGreenCard && (
                  <span
                    className="type-standard-10 text-brand rounded-2"
                    style={{
                      backgroundColor: vars.color.bg.brandSubtle,
                      paddingLeft: vars.space['4'],
                      paddingRight: vars.space['4'],
                      paddingTop: vars.space['1'],
                      paddingBottom: vars.space['1'],
                    }}
                  >
                    绿卡
                  </span>
                )}
                {isBlackGold && (
                  <span
                    className="type-standard-10 rounded-2"
                    style={{
                      backgroundColor: vars.profileHeader.blackGoldTagBg,
                      color: vars.profileHeader.blackGoldText,
                      paddingLeft: vars.space['4'],
                      paddingRight: vars.space['4'],
                      paddingTop: vars.space['1'],
                      paddingBottom: vars.space['1'],
                    }}
                  >
                    黑金
                  </span>
                )}
              </div>
              {props.phone && (
                <span className="type-standard-12 text-tertiary">{props.phone}</span>
              )}
            </div>
          </OptionalPressable>

          {/* 设置入口 */}
          <OptionalPressable
            onPress={onSettingsPress}
            className="hit-area-min cursor-pointer bg-transparent p-0 text-secondary"
            style={{ position: 'relative' }}
            aria-label="设置"
          >
            <Icon name="Settings" size={24} />
          </OptionalPressable>
        </div>

        {/* 会员权益引导卡片 */}
        {props.memberTitle && (
          <div
            style={{
              paddingLeft: vars.space['9'],
              paddingRight: vars.space['9'],
              paddingBottom: vars.space['8'],
            }}
          >
            <OptionalPressable
              onPress={onMemberCardPress && (() => onMemberCardPress({ memberType: props.memberType }))}
              className="appearance-none rounded-card flex w-full items-center justify-between cursor-pointer text-left"
              style={{
                paddingLeft: vars.space['12'],
                paddingRight: vars.space['12'],
                paddingTop: vars.space['8'],
                paddingBottom: vars.space['8'],
                background: isBlackGold
                  ? vars.profileHeader.blackGoldBg
                  : undefined,
                backgroundColor: isBlackGold
                  ? undefined
                  : isGreenCard
                    ? vars.color.bg.brandSubtle
                    : vars.color.bg.page,
              }}
            >
              <div className="flex flex-col" style={{ gap: vars.space['1'] }}>
                <span
                  className={
                    isBlackGold
                      ? 'type-header-14'
                      : isGreenCard
                        ? 'type-header-14 text-brand'
                        : 'type-header-14 text-primary'
                  }
                  style={{
                    color: isBlackGold ? vars.profileHeader.blackGoldText : undefined,
                  }}
                >
                  {props.memberTitle}
                </span>
                {props.memberExpire && (
                  <span
                    className={
                      isBlackGold
                        ? 'type-standard-11'
                        : isGreenCard
                          ? 'type-standard-11 text-secondary'
                          : 'type-standard-11 text-tertiary'
                    }
                    style={{
                      color: isBlackGold ? vars.profileHeader.blackGoldText : undefined,
                    }}
                  >
                    {props.memberExpire}
                  </span>
                )}
              </div>

              {props.memberActionText && (
                <div
                  className="rounded-full flex items-center justify-center"
                  style={{
                    height: vars.size['24'],
                    paddingLeft: vars.space['8'],
                    paddingRight: vars.space['8'],
                    backgroundColor: isBlackGold
                      ? vars.color.member.gold
                      : isGreenCard
                        ? vars.color.bg.brand
                        : vars.color.bg.card,
                  }}
                >
                  <span
                    className={
                      isBlackGold
                        ? 'type-standard-11 text-primary'
                        : isGreenCard
                          ? 'type-standard-11 text-inverse'
                          : 'type-standard-11 text-primary'
                    }
                  >
                    {props.memberActionText}
                  </span>
                </div>
              )}
            </OptionalPressable>
          </div>
        )}
      </div>
    )
  },
})

export default profileHeaderBlock
