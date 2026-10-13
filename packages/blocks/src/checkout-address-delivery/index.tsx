import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable, TintedImg } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import arrowRight from './assets/arrow-right.png'
import tabConnector from './assets/tab-connector.png'
import { checkoutAddressDeliveryDef } from './checkout-address-delivery.contract.js'

// 接手 T12：按 Figma AJikPirZmrpaP59L6Gqhnn 提单页帧 25720:188895 的「收货地址模块」25720:188907（372×182）重做。
// 外包 div 负责页面边距（P3-R15，内容列 Frame 59 25720:188897 pad 0/9/0/9、gap 9）；卡片白底 r=12（radius.card）、纵向 gap 12。
// 页签 25720:188908：高 36（size.36）、底 #F5F5F5（bg-page）、上两角 r=12、裁切；左「送货上门」161×36 白底 + 阴影 0 0 28 #000@0.06
// （checkout-address-delivery.tab-shadow，25720:188909），文字 16/18/500 #1A1A1A；中间异形连接切图 50×36（25720:188911，tab-connector-width）；
// 右「站点自提」161×36 无底色，文字 14/16/400 #808080。两侧等宽（flex-1）。
//   「站点自提」是控件时要挂 hit-area-min-y（36 高），而页签条按帧裁切（clip）会把向上下伸出的热区裁掉——所以页签分两层：
//   底层是裁切的视觉层（选中块、阴影、连接切图），上层是同样三栏的不裁切的控件层（「站点自提」按钮），热区伸到页签条外也不被裁。
// 下半 25720:188917：左右 pad 9、gap 12。
//   地址 25720:188922（组件 21814:31524）gap 6：地址 16/18/500 #1A1A1A（两端对齐，单行）+ 右箭头「Right-居右」7×16（组件 19516:58222，
//   图标库没有这个窄箭头，用 T10 切图 25720:188928），联系人 14/16/400 #808080。整块 40 高，挂 hit-area-min-y。
//   地址距离提示 25720:188923（组件 5702:192106）：底 #FFF7F9 → color.status.error-subtle（ΔE2000 1.22）、r=9、pad 9/0/9/6、gap 6；
//   「温馨提示」11/14/400 #FF3133 底 #FFE9EA（tip-tag-bg）r=3 pad 2/3；文案 12/14/400 #333333（tip-text），「300m」#FF3133。
//   收货备注 25720:188924：上边线 0.5 #EBEBEB 内侧（remark-border，inset box-shadow）、pad 12/0、gap 6；「收货备注」14/16/500 #1A1A1A；
//   内容 14/16/400 #1A1A1A 右对齐 + 右箭头。帧里备注行的箭头没有去向设计，不做成控件（同 OrderItem 小贴士的处理）。

// 右箭头切图 #808080：夜间换成辅助图标色的单色图层（TintedImg，对照表 #808080 → #999999，组件暗黑模式 D4）
const arrowStyle = { width: vars.checkoutAddressDelivery.arrowWidth, height: vars.size['16'] }

function highlightText(text: string, highlight: string | undefined) {
  if (!highlight) return text
  const at = text.indexOf(highlight)
  if (at < 0) return text
  return (
    <>
      {text.slice(0, at)}
      <span className="text-status-error">{highlight}</span>
      {text.slice(at + highlight.length)}
    </>
  )
}

