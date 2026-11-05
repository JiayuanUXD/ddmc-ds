import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable, Tag } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { MORE_SHADOW_INSET } from './assets/layers.js'
import { orderItemCorridorDef } from './order-item-corridor.contract.js'

// 接手 T11：按 Figma AJikPirZmrpaP59L6Gqhnn「甬道商卡」4470:134365 与提单页帧里的实例 25720:188929 重做。
// 卡片：白底 r=12（帧实例；radius.card）、下内边距 12；页面边距在外包 div 上（P3-R15，提单页内容容器 25720:188897 pad 0/9/0/9、gap 9），
// 宽度随容器，不写死 372（母版本身 357 宽）。
// 标题区 I25720:188929;4470:134366：pad 12/0/0/9、两端对齐。左：标题 14/16/500 #1A1A1A（实例覆盖，母版 400）+ gap 3 +「即时配送」标签
// （标签/营销「绿色底」19277:26580：底 #F2FBF5、描边 #00B740 0.5、r=3、10/12/400 #00B740；帧里隐藏）。右：配送时效 14/16/500 #00B740 +
// Right 2 16，右内边距 9（I25720:188929;4470:134370）。标题区的上内边距 12 放进配送时效按钮自己，让按钮的 44 热区落在卡片上沿与泳道之间
// （视觉不变；否则热区下沿会压到泳道里「共 N 件」按钮的上沿 2px）。
// 商品泳道 I25720:188929;4470:134374：pad 12/0/0/9、gap 9、裁切；商品图 54×54（组件 4402:136334）：白底 r=9 + 图片 + 叠加 #F8F8F8 正片叠底
// （order-item-corridor.image-overlay，接手整修 A 由借用 stepper.box-bg 改为自己的组件值）；温层标签 23×13 在 29,2（渐变 order-item-corridor.temperature-tag-gradient，文字 9/10.37 白，
// 字体 FZLanTingYuanS-B-GB → type-standard-9 PingFang 9/10，行高差 0.37）。
// 查看更多 I25720:188929;10232:95915：77.11×54 靠右，左侧灰色模糊阴影（透明渐变 4299:128902）+ 白底 + 「共10件」12/14/400 #808080 + Right 2 16，
// 文字距左 15、距右 9（15 + 37 + 16 + 9 = 77，与 77.11 差 0.11）。
// 说明 I25720:188929;4470:134381（帧里隐藏）：pad 6/0/0/9，折扣标签 1:422 实例：底 #F5F5F5、描边 #E1E1E1（→ color.border.default ΔE 1.10）、10/12/400 #808080。

export const orderItemCorridorBlock = defineBlock({
  ...orderItemCorridorDef,
  render: (props, ctx) => {
    const onDeliveryPress = ctx.handler('deliveryPress')
    const onItemPress = ctx.handler('itemPress')
    const onMorePress = ctx.handler('morePress')

    return (
      <div style={{ margin: `${vars.space['9']} ${vars.space['9']} 0` }}>
        <div className="bg-card flex flex-col" style={{ borderRadius: vars.radius.card, paddingBottom: vars.space['12'] }}>
          <div className="flex justify-between" style={{ paddingLeft: vars.space['9'] }}>
            <div className="flex items-center self-end" style={{ gap: vars.space['3'] }}>
              <span className="type-header-14 text-primary">{props.title}</span>
              {props.titleTag && (
                <Tag size="14" tone={{ bg: 'color.bg.brand-subtle', border: 'color.brand.default', text: 'color.brand.default' }}>
                  {props.titleTag}
                </Tag>
              )}
            </div>
            <OptionalPressable
              onPress={onDeliveryPress && (() => onDeliveryPress())}
              className="hit-area-min-y flex items-center cursor-pointer text-left type-header-14 text-brand"
              style={{ position: 'relative', paddingTop: vars.space['12'], paddingRight: vars.space['9'] }}
            >
              {props.deliveryText}
              <Icon name="Right 2" size={16} />
            </OptionalPressable>
          </div>

          {/* 泳道的上内边距 12 放在不定位的外层：定位容器（给「共 N 件」用）从商品图上沿开始，不压住配送时效按钮的热区 */}
          <div style={{ paddingTop: vars.space['12'] }}>
            <div className="relative flex">
              {/* 接手 T16 逐页点击：原来商品条 overflow-hidden、「共 N 件」绝对定位盖在右端，第 6 件以后被盖住或裁掉，永远点不到，Tab 却能聚焦到。
                  现在「共 N 件」是同一行里不收缩的兄弟节点，商品条占剩余宽度并可横向滑动，滑到底时最后一件停在「共 N 件」左侧；
                  「共 N 件」仍画在商品之上（定位元素、DOM 在后），初始位置的画面不变 */}
              <div className="flex min-w-0 flex-1 overflow-x-auto" style={{ paddingLeft: vars.space['9'], gap: vars.space['9'], scrollbarWidth: 'none' }}>
                {props.items.map((it) => (
                  <OptionalPressable
                    key={it.id}
                    aria-label={`查看${it.title}`}
                    onPress={onItemPress && (() => onItemPress({ id: it.id }))}
                    className="relative block shrink-0 overflow-hidden cursor-pointer text-center bg-card"
                    style={{ width: vars.orderItemCorridor.itemSize, height: vars.orderItemCorridor.itemSize, borderRadius: vars.radius['9'] }}
                  >
                    <img src={it.image} alt={it.title} className="block w-full h-full object-cover" />
                    <span aria-hidden="true" className="absolute inset-0" style={{ backgroundColor: vars.orderItemCorridor.imageOverlay, mixBlendMode: 'multiply' }} />
                    {it.temperatureTag && (
                      <span
                        className="absolute type-standard-9 text-inverse"
                        style={{
                          top: vars.space['2'],
                          right: vars.space['2'],
                          paddingTop: vars.orderItemCorridor.temperatureTagPaddingY,
                          paddingBottom: vars.orderItemCorridor.temperatureTagPaddingY,
                          paddingLeft: vars.space['2'],
                          paddingRight: vars.space['2'],
                          borderRadius: vars.radius['9'],
                          backgroundImage: vars.orderItemCorridor.temperatureTagGradient,
                        }}
                      >
                        {it.temperatureTag}
                      </span>
                    )}
                  </OptionalPressable>
                ))}
              </div>

              <OptionalPressable
                onPress={onMorePress && (() => onMorePress())}
                className="relative flex shrink-0 items-center cursor-pointer text-center type-standard-12 text-tertiary"
                style={{
                  height: vars.orderItemCorridor.itemSize,
                  paddingLeft: vars.space['15'],
                  paddingRight: vars.space['9'],
                }}
              >
                <span
                  aria-hidden="true"
                  className="absolute"
                  style={{
                    inset: MORE_SHADOW_INSET,
                    backgroundColor: vars.orderItemCorridor.moreShadow,
                    filter: `blur(${vars.orderItemCorridor.moreShadowBlur})`,
                  }}
                />
                <span aria-hidden="true" className="absolute inset-0 bg-card" />
                <span className="relative">{props.totalText}</span>
                <span className="relative flex">
                  <Icon name="Right 2" size={16} />
                </span>
              </OptionalPressable>
            </div>
          </div>

          {props.note && (
            <div className="flex" style={{ paddingTop: vars.space['6'], paddingLeft: vars.space['9'] }}>
              <Tag size="14" tone={{ bg: 'color.bg.page', border: 'color.border.default', text: 'color.text.tertiary' }}>
                {props.note}
              </Tag>
            </div>
          )}
        </div>
      </div>
    )
  },
})

export default orderItemCorridorBlock
