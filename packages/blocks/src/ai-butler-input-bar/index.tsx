import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { aiButlerInputBarDef } from './ai-butler-input-bar.contract.js'

export const aiButlerInputBarBlock = defineBlock({
  ...aiButlerInputBarDef,
  render: (props, ctx) => {
    const onPromptPress = ctx.handler('promptPress')
    const onCameraPress = ctx.handler('cameraPress')
    const onVoicePress = ctx.handler('voicePress')
    const onMorePress = ctx.handler('morePress')

    return (
      <div
        className="bg-card flex flex-col"
        style={{
          paddingLeft: vars.space['10'],
          paddingRight: vars.space['10'],
          paddingTop: vars.space['6'],
          paddingBottom: vars.space['8'],
          gap: vars.space['4'],
          borderTop: `${vars.size['1']} solid ${vars.color.border.divider}`,
        }}
      >
        <div
          className="flex items-center overflow-x-auto"
          style={{ gap: vars.space['8'], scrollbarWidth: 'none' }}
        >
          {props.prompts.map((chip) => (
            <OptionalPressable
              key={chip.id}
              onPress={onPromptPress && (() => onPromptPress({ id: chip.id, label: chip.label }))}
              className="flex shrink-0 items-center justify-center text-center cursor-pointer"
              style={{ minHeight: vars.size['44'] }}
            >
              <span
                className="bg-page flex items-center type-standard-12 text-primary whitespace-nowrap"
                style={{
                  borderRadius: vars.radius.full,
                  paddingLeft: vars.space['10'],
                  paddingRight: vars.space['10'],
                  paddingTop: vars.space['6'],
                  paddingBottom: vars.space['6'],
                  gap: vars.space['4'],
                }}
              >
                <span>{chip.label}</span>
                {chip.badge && (
                  <span
                    className="type-standard-10"
                    style={{
                      backgroundColor: vars.color.status.infoSubtle,
                      color: vars.color.status.info,
                      borderRadius: vars.radius['3'],
                      paddingLeft: vars.space['3'],
                      paddingRight: vars.space['3'],
                    }}
                  >
                    {chip.badge}
                  </span>
                )}
              </span>
            </OptionalPressable>
          ))}
        </div>

        <div
          className="bg-page flex items-center"
          style={{
            height: vars.size['44'],
            borderRadius: vars.radius.full,
            paddingLeft: vars.space['4'],
            paddingRight: vars.space['4'],
          }}
        >
          <OptionalPressable
            aria-label="拍照识别"
            onPress={onCameraPress && (() => onCameraPress())}
            className="flex shrink-0 items-center justify-center text-center cursor-pointer"
            style={{ width: vars.size['44'], height: vars.size['44'] }}
          >
            <Icon name="Camera" size={24} className="icon-primary" />
          </OptionalPressable>

          <span className="flex-1 min-w-0 type-standard-14 text-tertiary truncate">
            {props.placeholder}
          </span>

          <OptionalPressable
            aria-label="语音输入"
            onPress={onVoicePress && (() => onVoicePress())}
            className="flex shrink-0 items-center justify-center text-center cursor-pointer"
            style={{ width: vars.size['44'], height: vars.size['44'] }}
          >
            <Icon name="Microphone" size={24} className="icon-primary" />
          </OptionalPressable>

          <OptionalPressable
            aria-label="更多功能"
            onPress={onMorePress && (() => onMorePress())}
            className="flex shrink-0 items-center justify-center text-center cursor-pointer"
            style={{ width: vars.size['44'], height: vars.size['44'] }}
          >
            <Icon name="circle-Plus" size={24} className="icon-primary" />
          </OptionalPressable>
        </div>
      </div>
    )
  },
})

export default aiButlerInputBarBlock
