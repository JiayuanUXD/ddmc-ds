import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { aiButlerChatDef } from './ai-butler-chat.contract.js'

const FEEDBACK_ACTIONS = [
  { key: 'speak', label: '朗读', icon: 'Volume up' as const },
  { key: 'copy', label: '复制', icon: 'Copy' as const },
  { key: 'dislike', label: '点踩', icon: 'Dislike' as const },
  { key: 'like', label: '点赞', icon: 'like' as const },
]

export const aiButlerChatBlock = defineBlock({
  ...aiButlerChatDef,
  render: (props, ctx) => {
    const onBack = ctx.handler('back')
    const onCartPress = ctx.handler('cartPress')
    const onFeedbackPress = ctx.handler('feedbackPress')

    return (
      <div className="flex flex-col bg-page" style={{ paddingBottom: vars.space['16'], gap: vars.space['12'] }}>
        <div
          className="bg-card flex flex-col"
          style={{
            paddingTop: vars.statusBar.height,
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
            <div className="flex items-center" style={{ gap: vars.space['4'] }}>
              <OptionalPressable
                aria-label="返回"
                onPress={onBack && (() => onBack())}
                className="flex shrink-0 items-center justify-center text-center cursor-pointer"
                style={{ width: vars.size['44'], height: vars.size['44'] }}
              >
                <Icon name="Left 2" size={24} className="icon-primary" />
              </OptionalPressable>

              <span
                className="flex items-center justify-center type-header-12 text-inverse"
                style={{
                  width: vars.size['24'],
                  height: vars.size['24'],
                  borderRadius: vars.radius.full,
                  backgroundColor: vars.color.status.info,
                }}
              >
                Ai
              </span>
              <span className="type-header-18" style={{ color: vars.color.status.info }}>
                {props.title}
              </span>
            </div>

            <OptionalPressable
              aria-label="购物车"
              onPress={onCartPress && (() => onCartPress())}
              className="flex shrink-0 items-center justify-center text-center cursor-pointer"
              style={{ width: vars.size['44'], height: vars.size['44'] }}
            >
              <Icon name="Cart2" size={24} className="icon-primary" />
            </OptionalPressable>
          </div>
        </div>

        <div
          className="flex flex-col"
          style={{
            paddingLeft: vars.space['12'],
            paddingRight: vars.space['12'],
            gap: vars.space['12'],
          }}
        >
          <div
            className="bg-card flex flex-col overflow-hidden"
            style={{ borderRadius: vars.radius.card }}
          >
            <div
              className="flex items-center justify-between"
              style={{
                backgroundColor: vars.color.status.infoSubtle,
                padding: vars.space['12'],
                gap: vars.space['8'],
              }}
            >
              <div className="flex flex-col" style={{ gap: vars.space['4'] }}>
                <span className="type-header-16 text-primary">{props.dailyTitle}</span>
                <span className="type-standard-12 text-tertiary">{props.dateText}</span>
              </div>
              <div className="flex flex-col items-end" style={{ gap: vars.space['4'] }}>
                <span className="type-header-14 text-primary">{props.weatherMain}</span>
                <span className="type-standard-12 text-tertiary">{props.weatherRange}</span>
              </div>
            </div>

            <div className="flex flex-col" style={{ padding: vars.space['12'], gap: vars.space['10'] }}>
              <p className="type-paragraph-14 text-primary m-0">
                <span className="type-header-14">{props.alertLead}</span>
                {props.alertBody}
              </p>

              <span className="type-standard-14 text-primary">{props.tipHeading}</span>

              <div className="flex flex-col" style={{ gap: vars.space['8'] }}>
                {props.tips.map((tip, idx) => (
                  <p key={idx} className="type-paragraph-14 text-primary m-0">
                    <span className="type-header-14">{`• ${tip.lead}`}</span>
                    {tip.detail}
                  </p>
                ))}
              </div>

              <span className="type-standard-11 text-tertiary">AI 生成仅供参考</span>

              <div className="flex items-center justify-between">
                <div className="flex items-center" style={{ gap: vars.space['6'] }}>
                  {FEEDBACK_ACTIONS.map((act) => (
                    <OptionalPressable
                      key={act.key}
                      aria-label={act.label}
                      onPress={onFeedbackPress && (() => onFeedbackPress({ action: act.key }))}
                      className="bg-page flex items-center justify-center text-center cursor-pointer"
                      style={{
                        width: vars.size['44'],
                        height: vars.size['44'],
                        borderRadius: vars.radius['8'],
                      }}
                    >
                      <Icon name={act.icon} size={16} className="icon-secondary" />
                    </OptionalPressable>
                  ))}
                </div>

                <OptionalPressable
                  aria-label="分享"
                  onPress={onFeedbackPress && (() => onFeedbackPress({ action: 'share' }))}
                  className="bg-page flex items-center justify-center text-center cursor-pointer"
                  style={{
                    width: vars.size['44'],
                    height: vars.size['44'],
                    borderRadius: vars.radius['8'],
                  }}
                >
                  <Icon name="Share2" size={16} className="icon-secondary" />
                </OptionalPressable>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <div
              className="type-standard-16 text-primary"
              style={{
                backgroundColor: vars.color.status.infoSubtle,
                borderRadius: vars.radius.card,
                paddingLeft: vars.space['14'],
                paddingRight: vars.space['14'],
                paddingTop: vars.space['10'],
                paddingBottom: vars.space['10'],
              }}
            >
              {props.userQuestion}
            </div>
          </div>

          <div
            className="bg-card flex flex-col"
            style={{
              borderRadius: vars.radius.card,
              padding: vars.space['14'],
              gap: vars.space['12'],
            }}
          >
            <p className="type-paragraph-14 text-primary m-0">{props.aiReply}</p>
            <p className="type-paragraph-14 text-primary m-0">{props.aiFollowUp}</p>
            <span className="type-standard-11 text-tertiary">AI 生成仅供参考</span>
          </div>
        </div>
      </div>
    )
  },
})

export default aiButlerChatBlock
