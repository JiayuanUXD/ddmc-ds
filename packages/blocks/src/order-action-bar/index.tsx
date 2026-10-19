import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, LayerImg, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { ADD_ITEMS_GOODS_LAYER, FREE_DELIVERY_BADGE_LAYER } from './assets/layers.js'
import { orderActionBarDef } from './order-action-bar.contract.js'
import { OrderButton } from './order-button.js'

// 接手 T11：按 Figma AJikPirZmrpaP59L6Gqhnn「订单操作」10204:23480（组件母版＝待支付）与订单详情帧里的实例 25708:176003（配送中）重做。
// 卡片：白底 r=12（radius.card）、pad 15、gap 15（10204:23480）；页面边距在外包 div 上（P3-R15），左右与上方 9＝两帧内容容器的 pad 9 / gap 9
// （25708:175996），卡片宽度随容器，不写死 372。
// 上半（Frame 42499 10204:23439，纵向 gap 6）：标题 16/18/500 #1A1A1A（10204:23440）→ 提示条（地址距离提示「无法送货上门」10204:23441，
// 组件 5702:192114：底 #F5F5F5 r=9 pad 9/0/9/6 gap 6，Notice 16 描边 #2FB157→order-action-bar.tip-icon（#2EB057，ΔE 0.32），文字 12/14/400 #1A1A1A）→
// 「超时补偿」14/16/400 + Question circle 16（10204:23442，gap 3）→ 说明 14/16/400 #808080（10204:23446）。
// 下半（Frame 375318 10218:113045，两端对齐）：左「更多」14/16/400（10204:23448），右按钮组 gap 6（10204:23449）。

/** 每个状态的按钮（从左到右）：待支付取组件母版（10204:23451/23453/23454），配送中取帧实例（I25708:176003;10204:23451/23453/23454） */
const BUTTONS = {
  pendingPayment: [
    { label: '分享', event: 'sharePress', filled: false },
    { label: '修改订单信息', event: 'modifyPress', filled: false },
    { label: '去支付', event: 'payPress', filled: true },
  ],
  delivering: [
    { label: '再来一单', event: 'reorderPress', filled: false },
    { label: '分享', event: 'sharePress', filled: false },
    { label: '催单', event: 'urgePress', filled: false },
  ],
} as const

export const orderActionBarBlock = defineBlock({
  ...orderActionBarDef,
  render: (props, ctx) => {
    const onMorePress = ctx.handler('morePress')
    const onCompensationPress = ctx.handler('compensationPress')
    const onAddItemsPress = ctx.handler('addItemsPress')

    return (
      <div style={{ margin: `${vars.space.page.gutter} ${vars.space.page.gutter} 0` }}>
        <div
          className="bg-card flex flex-col"
          style={{ borderRadius: vars.radius.card, padding: vars.space['15'], gap: vars.space['15'] }}
        >
          <div className="flex flex-col" style={{ gap: vars.space['6'] }}>
            <span className="type-header-16 text-primary">{props.statusTitle}</span>
            {props.tip && (
              <div
                className="flex items-center bg-page"
                style={{
                  borderRadius: vars.radius['9'],
                  paddingTop: vars.space['9'],
                  paddingBottom: vars.space['9'],
                  paddingLeft: vars.space['6'],
                  gap: vars.space['6'],
                }}
              >
                <span className="flex" style={{ color: vars.orderActionBar.tipIcon }}>
                  <Icon name="Notice" size={16} />
                </span>
                <span className="type-standard-12 text-primary">{props.tip}</span>
              </div>
            )}
            {props.compensationLabel && (
              <div className="flex">
                <OptionalPressable
                  onPress={onCompensationPress && (() => onCompensationPress())}
                  className="hit-area-min-y flex items-center cursor-pointer text-left type-standard-14 text-primary"
                  style={{ position: 'relative', gap: vars.space['3'] }}
                >
                  {props.compensationLabel}
                  <Icon name="Question circle" size={16} />
                </OptionalPressable>
              </div>
            )}
            {props.statusNote && <span className="type-standard-14 text-tertiary">{props.statusNote}</span>}
          </div>

          <div className="flex items-center justify-between">
            <OptionalPressable
              onPress={onMorePress && (() => onMorePress())}
              className="hit-area-min flex items-center cursor-pointer text-left type-standard-14 text-primary"
              style={{ position: 'relative' }}
            >
              更多
            </OptionalPressable>
            <div className="flex items-center" style={{ gap: vars.space['6'] }}>
              {BUTTONS[props.state].map((b) => {
                const handler = ctx.handler(b.event)
                return (
                  <OrderButton key={b.event} filled={b.filled} onPress={handler && (() => handler())}>
                    {b.event === 'payPress' ? `${b.label}${props.payCountdown ?? ''}` : b.label}
                  </OrderButton>
                )
              })}
              {props.showAddItems && (
                // 追单按钮 25929:24272：胶囊 99×30 原 r=20，统一为 radius.full，渐变 #24D74E→#2EBA5A 与 gradient.brand（#24D64E→#2DBA59）
                // 两个色标 ΔE2000 分别 0.25、0.15，按 G5 复用 gradient.brand；pad 左 3 右 9、gap 1；文字 14/16/400 白（25929:24294）
                <OptionalPressable
                  onPress={onAddItemsPress && (() => onAddItemsPress())}
                  className="hit-area-min-y flex shrink-0 items-center cursor-pointer text-center whitespace-nowrap type-standard-14 text-inverse"
                  style={{
                    position: 'relative',
                    height: vars.size['30'],
                    paddingLeft: vars.space['3'],
                    paddingRight: vars.space['9'],
                    gap: vars.space['1'],
                    borderRadius: vars.radius.full,
                    backgroundImage: vars.gradient.brand,
                  }}
                >
                  <span className="relative shrink-0" style={{ width: vars.size['30'], height: vars.size['30'] }}>
                    <LayerImg {...ADD_ITEMS_GOODS_LAYER} />
                  </span>
                  追加商品
                  <LayerImg {...FREE_DELIVERY_BADGE_LAYER} />
                </OptionalPressable>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  },
})

export default orderActionBarBlock