export const checkoutAddressDeliveryBlock = defineBlock({
  ...checkoutAddressDeliveryDef,
  render: (props, ctx) => {
    const onAddressPress = ctx.handler('addressPress')
    const onPickupTabPress = ctx.handler('pickupTabPress')

    return (
      <div style={{ margin: `${vars.space.page.gutter} ${vars.space.page.gutter} 0` }}>
        <div className="bg-card flex flex-col" style={{ borderRadius: vars.radius.card, gap: vars.space['12'] }}>
          <div data-part="tabs" className="relative bg-page" style={{ height: vars.size['36'], borderTopLeftRadius: vars.radius.card, borderTopRightRadius: vars.radius.card }}>
            <div className="absolute inset-0 flex overflow-hidden" style={{ borderTopLeftRadius: vars.radius.card, borderTopRightRadius: vars.radius.card }}>
              <span className="flex flex-1 items-center justify-center bg-card" style={{ boxShadow: vars.checkoutAddressDelivery.tabShadow }}>
                <span className="type-header-16 text-primary">{props.deliveryTabText}</span>
              </span>
              {/* 异形连接块切图是白色（选中页签的延伸）：夜间换成卡片底的单色图层（Figma J8ggVhfJYKHceGctw21hOo 6105:5797 提单页夜间帧里是 #1F1F1F，组件暗黑模式 D4） */}
              <TintedImg
                src={tabConnector}
                tint={vars.color.bg.card}
                alt=""
                aria-hidden="true"
                className="block shrink-0"
                style={{ width: vars.checkoutAddressDelivery.tabConnectorWidth, height: vars.size['36'] }}
              />
              <span className="flex-1" />
            </div>
            <div className="relative flex h-full">
              <span className="flex-1" />
              <span className="shrink-0" style={{ width: vars.checkoutAddressDelivery.tabConnectorWidth }} />
              <OptionalPressable
                onPress={onPickupTabPress && (() => onPickupTabPress())}
                className="hit-area-min-y relative flex flex-1 items-center justify-center cursor-pointer text-center"
              >
                <span className="type-standard-14 text-tertiary">{props.pickupTabText}</span>
              </OptionalPressable>
            </div>
          </div>

          <div className="flex flex-col" style={{ paddingLeft: vars.space['9'], paddingRight: vars.space['9'], gap: vars.space['12'] }}>
            <div className="flex flex-col" style={{ gap: vars.space['6'] }}>
              <OptionalPressable
                aria-label="选择收货地址"
                onPress={onAddressPress && (() => onAddressPress())}
                className="hit-area-min-y relative flex w-full flex-col cursor-pointer text-left"
                style={{ gap: vars.space['6'] }}
              >
                <span className="flex w-full items-center justify-between" style={{ gap: vars.space['6'] }}>
                  <span className="type-header-16 text-primary min-w-0 flex-1 truncate">{props.address}</span>
                  <TintedImg src={arrowRight} tint={vars.color.icon.tertiary} alt="" aria-hidden="true" className="block shrink-0" style={arrowStyle} />
                </span>
                <span className="type-standard-14 text-tertiary">{props.contact}</span>
              </OptionalPressable>

              {props.distanceTip && (
                <div
                  data-part="distance-tip"
                  className="flex items-center bg-status-error-subtle"
                  style={{
                    borderRadius: vars.radius['9'],
                    paddingTop: vars.space['9'],
                    paddingBottom: vars.space['9'],
                    paddingLeft: vars.space['6'],
                    gap: vars.space['6'],
                  }}
                >
                  <span
                    className="type-standard-11 text-status-error shrink-0"
                    style={{
                      backgroundColor: vars.checkoutAddressDelivery.tipTagBg,
                      borderRadius: vars.radius['3'],
                      padding: `${vars.space['2']} ${vars.space['3']}`,
                    }}
                  >
                    {props.distanceTip.tag}
                  </span>
                  <span className="type-standard-12 min-w-0 flex-1" style={{ color: vars.checkoutAddressDelivery.tipText }}>
                    {highlightText(props.distanceTip.text, props.distanceTip.highlight)}
                  </span>
                </div>
              )}
            </div>

            <div
              className="flex items-center"
              style={{
                paddingTop: vars.space['12'],
                paddingBottom: vars.space['12'],
                gap: vars.space['6'],
                boxShadow: `inset 0 ${vars.size['0-5']} 0 0 ${vars.checkoutAddressDelivery.remarkBorder}`,
              }}
            >
              <span className="type-header-14 text-primary shrink-0">{props.remarkLabel}</span>
              <span className="flex min-w-0 flex-1 items-center justify-end" style={{ gap: vars.space['6'] }}>
                {props.remark && <span className="type-standard-14 text-primary min-w-0 truncate text-right">{props.remark}</span>}
                <TintedImg src={arrowRight} tint={vars.color.icon.tertiary} alt="" aria-hidden="true" className="block shrink-0" style={arrowStyle} />
              </span>
            </div>
          </div>
        </div>
      </div>
    )
  },
})

export default checkoutAddressDeliveryBlock
