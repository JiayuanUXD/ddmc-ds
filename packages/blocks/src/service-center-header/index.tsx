import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { serviceCenterHeaderDef } from './service-center-header.contract.js'

export const serviceCenterHeaderBlock = defineBlock({
  ...serviceCenterHeaderDef,
  render: (props, ctx) => {
    const onBack = ctx.handler('back')
    const onToolPress = ctx.handler('toolPress')
    const isMember = props.theme === 'member'

    return (
      <div
        className={isMember ? 'flex flex-col' : 'bg-brand-subtle flex flex-col'}
        style={{
          paddingTop: vars.statusBar.height,
          paddingBottom: vars.space['9'],
          background: isMember ? vars.couponCard.memberBg : undefined,
        }}
      >
        <div
          className="flex items-center"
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
            <Icon name="Left 2" size={24} className="icon-primary" />
          </OptionalPressable>
        </div>

        <div
          className="flex items-center justify-between"
          style={{
            paddingLeft: vars.space['16'],
            paddingRight: vars.space['16'],
            paddingBottom: vars.space['10'],
            gap: vars.space['12'],
          }}
        >
          <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['6'] }}>
            <span
              className={`type-header-20 truncate ${isMember ? '' : 'text-primary'}`}
              style={{ color: isMember ? vars.couponCard.memberAccent : undefined }}
            >
              {props.greeting}
            </span>
            <span className="type-standard-14 text-secondary truncate">{props.subtitle}</span>
          </div>

          <img
            src={props.mascotImage}
            alt="叮咚客服形象"
            className="shrink-0 object-contain"
            style={{
              width: vars.size['72'],
              height: vars.size['72'],
            }}
          />
        </div>

        <div style={{ paddingLeft: vars.space['9'], paddingRight: vars.space['9'] }}>
          <div
            className="bg-card grid grid-cols-4"
            style={{
              borderRadius: vars.radius.card,
              paddingTop: vars.space['12'],
              paddingBottom: vars.space['12'],
              paddingLeft: vars.space['6'],
              paddingRight: vars.space['6'],
              rowGap: vars.space['12'],
            }}
          >
            {props.tools.map((tool) => (
              <OptionalPressable
                key={tool.id}
                onPress={onToolPress && (() => onToolPress({ id: tool.id }))}
                className="relative flex flex-col items-center justify-center text-center cursor-pointer"
                style={{
                  minHeight: vars.size['44'],
                  gap: vars.space['6'],
                }}
              >
                <div className="relative flex items-center justify-center">
                  <span
                    className={`inline-flex shrink-0 ${isMember ? '' : 'icon-primary'}`}
                    style={{ color: isMember ? vars.couponCard.memberAccent : undefined }}
                  >
                    <Icon name={tool.icon} size={24} />
                  </span>
                  {tool.badge && (
                    <span
                      className="absolute whitespace-nowrap type-standard-9 text-inverse"
                      style={{
                        top: vars.space['1'],
                        left: vars.space['12'],
                        backgroundColor: vars.color.status.error,
                        borderRadius: vars.radius.full,
                        paddingLeft: vars.space['4'],
                        paddingRight: vars.space['4'],
                        paddingTop: vars.space['1'],
                        paddingBottom: vars.space['1'],
                      }}
                    >
                      {tool.badge}
                    </span>
                  )}
                </div>
                <span className="type-standard-12 text-primary truncate">{tool.label}</span>
              </OptionalPressable>
            ))}
          </div>
        </div>
      </div>
    )
  },
})

export default serviceCenterHeaderBlock
