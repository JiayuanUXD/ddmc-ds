import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Button, SelectButtonOption } from '@ddmc-ds/ui'
import { Price } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import type { z } from 'zod'
import { cartSettleBarDef, cartSettleBarProps } from './cart-settle-bar.contract.js'

type SettleBarProps = z.infer<typeof cartSettleBarProps>

/** 一元等于多少分：金额一律换成整数分再加减乘，避免浮点误差（如 8.9 × 3 = 26.700000000000003） */
const CENTS_PER_YUAN = 100
const CENT_DIGITS = 2

/** "8.9" / "8.90" / "12" → 整数分；写法不合法时按 0 分算（不让一个坏数据把整个合计变成 NaN） */
export function toCents(price: string): number {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(price.trim())
  if (!match) return 0
  return Number(match[1]) * CENTS_PER_YUAN + Number((match[2] ?? '').padEnd(CENT_DIGITS, '0'))
}

/** 整数分 → 两位小数的字符串（1770 → "17.70"） */
export function formatCents(cents: number): string {
  return `${Math.floor(cents / CENTS_PER_YUAN)}.${String(cents % CENTS_PER_YUAN).padStart(CENT_DIGITS, '0')}`
}

interface SettleSummary {
  totalPrice: string
  discountDesc: string | undefined
  selectedCount: number
  allChecked: boolean
  disabled: boolean
  allIds: string[]
}

/**
 * 接手 T7（评审 C4）：传了 items 时按 quantities/checkedIds 实时计算——合计 = Σ 已选售价 × 数量；已减 = Σ 已选且有划线价的
 * (划线价 − 售价) × 数量（为 0 时不显示）；件数 = Σ 已选数量；全选 = 至少一件且全部已选；没有已选件数时禁用。
 * 没传 items 时原样用 totalPrice/discountDesc/selectedCount/allChecked/disabled（旧示例不变）。
 */
function summarize(props: SettleBarProps): SettleSummary {
  const items = props.items
  if (!items) {
    return {
      totalPrice: props.totalPrice,
      discountDesc: props.discountDesc,
      selectedCount: props.selectedCount,
      allChecked: props.allChecked,
      disabled: props.disabled || props.selectedCount === 0,
      allIds: [],
    }
  }
  const checked = new Set(props.checkedIds ?? [])
  let total = 0
  let discount = 0
  let count = 0
  for (const item of items) {
    if (!checked.has(item.id)) continue
    const quantity = props.quantities?.[item.id] ?? 1
    const price = toCents(item.price)
    total += price * quantity
    if (item.originPrice !== undefined) discount += Math.max(toCents(item.originPrice) - price, 0) * quantity
    count += quantity
  }
  return {
    totalPrice: formatCents(total),
    discountDesc: discount > 0 ? `已减¥${formatCents(discount)}` : undefined,
    selectedCount: count,
    allChecked: items.length > 0 && items.every((item) => checked.has(item.id)),
    disabled: count === 0,
    allIds: items.map((item) => item.id),
  }
}

export const cartSettleBarBlock = defineBlock({
  ...cartSettleBarDef,
  render: (props, ctx) => {
    const onCheckAll = ctx.handler('checkAll')
    const onSettle = ctx.handler('settle')
    const summary = summarize(props)
    const isSettleDisabled = summary.disabled

    return (
      <div
        className="w-full bg-card border-t border-subtle flex items-center justify-between"
        style={{
          // 阶段 4–5 修复波 Track 5.3（评审 I4）：固定 44px 高度装不下"合计+已减"两行文字，
          // 小屏上「已减¥18.10」会被截断。改成最小高度 + 纵向内边距，内容多时自然撑高。
          minHeight: vars.size['44'],
          paddingTop: vars.space['6'],
          paddingBottom: vars.space['6'],
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
        }}
      >
        {/* 全选 */}
        <div className="flex items-center" style={{ gap: vars.space['6'] }}>
          <SelectButtonOption
            selectionMode="multiple"
            state={summary.allChecked ? 'selected' : 'unselected'}
            onPress={onCheckAll && (() => onCheckAll({ checked: !summary.allChecked, checkedIds: summary.allChecked ? [] : summary.allIds }))}
            aria-label="全选购物车所有商品"
          />
          <span className="type-standard-14 text-secondary">全选</span>
        </div>

        {/* 合计与结算按钮 */}
        <div className="flex items-center" style={{ gap: vars.space['12'] }}>
          <div className="flex flex-col items-end">
            <div className="flex items-baseline" style={{ gap: vars.space['3'] }}>
              <span className="type-standard-12 text-primary">合计:</span>
              <Price value={summary.totalPrice} />
            </div>
            {summary.discountDesc && (
              <span className="type-standard-11 text-price">{summary.discountDesc}</span>
            )}
          </div>

          <Button
            variant="primary"
            size="large"
            disabled={isSettleDisabled}
            onPress={onSettle && (() => onSettle({ count: summary.selectedCount, total: summary.totalPrice }))}
          >
            {summary.selectedCount > 0 ? `去结算(${summary.selectedCount})` : '去结算'}
          </Button>
        </div>
      </div>
    )
  },
})

export default cartSettleBarBlock
