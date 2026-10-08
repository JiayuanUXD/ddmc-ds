import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { adSlotDef } from './ad-slot.contract.js'
import placeholder from './assets/placeholder.png'

// 接手 T13：Figma AJikPirZmrpaP59L6Gqhnn 订单详情帧 25708:175995 的「广告位」实例 25708:176020（组件 10079:53892，372×75）：白底 r=12（radius.card）。
// 帧里的图片层 I25708:176020;1:19787 visible=false（P8 不还原，Figma 也不给导出地址），可见的只有居中的浅灰「叮咚买菜」字标（I25708:176020;1:19788，#E8E8E8）——
// 默认图用 T10 对整块 25708:176020 的导出（assets/placeholder.png，scale 3，1116×225，逐字节搬运）。卡片高 75（ad-slot.height，帧实例 372×75），
// 图片 object-fit: cover 铺满——高度写成变量而不是随图片比例撑开：图片加载前卡片就有确定的高度，不跳动。整卡是一个入口（以 <button> 渲染时显式写左对齐与铺满，交接 §5.5）；没有绑定时渲染成不可交互的元素。
// 页面边距在外包 div 上（P3-R15）：左右与上方 space.page.gutter（「信息」25708:175996 pad 9 / gap 9）。

export const adSlotBlock = defineBlock({
  ...adSlotDef,
  render: (props, ctx) => {
    const onPress = ctx.handler('press')
    return (
      <div style={{ margin: `${vars.space.page.gutter} ${vars.space.page.gutter} 0` }}>
        <OptionalPressable
          aria-label={props.alt}
          onPress={onPress && (() => onPress())}
          className="block w-full overflow-hidden bg-card cursor-pointer text-left"
          style={{ borderRadius: vars.radius.card, height: vars.adSlot.height }}
        >
          <img src={props.image ?? placeholder} alt={props.alt} className="block h-full w-full object-cover" />
        </OptionalPressable>
      </div>
    )
  },
})

export default adSlotBlock
