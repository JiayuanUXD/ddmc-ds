import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import type { z } from 'zod'
import { formatCents, toCents } from '../cart-settle-bar/index.js'
import { cartHeaderDef, cartHeaderProps } from './cart-header.contract.js'

type CartHeaderProps = z.infer<typeof cartHeaderProps>

/** 一元等于多少分（与 CartSettleBar 相同：金额一律换成整数分再加减） */
const CENTS_PER_YUAN = 100

/** 门槛的整数分：门槛是数字（元），先按两位小数取整再换成分，避免 39 × 100 之类的浮点误差 */
function yuanToCents(yuan: number): number {
  return Math.round(yuan * CENTS_PER_YUAN)
}

/**
 * 接手 T8（T7 评审 Minor 1：头部「还差 10.5 元」写死，与实时合计矛盾）：当前金额与差额都按整数分算。
 * 传了 items：当前金额 = Σ 已选售价 × 数量（与 CartSettleBar 的合计同一算式，数量缺省按 1 件）；没传：用 currentAmount（缺省 0）。
 * 文案：传了 notice 且没传 items 时原样显示（旧示例不变）；否则差额 > 0 显示「还差 X 元免配送费」，否则「已免配送费」。
 */
function freeShipping(props: CartHeaderProps): { neededCents: number; notice: string } {
  let currentCents: number
  if (props.items) {
    const checked = new Set(props.checkedIds ?? [])
    currentCents = 0
    for (const item of props.items) {
      if (checked.has(item.id)) currentCents += toCents(item.price) * (props.quantities?.[item.id] ?? 1)
    }
  } else {
    currentCents = yuanToCents(props.currentAmount ?? 0)
  }
  const neededCents = Math.max(0, yuanToCents(props.freeShippingThreshold) - currentCents)
  const computed = neededCents > 0 ? `还差 ${formatCents(neededCents)} 元免配送费` : '已免配送费'
  return { neededCents, notice: props.items || props.notice === undefined ? computed : props.notice }
}

export const cartHeaderBlock = defineBlock({
  ...cartHeaderDef,
  render: (props, ctx) => {
    const onSitePress = ctx.handler('sitePress')
    const onAddMorePress = ctx.handler('addMorePress')
    const { neededCents, notice } = freeShipping(props)
    const needed = neededCents / CENTS_PER_YUAN
    const isFree = neededCents === 0

    return (
      <div
        className="flex flex-col bg-card"
        style={{
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
          paddingTop: vars.space['8'],
          paddingBottom: vars.space['8'],
          gap: vars.space['8'],
        }}
      >
        {/* 站点与时效信息 */}
        <div className="flex items-center justify-between">
          <OptionalPressable
            onPress={onSitePress && (() => onSitePress({ siteName: props.siteName }))}
            className="hit-area-min-y flex items-center text-left"
            style={{ position: 'relative', gap: vars.space['4'] }}
          >
            <Icon name="Location" size={16} />
            {/* 站点名与「配送至：…」同样式：12/14 DARK2 #4D4D4D */}
            <span className="type-standard-12 text-secondary">{props.siteName}</span>
            <Icon name="Right" size={12} />
          </OptionalPressable>
          <div className="flex items-center" style={{ gap: vars.space['3'] }}>
            <span className="type-standard-12 text-brand">{props.deliveryNotice}</span>
          </div>
        </div>

        {/* 满减/免运费提示横条 */}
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
            {/* 满减文案 12/14 DARK #1A1A1A（Figma AJikPirZmrpaP59L6Gqhnn 21895:86322） */}
            <span className="type-standard-12 text-primary">{notice}</span>
            {props.extraTip && (
              <span className="type-standard-11 text-secondary">{props.extraTip}</span>
            )}
          </div>
          {!isFree && (
            <OptionalPressable
              onPress={onAddMorePress && (() => onAddMorePress({ neededAmount: needed }))}
              className="hit-area-min-y flex items-center cursor-pointer bg-transparent p-0 text-center"
              style={{ position: 'relative', gap: vars.space['2'] }}
            >
              {/* 「去凑单」12/14 GREEN #00B740（Figma AJikPirZmrpaP59L6Gqhnn 21895:86322） */}
              <span className="type-standard-12 text-brand">去凑单</span>
              <Icon name="Right" size={12} />
            </OptionalPressable>
          )}
        </div>
      </div>
    )
  },
})

export default cartHeaderBlock
