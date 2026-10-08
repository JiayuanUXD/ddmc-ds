import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { orderTimelineDef } from './order-timeline.contract.js'

export const orderTimelineBlock = defineBlock({
  ...orderTimelineDef,
  render: (props, ctx) => {
    const onContactRider = ctx.handler('contactRider')
    const onStatusDetailPress = ctx.handler('statusDetailPress')

    return (
      <div
        className="flex flex-col bg-card rounded-card"
        style={{
          marginLeft: vars.space['9'],
          marginRight: vars.space['9'],
          marginTop: vars.space['8'],
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
          paddingTop: vars.space['12'],
          paddingBottom: vars.space['12'],
          gap: vars.space['12'],
        }}
      >
        {/* 主状态与描述 */}
        <OptionalPressable
          aria-label="查看订单状态明细"
          onPress={onStatusDetailPress}
          className="hit-area-min relative flex items-center justify-between text-left"
        >
          <div className="flex flex-col" style={{ gap: vars.space['3'] }}>
            <span className="type-header-18 text-primary">{props.orderStatus}</span>
            <span className="type-standard-12 text-secondary">{props.statusDesc}</span>
          </div>
          <Icon name="Right" size={16} className="text-tertiary shrink-0" />
        </OptionalPressable>

        {/* 配送员快捷联系 */}
        {props.riderName && props.riderPhone && (
          <div
            className="flex items-center justify-between rounded-card"
            style={{
              backgroundColor: vars.color.bg.brandSubtle,
              paddingLeft: vars.space['9'],
              paddingRight: vars.space['9'],
              paddingTop: vars.space['6'],
              paddingBottom: vars.space['6'],
            }}
          >
            <div className="flex items-center" style={{ gap: vars.space['6'] }}>
              <Icon name="Delivery" size={16} className="text-brand" />
              <span className="type-standard-12 text-primary">配送员：{props.riderName}</span>
            </div>
            <OptionalPressable
              onPress={onContactRider && (() => onContactRider({ phone: props.riderPhone! }))}
              className="hit-area-min-y flex items-center cursor-pointer bg-transparent p-0 text-center text-brand"
              style={{ position: 'relative', gap: vars.space['2'] }}
            >
              <Icon name="Call" size={12} />
              <span className="type-header-14 text-brand">联系骑士</span>
            </OptionalPressable>
          </div>
        )}

        {/* 时间轴横向步进节点 */}
        <div className="flex items-center justify-between relative" style={{ paddingTop: vars.space['4'] }}>
          {props.nodes.map((node, index) => {
            const isLast = index === props.nodes.length - 1
            return (
              <React.Fragment key={node.id}>
                <div className="flex flex-col items-center" style={{ gap: vars.space['3'] }}>
                  {/* 节点小圆点 */}
                  <div
                    className={`rounded-full flex items-center justify-center shrink-0 ${
                      node.active ? 'border-none' : 'border border-default'
                    }`}
                    style={{
                      width: vars.size['12'],
                      height: vars.size['12'],
                      backgroundColor: node.active ? vars.color.bg.brand : vars.color.bg.page,
                    }}
                  />
                  {/* 节点标题 */}
                  <span
                    className={
                      node.active
                        ? 'type-header-14 text-primary whitespace-nowrap'
                        : 'type-standard-12 text-tertiary whitespace-nowrap'
                    }
                  >
                    {node.title}
                  </span>
                  {/* 节点时间 */}
                  {node.time ? (
                    <span className="type-standard-10 text-tertiary whitespace-nowrap">
                      {node.time}
                    </span>
                  ) : (
                    <span className="type-standard-10 text-transparent whitespace-nowrap">-</span>
                  )}
                </div>

                {/* 节点间连线 */}
                {!isLast && (
                  <div
                    className="flex-1 self-start border-t"
                    style={{
                      marginTop: vars.space['5'],
                      borderColor: node.active ? vars.color.brand.default : vars.color.border.default,
                    }}
                  />
                )}
              </React.Fragment>
            )
          })}
        </div>
      </div>
    )
  },
})

export default orderTimelineBlock
