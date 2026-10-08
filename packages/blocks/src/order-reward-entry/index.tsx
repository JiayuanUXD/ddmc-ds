import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import fishPond from './assets/fish-pond.png'
import { orderRewardEntryDef } from './order-reward-entry.contract.js'

// 接手 T13：Figma AJikPirZmrpaP59L6Gqhnn 订单详情帧 25708:175995 的「鱼塘」25708:176008（372×45）：白底 r=12（radius.card）裁切、pad 9/15、
// 两端对齐、纵向居中。左组 25708:176009 gap 6：图标 27×27（「1_04709」25708:176010 整组切图 → order-reward-entry.icon-size）+
// 「叮咚鱼塘奖励」14/16/400 #1A1A1A（25708:176016）；右组 25708:176017 gap 3：「20g饲料待领取」14/16/400（25708:176018 runs：「20g」#FF3133
// → text-price，「饲料待领取」#1A1A1A）+ 箭头 16（25708:176019：组件 12431:52144「Left 2」，实例旋转 180°，即向右——用 ui Icon「Right 2」16）。
// 整卡是一个入口（以 <button> 渲染时显式写左对齐与铺满，交接 §5.5）；没有绑定时渲染成不可交互的元素。
// 页面边距在外包 div 上（P3-R15）：左右与上方 space.page.gutter（「信息」25708:175996 pad 9 / gap 9）。

export const orderRewardEntryBlock = defineBlock({
  ...orderRewardEntryDef,
  render: (props, ctx) => {
    const onPress = ctx.handler('press')
    return (
      <div style={{ margin: `${vars.space.page.gutter} ${vars.space.page.gutter} 0` }}>
        <OptionalPressable
          onPress={onPress && (() => onPress())}
          className="flex w-full items-center justify-between overflow-hidden bg-card cursor-pointer text-left"
          style={{ borderRadius: vars.radius.card, padding: `${vars.space['9']} ${vars.space['15']}`, gap: vars.space['15'] }}
        >
          <span className="flex min-w-0 items-center" style={{ gap: vars.space['6'] }}>
            <img
              src={props.icon ?? fishPond}
              alt=""
              className="block shrink-0"
              style={{ width: vars.orderRewardEntry.iconSize, height: vars.orderRewardEntry.iconSize }}
            />
            <span className="type-standard-14 text-primary truncate">{props.title}</span>
          </span>
          <span className="flex shrink-0 items-center" style={{ gap: vars.space['3'] }}>
            <span className="type-standard-14 text-primary whitespace-nowrap">
              {props.highlight && <span className="text-price">{props.highlight}</span>}
              <span>{props.text}</span>
            </span>
            <Icon name="Right 2" size={16} className="icon-primary" />
          </span>
        </OptionalPressable>
      </div>
    )
  },
})

export default orderRewardEntryBlock
