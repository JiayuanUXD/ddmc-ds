import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, Switch, Tag, TintedImg, OptionalPressable } from '@ddmc-ds/ui'
import arrowRight from '../checkout-address-delivery/assets/arrow-right.png'
import { defineBlock } from '../define.js'
import { checkoutPriceDetailDef } from './checkout-price-detail.contract.js'

// 接手 T12：Figma AJikPirZmrpaP59L6Gqhnn 提单页帧 25720:188895 的「价格明细模块」25720:188948（372×325）。外包 div 负责页面边距（P3-R15）。
// 卡片白底 r=12（radius.card）、上内边距 9（pad 9/0/0/0）。
// 金额行（「列表」10139:55798 与「价格通用模版」类各行）：左右 pad 9；上下 pad 9（配送费 25720:188951 是 12，loose）；
//   左 gap 3：标题 14/16/400 #1A1A1A｜副标题 12/14/400 #999999（subtitle-text，I25720:188950;3981:60331）｜描边标签 10/12/400 #808080、
//   描边 #CCCCCC 0.5（tag-border，25720:188956，ui Tag 14）｜问号 16 描边 #B3B3B3（25720:188958 → text-disabled）。
//   右 gap 6：灰色小字 11/14/400 #808080（25720:189008）｜划线原价 14/16/400 #808080 删除线（25720:188971 的 14/16.71 SF UI Text
//   按 G5 归并到 text.standard.14，行高差 0.71，所以配送费行是 40 不是 41）｜金额 14/16/500（default #1A1A1A、discount #FF3133、dark #333333
//   value-dark）｜「Right-居右」箭头 7×16（arrow-width，切图 25720:188928，与 CheckoutAddressDelivery 共用同一张切图）。
//   第二行说明 11/14/400 #808080（25720:188985，gap 3）——帧里这一行是占位文字「请改为线上真实文案」，示例与 mock 都不传。
// 余额 25720:189012（组件 19516:58283「开」）：pad 9，行高 44（帧里开关 43×26 撑出 9+26+9）；「用通用余额抵扣¥20」14/16/400 #1A1A1A，
//   「¥20」14/16/500 #FF3133；开关用 ui Switch medium（48×24，帧里 43×26，ui 没有这一档；行高用 size.44 保持 44）。
//   没有绑定 balanceChange 时开关渲染成原生 disabled（P1-R11：不渲染点了没反应的控件；ui Switch 没有「视觉不变但不可交互」的形态）。
// 小计 25720:189013：pad 12/9、下两角 r=12；上分隔线是内阴影 INNER_SHADOW(0,0.5,#EBEBEB)，两条白色内阴影把左右两端各遮掉 9——
//   实现为左右缩进 space.9 的 0.5 inset box-shadow（subtotal-border）；右对齐 gap 6：「已优惠 ¥4」14/16/500 #FF3133｜「小计：」14/16/500｜
//   「¥」14/16/700 DdmcSans（type-price-14）+「17」22/20/700 DdmcSans（subtotal-amount）；帧里各段靠各自的上内边距（4/3/6/0）
//   把底边对齐到 20 高的行底，这里用底对齐（items-end），行高 20、整行 44。左侧「包装费」op=0 的占位层不还原。

// 右箭头切图 #808080：夜间换成辅助图标色的单色图层（TintedImg，对照表 #808080 → #999999，组件暗黑模式 D4）
const arrowStyle = { width: vars.checkoutPriceDetail.arrowWidth, height: vars.size['16'] }

const VALUE_TONE = {
  default: 'text-primary',
  discount: 'text-status-error',
  dark: '',
} as const

function highlightText(text: string, highlight: string | undefined) {
  if (!highlight) return text
  const at = text.indexOf(highlight)
  if (at < 0) return text
  return (
    <>
      {text.slice(0, at)}
      <span className="type-header-14 text-status-error">{highlight}</span>
      {text.slice(at + highlight.length)}
    </>
  )
}

