import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable, Tag } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { OrderButton } from '../order-action-bar/order-button.js'
import tipLabel from './assets/tip-label.png'
import { orderItemDef } from './order-item.contract.js'

// 接手 T11：按 Figma AJikPirZmrpaP59L6Gqhnn「商品信息」25708:176021 与「商品卡片」10204:25180（帧实例 25708:176022…176027）重做。
// 外框：白底 r=12（radius.card）裁切，下内边距 7.5（order-item.fee-row-padding-y）；页面边距在外包 div 上（P3-R15，两帧内容容器 pad 9 / gap 9），
// 宽度随容器，不写死 372。
// 商品卡片（10204:25180）：pad 12/15、gap 9、子项右对齐；下边线 0.5 #E6E6E6（color.border.divider，分割线；浅色与描边·默认同值）。
//   主行 10204:24215 gap 9：商品图 75×75 r=9（25929:18724 框 + 叠加 #000000@0.03 25929:18726）｜信息 gap 12：
//   左列 gap 6——标题 14/16/400 #1A1A1A 最多 2 行（10204:24219）、规格与单价 11/14/400 #808080（10204:24221、10204:25983）、标签行 gap 3（10204:24249）；
//   右列右对齐 gap 6——实付 14/16/400 #1A1A1A（10204:24259）、数量 11/14/400 #808080（10204:24260）。帧里没有划线价。
//   按钮行 gap 6（10204:24261）：「申请退款」「加购物车」都是描边 Large 按钮（见 ../order-action-bar/order-button.tsx）。
//   附加区（「提示」10204:24266，纵向 gap 6、右对齐）：按母版顺序先提示条（10204:24267 y=0、10204:24274 y=38），后小贴士（10204:24280 y=76）。

const TAG_TONES = {
  // 折扣标签 1:422「空心红字」帧实例（I25708:176027;10204:24250）：无填充、描边 #F9C4C5→color.status.error-border（ΔE 1.98）、文字 #FF3133
  discount: { border: 'color.status.error-border', text: 'color.status.error' },
  // 营销标签 10204:24251：底 #F2FBF5（color.bg.brand-subtle）、描边 #B3E9C6（color.status.success-border）、文字 #00B740（color.brand.default）
  marketing: { bg: 'color.bg.brand-subtle', border: 'color.status.success-border', text: 'color.brand.default' },
  // 营销标签 10204:24256：底 #F5F5F5、描边 #E1E1E1→color.border.default（ΔE 1.10）、文字 #808080（color.text.tertiary）。
  // 底取灰色标签浅底 tag.bg-neutral-subtle（浅色与原来的 color.bg.page 同值）：夜间按「标签-填充色替换为6号色」是 #2D2D2D，与 Tag 灰色标签一致（组件暗黑模式 D4 评审 Minor 3）
  neutral: { bg: 'tag.bg-neutral-subtle', border: 'color.border.default', text: 'color.text.tertiary' },
} as const

const hairlineBottom = `${vars.size['0-5']} solid ${vars.color.border.divider}`

