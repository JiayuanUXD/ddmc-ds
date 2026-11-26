import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Button, Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { paySuccessHeaderDef } from './pay-success-header.contract.js'

export const paySuccessHeaderBlock = defineBlock({
  ...paySuccessHeaderDef,
  render: (props, ctx) => {
    const onDone = ctx.handler('done')
    const onViewOrder = ctx.handler('viewOrder')
    const onAddMore = ctx.handler('addMore')
    const onTipPress = ctx.handler('tipPress')
    const isMember = props.theme === 'member'

    return (
      <div
        className={isMember ? 'flex flex-col' : 'bg-brand-subtle flex flex-col'}
        style={{
          paddingTop: vars.statusBar.height,
          paddingBottom: vars.space['12'],
          background: isMember ? vars.gradient.memberGreenDeep : undefined,
        }}
      >
        <div
          className="flex items-center justify-end"
          style={{
            height: vars.size['44'],
            paddingLeft: vars.space['12'],
            paddingRight: vars.space['12'],
          }}
        >
          <OptionalPressable
            onPress={onDone && (() => onDone())}
            className={`hit-area-min-s relative flex items-center justify-center text-center type-standard-14 cursor-pointer ${
              isMember ? 'text-inverse' : 'text-primary'
            }`}
          >
            {props.doneText}
          </OptionalPressable>
        </div>

        <div
          className="flex flex-col items-center text-center"
          style={{
            paddingLeft: vars.space['16'],
            paddingRight: vars.space['16'],
            paddingTop: vars.space['4'],
            gap: vars.space['8'],
          }}
        >
          <div className="flex items-center justify-center" style={{ gap: vars.space['8'] }}>
            <Icon
              name="circle-Check"
              size={24}
              className={isMember ? 'icon-inverse' : 'text-brand'}
            />
            <span className={`type-header-20 ${isMember ? 'text-inverse' : 'text-primary'}`}>
              {props.title}
            </span>
          </div>

          <span className={`type-standard-12 ${isMember ? 'text-inverse' : 'text-tertiary'}`}>
            {props.deliveryText}
          </span>

          {props.savingsText && (
            <div
              className="flex items-center justify-center"
              style={{ gap: vars.space['4'], color: vars.color.member.gold }}
            >
              <Icon name="Vip" size={16} />
              <span className="type-header-14">{props.savingsText}</span>
            </div>
          )}

          <div
            className="flex items-center justify-center"
            style={{
              paddingTop: vars.space['8'],
              paddingBottom: vars.space['6'],
              gap: vars.space['16'],
            }}
          >
            {isMember ? (
              <>
                <OptionalPressable
                  onPress={onViewOrder && (() => onViewOrder())}
                  className="hit-area-min-y relative flex items-center justify-center text-center type-standard-14 text-inverse cursor-pointer"
                  style={{
                    height: vars.size['32'],
                    paddingLeft: vars.space['24'],
                    paddingRight: vars.space['24'],
                    borderRadius: vars.radius.full,
                    boxShadow: `inset 0 0 0 ${vars.size['1']} ${vars.color.border.subtle}`,
                  }}
                >
                  {props.viewOrderText}
                </OptionalPressable>
                <OptionalPressable
                  onPress={onAddMore && (() => onAddMore())}
                  className="hit-area-min-y relative flex items-center justify-center text-center type-standard-14 text-inverse cursor-pointer"
                  style={{
                    height: vars.size['32'],
                    paddingLeft: vars.space['24'],
                    paddingRight: vars.space['24'],
                    borderRadius: vars.radius.full,
                    boxShadow: `inset 0 0 0 ${vars.size['1']} ${vars.color.border.subtle}`,
                  }}
                >
                  {props.addMoreText}
                </OptionalPressable>
              </>
            ) : (
              <>
                <Button variant="neutral" size="large" onPress={onViewOrder && (() => onViewOrder())}>
                  {props.viewOrderText}
                </Button>
                <Button variant="primary" size="large" onPress={onAddMore && (() => onAddMore())}>
                  {props.addMoreText}
                </Button>
              </>
            )}
          </div>
        </div>

        {props.tipText && (
          <div style={{ paddingLeft: vars.space['9'], paddingRight: vars.space['9'], paddingTop: vars.space['12'] }}>
            <OptionalPressable
              onPress={onTipPress && (() => onTipPress())}
              className={`relative w-full flex items-stretch text-left cursor-pointer ${
                isMember ? '' : 'bg-card'
              }`}
              style={{
                minHeight: vars.size['44'],
                borderRadius: vars.radius['8'],
                backgroundColor: isMember ? vars.color.bg.mask : undefined,
                paddingRight: vars.space['10'],
                gap: vars.space['8'],
              }}
            >
              <span
                className="type-header-12 shrink-0 flex items-center justify-center"
                style={{
                  backgroundColor: vars.color.status.warningSubtle,
                  color: vars.couponCard.memberAccent,
                  paddingLeft: vars.space['10'],
                  paddingRight: vars.space['10'],
                  borderTopLeftRadius: vars.radius['8'],
                  borderBottomLeftRadius: vars.radius['8'],
                }}
              >
                {props.tipTag}
              </span>
              <span
                className={`type-standard-12 flex flex-1 min-w-0 items-center truncate ${
                  isMember ? 'text-inverse' : 'text-primary'
                }`}
              >
                {props.tipText}
              </span>
              <span className="flex items-center shrink-0">
                <Icon name="Right 2" size={16} className={isMember ? 'icon-inverse' : 'icon-tertiary'} />
              </span>
            </OptionalPressable>
          </div>
        )}
      </div>
    )
  },
})

export default paySuccessHeaderBlock
