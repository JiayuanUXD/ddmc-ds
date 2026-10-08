import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Badge, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { profileOrderBeltDef } from './profile-order-belt.contract.js'

// 接手 T9：按 ddds src/dev/pages/我的.tsx 订单栏（:406-444）还原。每处取值后面的「:行」都指这个文件。
export const profileOrderBeltBlock = defineBlock({
  ...profileOrderBeltDef,
  render: (props, ctx) => {
    const onOrderStatusPress = ctx.handler('orderStatusPress')
    const onTrackingPress = ctx.handler('trackingPress')
    const iconBox: React.CSSProperties = { width: vars.profileOrderBelt.iconBoxSize, height: vars.profileOrderBelt.iconBoxSize }

    return (
      // 卡片：外边距 9 9 0、白底、圆角 12、裁切（:407）
      <div className="overflow-hidden rounded-card bg-card" style={{ margin: `${vars.space.page.gutter} ${vars.space.page.gutter} 0` }}>
        {/* 5 个入口等分一行，上 9、下 3（:409-411） */}
        <div className="flex" style={{ paddingTop: vars.space['9'], paddingBottom: vars.space['3'] }}>
          {props.items.map((item) => (
            <OptionalPressable
              key={item.key}
              onPress={onOrderStatusPress && (() => onOrderStatusPress({ key: item.key, label: item.label }))}
              className="flex flex-1 flex-col items-center text-center"
            >
              {/* 40×40 图标容器，图片按素材原尺寸居中、不超出容器；角标在容器 top 2 / right 2（:413-426） */}
              <span className="relative flex items-center justify-center" style={iconBox}>
                <img src={item.image} alt="" className="block" style={{ maxWidth: '100%', maxHeight: '100%' }} />
                {item.badge != null && (
                  <span className="absolute flex" style={{ top: vars.space['2'], right: vars.space['2'] }}>
                    <Badge
                      type={item.badge.type ?? 'count'}
                      size="large"
                      bordered
                      count={item.badge.count}
                      max={item.badge.max}
                      showZero={item.badge.showZero}
                      text={item.badge.text}
                    />
                  </span>
                )}
              </span>
              <span className="type-paragraph-12 text-primary">{item.label}</span>
            </OptionalPressable>
          ))}
        </div>

        {/* 订单跟踪卡：外边距 0 3 3；底 #fafafc、圆角 9、内边距 6、间距 6（:433-443） */}
        {props.tracking && (
          <div style={{ margin: `0 ${vars.space['3']} ${vars.space['3']}` }}>
            <OptionalPressable
              onPress={onTrackingPress}
              className="flex w-full items-center text-left"
              style={{
                backgroundColor: vars.profileOrderBelt.trackingBg,
                borderRadius: vars.radius['9'],
                gap: vars.space['6'],
                padding: vars.space['6'],
              }}
            >
              <img
                src={props.tracking.image}
                alt=""
                className="block shrink-0 object-cover"
                style={{ width: vars.size['44'], height: vars.size['44'], borderRadius: vars.radius['6'] }}
              />
              <span className="flex min-w-0 flex-1 flex-col" style={{ gap: vars.space['6'] }}>
                <span className="text-primary" style={{ font: vars.profileOrderBelt.trackingStatusText }}>
                  {props.tracking.status}
                </span>
                <span className="type-standard-11 text-secondary">{props.tracking.text}</span>
              </span>
            </OptionalPressable>
          </div>
        )}
      </div>
    )
  },
})

export default profileOrderBeltBlock
