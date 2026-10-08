import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Badge, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { profileBenefitBarDef } from './profile-benefit-bar.contract.js'

// 接手 T9 新建：按 ddds src/dev/pages/我的.tsx 权益栏（:372-404）还原。取值全部复用已有设计变量，没有组件值。
export const profileBenefitBarBlock = defineBlock({
  ...profileBenefitBarDef,
  render: (props, ctx) => {
    const onItemPress = ctx.handler('itemPress')

    return (
      // 卡片：外边距 9 9 0、白底、圆角 12（:373）
      <div className="rounded-card bg-card" style={{ margin: `${vars.space.page.gutter} ${vars.space.page.gutter} 0` }}>
        {/* 一行等分，上 9、下 15（:374） */}
        <div className="flex" style={{ paddingTop: vars.space['9'], paddingBottom: vars.space['15'] }}>
          {props.items.map((item) => (
            <OptionalPressable
              key={item.key}
              onPress={onItemPress && (() => onItemPress({ key: item.key, label: item.label }))}
              className="flex flex-1 flex-col items-center text-center"
              style={{ gap: vars.space['6'], paddingTop: vars.space['6'] }}
            >
              {/* 数值 DdmcSans 20/20 粗体；角标在数值右上 top -2 / right -8（:377-382） */}
              <span className="relative inline-flex items-start">
                <span className="type-price-20 text-primary">{item.value}</span>
                {item.badge != null && (
                  <span
                    className="absolute flex"
                    style={{ top: `calc(${vars.space['2']} * -1)`, right: `calc(${vars.space['8']} * -1)` }}
                  >
                    <Badge
                      type={item.badge.type ?? 'dot'}
                      size="small"
                      count={item.badge.count}
                      max={item.badge.max}
                      showZero={item.badge.showZero}
                      text={item.badge.text}
                    />
                  </span>
                )}
              </span>
              {/* 名称 12/16 主文字色（:383、:389、:398-401） */}
              <span className="type-paragraph-12 text-primary">{item.label}</span>
            </OptionalPressable>
          ))}
        </div>
      </div>
    )
  },
})

export default profileBenefitBarBlock
