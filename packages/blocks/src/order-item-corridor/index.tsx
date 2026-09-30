import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { orderItemCorridorDef } from './order-item-corridor.contract.js'

// 阶段 4–5 修复波 §4.4：Figma DDMC APP UI Kits「甬道商卡」(component 4470:134365) 的实现。
// 视觉：column, 372 宽, 12px 圆角, 顶部标题区（送达时间 + 尽快送达）+ 商品泳道（54×54 商品图横排 +
// 右侧「共 N 件」白色渐变遮罩）。
//
// Figma 里的「透明渐变」是一个白色从左到右不透明的 SVG——本实现里改成 CSS 渐变，等价视觉效果。

export const orderItemCorridorBlock = defineBlock({
  ...orderItemCorridorDef,
  render: (props, ctx) => {
    const onTitlePress = ctx.handler('titlePress')
    const onDeliveryPress = ctx.handler('deliveryPress')
    const onItemPress = ctx.handler('itemPress')
    const onMorePress = ctx.handler('morePress')

    const total = props.totalCount ?? props.items.length

    return (
      <div
        className="bg-card rounded-card flex flex-col"
        style={{
          width: vars.orderItemCorridor.cardWidth,
          paddingTop: vars.space['12'],
          paddingBottom: vars.space['12'],
        }}
      >
        {/* 标题区：左侧「送达时间」+ 右侧「尽快送达（预计时间）」+ 右箭头 */}
        <div
          className="flex items-center justify-between"
          style={{
            paddingLeft: vars.space['9'],
            paddingRight: vars.space['9'],
          }}
        >
          <OptionalPressable
            onPress={onTitlePress}
            className="hit-area-min-y flex items-center bg-transparent p-0 cursor-pointer text-left"
            style={{ position: 'relative' }}
          >
            <span className="type-header-14 text-primary">{props.title}</span>
          </OptionalPressable>
          <OptionalPressable
            onPress={onDeliveryPress}
            className="hit-area-min-y flex items-center bg-transparent p-0 cursor-pointer text-center"
            style={{ position: 'relative', gap: vars.space['3'] }}
          >
            <span className="type-header-14 text-brand">{props.deliveryNotice}</span>
            <Icon name="Right" size={16} />
          </OptionalPressable>
        </div>

        {/* 商品泳道：横向滚动 + 右侧「共 N 件」覆盖 */}
        <div
          className="relative"
          style={{
            marginTop: vars.space['12'],
            paddingLeft: vars.space['9'],
          }}
        >
          {/* 商品图横排：Figma 用 9px gap；每张图 54×54 */}
          <div className="flex overflow-x-auto" style={{ gap: vars.space['9'] }}>
            {props.items.map((it) => (
              <OptionalPressable
                key={it.id}
                aria-label={`查看${it.title}`}
                onPress={onItemPress && (() => onItemPress({ id: it.id }))}
                className="shrink-0 cursor-pointer bg-transparent p-0 overflow-hidden text-center"
                style={{
                  position: 'relative',
                  width: vars.orderItemCorridor.itemSize,
                  height: vars.orderItemCorridor.itemSize,
                  borderRadius: vars.orderItemCorridor.itemRadius,
                }}
              >
                <img
                  src={it.image}
                  alt={it.title}
                  className="w-full h-full object-cover block"
                  style={{ borderRadius: vars.orderItemCorridor.itemRadius }}
                />
                {/* 温层标签（Figma 商品图 4402:136334 内含「温层标签」组，本路由用自由模式略简化） */}
                {it.temperatureTag && (
                  <span
                    className="absolute type-standard-10 text-inverse"
                    style={{
                      top: vars.space['2'],
                      right: vars.space['2'],
                      paddingLeft: vars.space['3'],
                      paddingRight: vars.space['3'],
                      backgroundColor: vars.orderItemCorridor.temperatureTagBg,
                      borderRadius: vars.size['9'],
                      lineHeight: vars.orderItemCorridor.temperatureTagTextLineHeight,
                    }}
                  >
                    {it.temperatureTag}
                  </span>
                )}
              </OptionalPressable>
            ))}
          </div>

          {/* 「共 N 件」右侧覆盖：白色从左到右渐变 + 文字 + 右箭头。
              Figma 原稿是用一个 41.68×40 的「透明渐变」SVG 铺在 77.11×54 区域上。
              这里改成 CSS 渐变，等价视觉。 */}
          <div
            aria-hidden="true"
            className="absolute top-0 right-0 bottom-0 pointer-events-none"
            style={{
              width: vars.orderItemCorridor.moreAreaWidth,
              background: vars.orderItemCorridor.moreOverlayGradient,
            }}
          />
          <OptionalPressable
            onPress={onMorePress && (() => onMorePress({ count: total }))}
            className="absolute flex items-center justify-end cursor-pointer text-center"
            style={{
              top: vars.space['12'],
              right: vars.space['9'],
              height: vars.orderItemCorridor.moreAreaHeight,
              gap: vars.space['3'],
            }}
          >
            <span className="type-standard-12 text-secondary">共 {total} 件</span>
            <Icon name="Right" size={16} />
          </OptionalPressable>
        </div>
      </div>
    )
  },
})

export default orderItemCorridorBlock