import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { orderActionBarDef } from './order-action-bar.contract.js'

// 阶段 4–5 修复波 §4.4：Figma DDMC APP UI Kits「订单操作」（component 10204:23480）的视觉契约
// —— 状态摘要 + 按钮组。按钮按 state 分发：
//   pending-pay  → 「立即支付」(Primary绿色) + 「取消订单」(Secondary绿色)
//   pending-sort → 「再来一单」(Primary绿色) + 「分享」(Primary绿色) + 「追单」(Secondary绿色)
//   in-transit   → 「再来一单」(Primary绿色) + 「分享」(Primary绿色) + 「催单」(Secondary绿色)
// 「Show 去支付按钮按钮」是 Figma 原稿的属性名错位（实际绑在「催单」上），这里不复用，按状态直接列出。

/** state → 按钮列表（视觉上从左到右；更多按钮在最左侧 space-between） */
const BUTTONS_BY_STATE: Record<
  'pending-pay' | 'pending-sort' | 'in-transit',
  Array<{ label: string; action: 'pay' | 'cancel' | 'reorder' | 'share' | '追加商品' | '催单'; primary: boolean }>
> = {
  'pending-pay': [
    { label: '取消订单', action: 'cancel', primary: false },
    { label: '立即支付', action: 'pay', primary: true },
  ],
  'pending-sort': [
    { label: '再来一单', action: 'reorder', primary: true },
    { label: '分享', action: 'share', primary: true },
    { label: '追单', action: '追加商品', primary: false },
  ],
  'in-transit': [
    { label: '再来一单', action: 'reorder', primary: true },
    { label: '分享', action: 'share', primary: true },
    { label: '催单', action: '催单', primary: false },
  ],
}

export const orderActionBarBlock = defineBlock({
  ...orderActionBarDef,
  render: (props, ctx) => {
    const onMorePress = ctx.handler('morePress')
    const onButtonPress = ctx.handler('buttonPress')
    const buttons = BUTTONS_BY_STATE[props.state]
    const showMore = props.state !== 'pending-pay' // Figma: pending-pay 不显示「更多」
    const showAmount = props.state === 'pending-pay' && props.totalAmount

    return (
      <div
        className="bg-card rounded-card flex flex-col"
        style={{
          paddingLeft: vars.space['15'],
          paddingRight: vars.space['15'],
          paddingTop: vars.space['15'],
          paddingBottom: vars.space['15'],
          gap: vars.space['15'],
        }}
      >
        {/* 顶部状态摘要 + 超时补偿 question 图标（CONVENTIONS §7：状态文案 + Question circle 来自 Figma） */}
        <div className="flex flex-col" style={{ gap: vars.space['6'] }}>
          <div className="flex items-center">
            <span className="type-header-16 text-primary">{props.statusTitle}</span>
          </div>
          {props.statusNote && (
            <span className="type-standard-14 text-secondary">{props.statusNote}</span>
          )}
        </div>

        {/* 底部按钮区：space-between 左「更多」+ 右 2-3 个按钮 */}
        <div className="flex items-center justify-between">
          <div className="flex items-center" style={{ gap: vars.space['10'] }}>
            {showMore ? (
              <OptionalPressable
                onPress={onMorePress && (() => onMorePress({ state: props.state }))}
                className="hit-area-min flex items-center bg-transparent p-0 cursor-pointer text-left"
                style={{ position: 'relative' }}
              >
                <span className="type-standard-14 text-primary">更多</span>
              </OptionalPressable>
            ) : showAmount ? (
              <div className="flex items-baseline">
                <span className="type-standard-12 text-secondary">¥</span>
                <span className="type-header-20 text-primary">{props.totalAmount}</span>
              </div>
            ) : null}
          </div>

          <div className="flex items-center" style={{ gap: vars.space['6'] }}>
            {buttons.map((b) => (
              <OptionalPressable
                key={b.action}
                onPress={onButtonPress && (() => onButtonPress({ state: props.state, action: b.action }))}
                className="hit-area-min-y flex items-center justify-center cursor-pointer text-center"
                style={{
                  position: 'relative',
                  height: vars.size['30'],
                  paddingLeft: vars.space['12'],
                  paddingRight: vars.space['12'],
                  backgroundColor: b.primary ? vars.color.bg.brand : vars.color.bg.card,
                  border: b.primary ? 'none' : `${vars.size['0-5']} solid ${vars.orderActionBar.secondaryBorder}`,
                  borderRadius: vars.orderActionBar.secondaryRadius,
                }}
              >
                <span
                  className={b.primary ? 'type-standard-14 text-inverse' : 'type-standard-14 text-brand'}
                  style={{ lineHeight: vars.orderActionBar.buttonTextLineHeight }}
                >
                  {b.label}
                </span>
              </OptionalPressable>
            ))}
          </div>
        </div>

        {/* 装饰：原 Figma 在状态摘要旁有一个 Question circle 图标表示「超时补偿」；本路由当前文案已经
            在 statusNote 里写完，不重复渲染图标——保留这块是为了将来如果需要把「超时补偿」做成可点链接
            时只需在 Function 内部加一个 <Icon name="QuestionCircle" size={16} /> 即可。 */}
        {false && <Icon name="Question circle" size={16} />}
      </div>
    )
  },
})

export default orderActionBarBlock