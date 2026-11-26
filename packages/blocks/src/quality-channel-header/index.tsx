import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { qualityChannelHeaderDef } from './quality-channel-header.contract.js'

export const qualityChannelHeaderBlock = defineBlock({
  ...qualityChannelHeaderDef,
  render: (props, ctx) => {
    const onBack = ctx.handler('back')
    const onSharePress = ctx.handler('sharePress')
    const onCartPress = ctx.handler('cartPress')
    const onTopicSelect = ctx.handler('topicSelect')

    return (
      <div
        className="flex flex-col"
        style={{
          paddingTop: vars.statusBar.height,
          paddingBottom: vars.space['10'],
          background: vars.gradient.memberGreenDeep,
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
          <OptionalPressable
            aria-label="返回"
            onPress={onBack && (() => onBack())}
            className="flex shrink-0 items-center justify-center text-center cursor-pointer"
            style={{ width: vars.size['44'], height: vars.size['44'] }}
          >
            <Icon name="Left 2" size={24} className="icon-inverse" />
          </OptionalPressable>

          <span className="type-header-18 text-inverse truncate">{props.title}</span>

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

        <div
          className="flex overflow-x-auto"
          style={{
            paddingLeft: vars.space['9'],
            paddingRight: vars.space['9'],
            gap: vars.space['6'],
            scrollbarWidth: 'none',
          }}
        >
          {props.topics.map((topic) => {
            const active = topic.id === props.activeTopicId
            return (
              <OptionalPressable
                key={topic.id}
                onPress={onTopicSelect && (() => onTopicSelect({ id: topic.id }))}
                className={`flex shrink-0 flex-col items-center justify-center text-center cursor-pointer ${
                  active ? 'bg-brand-subtle' : 'bg-card'
                }`}
                style={{
                  minWidth: vars.size['44'],
                  minHeight: vars.size['44'],
                  borderRadius: vars.radius['8'],
                  padding: vars.space['6'],
                  gap: vars.space['4'],
                  boxShadow: active
                    ? `inset 0 0 0 ${vars.size['2']} ${vars.color.brand.default}`
                    : undefined,
                }}
              >
                <img
                  src={topic.image}
                  alt={topic.label}
                  className="object-contain"
                  style={{
                    width: vars.size['36'],
                    height: vars.size['36'],
                    borderRadius: vars.radius.full,
                  }}
                />
                <span
                  className={`whitespace-nowrap ${
                    active ? 'type-header-11 text-brand' : 'type-standard-11 text-primary'
                  }`}
                >
                  {topic.label}
                </span>
              </OptionalPressable>
            )
          })}
        </div>
      </div>
    )
  },
})

export default qualityChannelHeaderBlock