export const checkoutPriceDetailBlock = defineBlock({
  ...checkoutPriceDetailDef,
  render: (props, ctx) => {
    const onBalanceChange = ctx.handler('balanceChange')
    const onCouponPress = ctx.handler('couponPress')

    return (
      <div style={{ margin: `${vars.space['9']} ${vars.space['9']} 0` }}>
        <div className="bg-card flex flex-col" style={{ borderRadius: vars.radius.card, paddingTop: vars.space['9'] }}>
          {props.rows.map((row, index) => (
            <OptionalPressable onPress={row.label === '优惠券' ? onCouponPress && (() => onCouponPress()) : undefined}
              // 行标题可能重复（例如两行「优惠券」），key 用下标 + 标题
              key={`${index}-${row.label}`}
              data-part="row"
              className={row.label === '优惠券' && onCouponPress ? 'relative hit-area-min-y flex flex-col text-left' : 'flex flex-col'}
              style={{
                paddingTop: row.loose ? vars.space['12'] : vars.space['9'],
                paddingBottom: row.loose ? vars.space['12'] : vars.space['9'],
                paddingLeft: vars.space['9'],
                paddingRight: vars.space['9'],
                gap: vars.space['3'],
              }}
            >
              <div className="flex items-center justify-between" style={{ gap: vars.space['6'] }}>
                <span className="flex min-w-0 items-center" style={{ gap: vars.space['3'] }}>
                  <span className="type-standard-14 text-primary whitespace-nowrap">{row.label}</span>
                  {row.subtitle && (
                    <span className="type-standard-12 whitespace-nowrap" style={{ color: vars.checkoutPriceDetail.subtitleText }}>
                      {row.subtitle}
                    </span>
                  )}
                  {row.tag && (
                    <Tag size="14" tone={{ border: 'checkout-price-detail.tag-border', text: 'color.text.tertiary' }}>
                      {row.tag}
                    </Tag>
                  )}
                  {row.help && <Icon name="Question circle" size={16} className="text-disabled" />}
                </span>
                <span className="flex shrink-0 items-center" style={{ gap: vars.space['6'] }}>
                  {row.hint && <span className="type-standard-11 text-tertiary whitespace-nowrap">{row.hint}</span>}
                  {row.originalValue && <span className="type-standard-14 text-tertiary line-through whitespace-nowrap">{row.originalValue}</span>}
                  <span
                    className={`type-header-14 whitespace-nowrap ${VALUE_TONE[row.tone]}`}
                    style={row.tone === 'dark' ? { color: vars.checkoutPriceDetail.valueDark } : undefined}
                  >
                    {row.value}
                  </span>
                  {row.arrow && <TintedImg src={arrowRight} tint={vars.color.icon.tertiary} alt="" aria-hidden="true" className="block shrink-0" style={arrowStyle} />}
                </span>
              </div>
              {row.note && <span className="type-standard-11 text-tertiary">{row.note}</span>}
              {row.label === '优惠券' && props.couponSummary && <span className="type-standard-11 text-secondary">{props.couponSummary}</span>}
            </OptionalPressable>
          ))}

          {props.balance && (
            <div
              data-part="row"
              className="flex items-center justify-between"
              style={{ minHeight: vars.size['44'], paddingLeft: vars.space['9'], paddingRight: vars.space['9'], gap: vars.space['6'] }}
            >
              <span className="type-standard-14 text-primary whitespace-nowrap">{props.balance.label}</span>
              <span className="flex min-w-0 items-center" style={{ gap: vars.space['3'] }}>
                <span className="type-standard-14 text-primary whitespace-nowrap">{highlightText(props.balance.text, props.balance.highlight)}</span>
                <Switch
                  size="medium"
                  checked={props.balanceChecked}
                  disabled={!onBalanceChange}
                  aria-label={props.balanceAriaLabel}
                  onChange={onBalanceChange && ((payload) => onBalanceChange({ checked: payload.checked }))}
                />
              </span>
            </div>
          )}

          <div style={{ paddingLeft: vars.space['9'], paddingRight: vars.space['9'] }}>
            <div
              data-part="subtotal"
              className="flex items-end justify-end"
              style={{
                paddingTop: vars.space['12'],
                paddingBottom: vars.space['12'],
                gap: vars.space['6'],
                boxShadow: `inset 0 ${vars.size['0-5']} 0 0 ${vars.checkoutPriceDetail.subtotalBorder}`,
              }}
            >
              {props.subtotal.discount && <span className="type-header-14 text-status-error whitespace-nowrap">{props.subtotal.discount}</span>}
              <span className="flex items-end whitespace-nowrap">
                <span className="type-header-14 text-primary">{props.subtotal.label}</span>
                <span className="type-price-14 text-primary">{props.subtotal.currency}</span>
                <span className="text-primary" style={{ font: vars.checkoutPriceDetail.subtotalAmount }}>
                  {props.subtotal.amount}
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>
    )
  },
})

export default checkoutPriceDetailBlock