export const orderItemBlock = defineBlock({
  ...orderItemDef,
  render: (props, ctx) => {
    const onItemPress = ctx.handler('itemPress')
    const onRefundPress = ctx.handler('refundPress')
    const onAddToCartPress = ctx.handler('addToCartPress')
    const onMorePress = ctx.handler('morePress')

    return (
      <div style={{ margin: `${vars.space.page.gutter} ${vars.space.page.gutter} 0` }}>
        <div
          className="bg-card flex flex-col overflow-hidden"
          style={{ borderRadius: vars.radius.card, paddingBottom: vars.orderItem.feeRowPaddingY }}
        >
          {props.items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col items-end"
              style={{
                paddingTop: vars.space['12'],
                paddingBottom: vars.space['12'],
                paddingLeft: vars.space['15'],
                paddingRight: vars.space['15'],
                gap: vars.space['9'],
                borderBottom: hairlineBottom,
              }}
            >
              <div className="flex self-stretch" style={{ gap: vars.space['9'] }}>
                <OptionalPressable
                  aria-label={`查看${item.title}`}
                  onPress={onItemPress && (() => onItemPress({ id: item.id }))}
                  className="relative block shrink-0 overflow-hidden cursor-pointer text-center"
                  style={{ width: vars.orderItem.imageSize, height: vars.orderItem.imageSize, borderRadius: vars.radius['9'] }}
                >
                  <img src={item.image} alt={item.title} className="block w-full h-full object-cover" />
                  <span aria-hidden="true" className="absolute inset-0" style={{ backgroundColor: vars.orderItem.imageOverlay }} />
                </OptionalPressable>

                <div className="flex flex-1 min-w-0" style={{ gap: vars.space['12'] }}>
                  <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['6'] }}>
                    <span className="type-standard-14 text-primary line-clamp-2">{item.title}</span>
                    {item.options?.map((option) => (
                      <span key={option} className="type-standard-11 text-tertiary">
                        {option}
                      </span>
                    ))}
                    {item.unitPrice && <span className="type-standard-11 text-tertiary">{item.unitPrice}</span>}
                    {item.tags && item.tags.length > 0 && (
                      // 标签行 10204:24249 宽 253，比左列（149）宽，在帧里不换行、伸到右列下方（右列只有 36 高，不重叠）——照做：不换行、不裁切
                      <div className="flex whitespace-nowrap" style={{ gap: vars.space['3'] }}>
                        {item.tags.map((tag) => (
                          <Tag key={tag.text} size="14" tone={TAG_TONES[tag.tone]}>
                            {tag.text}
                            {tag.tone === 'marketing' && <Icon name="Right 2" size={12} />}
                          </Tag>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end" style={{ gap: vars.space['6'] }}>
                    <span className="type-standard-14 text-primary text-right whitespace-nowrap">{item.paidPrice}</span>
                    <span className="type-standard-11 text-tertiary text-right whitespace-nowrap">{item.quantityText}</span>
                  </div>
                </div>
              </div>

              {(item.showRefund || item.showAddToCart) && (
                <div className="flex" style={{ gap: vars.space['6'] }}>
                  {item.showRefund && <OrderButton onPress={onRefundPress && (() => onRefundPress({ id: item.id }))}>申请退款</OrderButton>}
                  {item.showAddToCart && (
                    <OrderButton onPress={onAddToCartPress && (() => onAddToCartPress({ id: item.id }))}>加购物车</OrderButton>
                  )}
                </div>
              )}

              {(item.tip || (item.hints && item.hints.length > 0)) && (
                <div className="flex flex-col items-end self-stretch" style={{ gap: vars.space['6'] }}>
                  {item.hints?.map((hint) => (
                    // 提示条 10204:24274：底 #F5F5F5 r=9 pad 9/6 gap 6；标签描边 #FFC1C2（color.status.error-border）文字 #FF3133；文案 12/14/400 #4D4D4D
                    <div
                      key={hint.tag}
                      className="flex items-center self-stretch bg-page"
                      style={{ borderRadius: vars.radius['9'], padding: `${vars.space['9']} ${vars.space['6']}`, gap: vars.space['6'] }}
                    >
                      <Tag size="14" tone={{ border: 'color.status.error-border', text: 'color.status.error' }}>
                        {hint.tag}
                      </Tag>
                      <span className="flex-1 min-w-0 type-standard-12 text-secondary">{hint.text}</span>
                    </div>
                  ))}
                  {item.tip && (
                    // 小贴士 10204:24280：左块 60.37×28 渐变底（order-item.tip-label-bg）+ 字图（切图 Group 404 10204:24285，40.25×12，左右各 10.06）；
                    // 右块底 #F5F5F5（color.bg.page），文案 12/14/400 #1A1A1A 距左 6，Right 4 12 描边 #4D4D4D 距右 6（图标库没有 Right 4，用同形的 Right 2）
                    <div className="flex self-stretch" style={{ marginLeft: vars.space['15'], height: vars.size['28'] }}>
                      <span
                        className="flex shrink-0 items-center"
                        style={{ paddingLeft: vars.space['10'], paddingRight: vars.space['10'], backgroundImage: vars.orderItem.tipLabelBg }}
                      >
                        <img src={tipLabel} alt="小贴士" className="block" style={{ height: vars.size['12'] }} />
                      </span>
                      <span
                        className="flex flex-1 min-w-0 items-center bg-page"
                        style={{ paddingLeft: vars.space['6'], paddingRight: vars.space['6'] }}
                      >
                        <span className="flex-1 min-w-0 truncate type-standard-12 text-primary">{item.tip}</span>
                        <span className="flex icon-secondary">
                          <Icon name="Right 2" size={12} />
                        </span>
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}

          {props.moreText && (
            // 「还有N种商品」25708:176028：pad 12/15 gap 3 居中，文字 14/16/400 #4D4D4D（text-secondary），Right 4 16（向下的 V，图标库里同形的是 Down 2），下边线 0.5 #E6E6E6
            <OptionalPressable
              onPress={onMorePress && (() => onMorePress())}
              className="hit-area-min-y flex w-full items-center justify-center cursor-pointer text-center type-standard-14 text-secondary"
              style={{
                position: 'relative',
                padding: `${vars.space['12']} ${vars.space['15']}`,
                gap: vars.space['3'],
                borderBottom: hairlineBottom,
              }}
            >
              {props.moreText}
              <Icon name="Down 2" size={16} />
            </OptionalPressable>
          )}

          {props.feeRows?.map((row) => (
            // 费用行（「列表」10137:19073，帧实例 25708:176031…176035）：pad 7.5/15，标题 14/16/400 #808080，金额 14/16/400 #1A1A1A 右对齐；
            // 「实付金额」的金额 14/16/500 #FF3133（type-header-14、text-price）
            <div
              key={row.label}
              className="flex items-center justify-between"
              style={{
                paddingTop: vars.orderItem.feeRowPaddingY,
                paddingBottom: vars.orderItem.feeRowPaddingY,
                paddingLeft: vars.space['15'],
                paddingRight: vars.space['15'],
              }}
            >
              <span className="type-standard-14 text-tertiary">{row.label}</span>
              <span className={`text-right ${row.highlight ? 'type-header-14 text-price' : 'type-standard-14 text-primary'}`}>{row.value}</span>
            </div>
          ))}
        </div>
      </div>
    )
  },
})

export default orderItemBlock
