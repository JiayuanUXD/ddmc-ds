import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { orderStatusHeaderDef } from './order-status-header.contract.js'

// 接手 T13：Figma AJikPirZmrpaP59L6Gqhnn 订单详情帧 25708:175995 的「订单详情/状态栏」25708:175997（372×24）：底 #F5F5F5（color.bg.page，与页面同色）、
// 左内边距 6、gap 15、纵向居中；「配送中」20/24/500 #1A1A1A（25708:175998，type-header-20）占满剩余宽度；
// 右边「详细信息」14/16/400 #1A1A1A（25708:176000，type-standard-14）+ 箭头 16（25708:176001：组件 12431:52144「Left 2」，实例旋转 180°，即向右——
// 用 ui Icon「Right 2」16），两者间距 3（25708:175999 gap 3）。外包 div 负责页面边距（P3-R15）：左右与上方 space.page.gutter（内容容器「信息」25708:175996 pad 9 / gap 9）。

export const orderStatusHeaderBlock = defineBlock({
  ...orderStatusHeaderDef,
  render: (props, ctx) => {
    const onDetailPress = ctx.handler('detailPress')
    return (
      <div style={{ margin: `${vars.space.page.gutter} ${vars.space.page.gutter} 0` }}>
        <div className="flex items-center bg-page" style={{ paddingLeft: vars.space['6'], gap: vars.space['15'] }}>
          <span className="type-header-20 text-primary min-w-0 flex-1">{props.status}</span>
          <OptionalPressable
            onPress={onDetailPress && (() => onDetailPress())}
            className="hit-area-min relative flex shrink-0 items-center cursor-pointer text-left type-standard-14 text-primary"
            style={{ gap: vars.space['3'] }}
          >
            <span>{props.detailText}</span>
            <Icon name="Right 2" size={16} className="icon-primary" />
          </OptionalPressable>
        </div>
      </div>
    )
  },
})

export default orderStatusHeaderBlock
