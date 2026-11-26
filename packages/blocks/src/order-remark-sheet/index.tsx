import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { orderRemarkSheetDef } from './order-remark-sheet.contract.js'

export const orderRemarkSheetBlock = defineBlock({
  ...orderRemarkSheetDef,
  render: (props, ctx) => {
    const { allowCall, allowKnock, leaveAtSpot, selectedSpot } = props
    const onSave = ctx.handler('save')

    return (
      <div className="bg-page flex flex-col" style={{ padding: vars.space['12'], gap: vars.space['10'] }}>
        <div className="flex items-center justify-center" style={{ gap: vars.space['4'] }}>
          <Icon name="Location" size={12} className="icon-tertiary" />
          <span className="type-standard-12 text-tertiary truncate">{props.addressLine}</span>
        </div>

        <div className="bg-card flex flex-col" style={{ borderRadius: vars.radius.card, padding: vars.space['12'], gap: vars.space['10'] }}>
          <div className="flex items-center justify-between" style={{ gap: vars.space['8'] }}>
            <span className="type-header-14 text-primary">骑手电话联系</span>
            <div className="flex items-center" style={{ gap: vars.space['8'] }}>
              <span
                className={[
                  'flex items-center justify-center type-standard-12',
                  allowCall ? 'bg-brand-subtle text-brand' : 'bg-page text-secondary',
                ].join(' ')}
                style={{
                  height: vars.size['28'],
                  minWidth: vars.size['44'],
                  borderRadius: vars.radius.full,
                  paddingLeft: vars.space['12'],
                  paddingRight: vars.space['12'],
                }}
              >
                允许
              </span>
              <span
                className={[
                  'flex items-center justify-center type-standard-12',
                  !allowCall ? 'bg-brand-subtle text-brand' : 'bg-page text-secondary',
                ].join(' ')}
                style={{
                  height: vars.size['28'],
                  minWidth: vars.size['44'],
                  borderRadius: vars.radius.full,
                  paddingLeft: vars.space['12'],
                  paddingRight: vars.space['12'],
                }}
              >
                不允许
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between" style={{ gap: vars.space['8'] }}>
            <span className="type-header-14 text-primary">骑手敲门/按门铃</span>
            <div className="flex items-center" style={{ gap: vars.space['8'] }}>
              <span
                className={[
                  'flex items-center justify-center type-standard-12',
                  allowKnock ? 'bg-brand-subtle text-brand' : 'bg-page text-secondary',
                ].join(' ')}
                style={{
                  height: vars.size['28'],
                  minWidth: vars.size['44'],
                  borderRadius: vars.radius.full,
                  paddingLeft: vars.space['12'],
                  paddingRight: vars.space['12'],
                }}
              >
                允许
              </span>
              <span
                className={[
                  'flex items-center justify-center type-standard-12',
                  !allowKnock ? 'bg-brand-subtle text-brand' : 'bg-page text-secondary',
                ].join(' ')}
                style={{
                  height: vars.size['28'],
                  minWidth: vars.size['44'],
                  borderRadius: vars.radius.full,
                  paddingLeft: vars.space['12'],
                  paddingRight: vars.space['12'],
                }}
              >
                不允许
              </span>
            </div>
          </div>
        </div>

        <div className="bg-card flex flex-col" style={{ borderRadius: vars.radius.card, padding: vars.space['12'], gap: vars.space['10'] }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center" style={{ gap: vars.space['4'] }}>
              <span className="type-header-14 text-primary">联系不上我时放指定位置</span>
              <Icon name="Question circle" size={16} className="icon-tertiary" />
            </div>
            <span
              className={['flex shrink-0 items-center', leaveAtSpot ? 'justify-end bg-brand' : 'justify-start bg-page'].join(' ')}
              style={{
                width: vars.switch.widthMedium,
                height: vars.size['24'],
                borderRadius: vars.radius.full,
                padding: vars.space['2'],
              }}
            >
              <span
                className="bg-card block"
                style={{ width: vars.size['20'], height: vars.size['20'], borderRadius: vars.radius.full }}
              />
            </span>
          </div>

          {leaveAtSpot && (
            <div className="flex flex-wrap" style={{ gap: vars.space['8'] }}>
              {props.spotOptions.map((spot) => {
                const active = spot === selectedSpot
                return (
                  <span
                    key={spot}
                    className={[
                      'flex items-center justify-center type-standard-12',
                      active ? 'bg-brand-subtle text-brand' : 'bg-page text-secondary',
                    ].join(' ')}
                    style={{
                      height: vars.size['32'],
                      borderRadius: vars.radius.full,
                      paddingLeft: vars.space['12'],
                      paddingRight: vars.space['12'],
                    }}
                  >
                    {spot}
                  </span>
                )
              })}
            </div>
          )}
        </div>

        <div className="bg-card flex items-center justify-between" style={{ borderRadius: vars.radius.card, padding: vars.space['12'] }}>
          <span className="type-header-14 text-primary">如遇缺货</span>
          <div className="flex items-center" style={{ gap: vars.space['4'] }}>
            <span className="type-standard-14 text-primary">{props.outOfStockPolicy}</span>
            <Icon name="Down 2" size={12} className="icon-tertiary" />
          </div>
        </div>

        <div className="bg-card flex flex-col" style={{ borderRadius: vars.radius.card, padding: vars.space['12'], gap: vars.space['10'] }}>
          <div className="flex items-center justify-between">
            <span className="type-header-14 text-primary">其他收货说明</span>
            <div className="flex items-center" style={{ gap: vars.space['4'] }}>
              <span className="type-standard-12 text-secondary">仅用于本次订单</span>
              <Icon name="Right 2" size={12} className="icon-tertiary" />
            </div>
          </div>

          <div
            className="bg-page flex flex-col justify-between"
            style={{
              minHeight: vars.textArea.minHeight,
              borderRadius: vars.radius['8'],
              padding: vars.space['10'],
            }}
          >
            <span className="type-standard-12 text-tertiary">可以告诉我们您的特殊需求</span>
            <span className="type-standard-11 text-tertiary self-end">0/200</span>
          </div>

          <div className="flex flex-col" style={{ gap: vars.space['6'] }}>
            <span className="type-standard-12 text-secondary">快捷备注</span>
            <div className="flex flex-wrap" style={{ gap: vars.space['6'] }}>
              {props.quickRemarks.map((q) => (
                <span
                  key={q}
                  className="bg-page type-standard-12 text-primary"
                  style={{
                    borderRadius: vars.radius.full,
                    paddingLeft: vars.space['10'],
                    paddingRight: vars.space['10'],
                    paddingTop: vars.space['4'],
                    paddingBottom: vars.space['4'],
                  }}
                >
                  {q}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col" style={{ gap: vars.space['8'] }}>
          <div className="flex items-center justify-center" style={{ gap: vars.space['4'] }}>
            <Icon name="Info circle" size={12} className="icon-tertiary" />
            <span className="type-standard-11 text-tertiary">除“其他收货说明”外其他修改将默认应用于当前地址</span>
          </div>
          <OptionalPressable
            onPress={onSave && (() => onSave())}
            className="w-full flex items-center justify-center text-center bg-brand type-header-16 text-inverse cursor-pointer"
            style={{ height: vars.size['44'], borderRadius: vars.radius.full }}
          >
            保存
          </OptionalPressable>
        </div>
      </div>
    )
  },
})

export default orderRemarkSheetBlock
