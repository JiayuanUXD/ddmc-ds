import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, LayeredImage, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { qualityTraceabilityDef } from './quality-traceability.contract.js'
import { SHIELD_LAYERS } from './assets/layers.js'

function Shield() {
  return (
    <span
      className="flex items-center justify-center shrink-0"
      style={{ width: vars.size['18'], height: vars.size['18'] }}
    >
      <span
        className="relative"
        style={{
          width: vars.qualityTraceability.shieldWidth,
          height: vars.qualityTraceability.shieldHeight,
        }}
      >
        <LayeredImage layers={SHIELD_LAYERS} />
      </span>
    </span>
  )
}

const cardBg = `linear-gradient(90deg, ${vars.qualityTraceability.cardBgGradient1} 0%, ${vars.qualityTraceability.cardBgGradient1} 100%), ${vars.qualityTraceability.cardBgGradient2}`
const titleGradient = `linear-gradient(90deg, ${vars.qualityTraceability.titleGradientOverlay} 0%, ${vars.qualityTraceability.titleGradientOverlay} 100%), ${vars.qualityTraceability.titleGradientBase}`

const dashLine = (visible: boolean): React.CSSProperties => ({
  flex: 1,
  minWidth: 0,
  height: vars.qualityTraceability.timelineLineHeight,
  opacity: vars.qualityTraceability.timelineLineOpacity,
  background: visible
    ? `repeating-linear-gradient(90deg, ${vars.qualityTraceability.timelineDotColor} 0 ${vars.space['2']}, transparent ${vars.space['2']} ${vars.space['4']})`
    : 'transparent',
})

export const qualityTraceabilityBlock = defineBlock({
  ...qualityTraceabilityDef,
  render: (props, ctx) => {
    const press = ctx.handler('press')

    // 接手 T2（同 promo-bar/index.tsx 的 fix round 1 #1，裁决 P3-R15）：页面边距不能写在 OptionalPressable 自己身上——
    // 绑定了 press 时它渲染成原生 <button>，收缩到内容宽度，而 ddds 品控溯源是块级 <div>，整宽减左右页边距
    // （~/App/ddds/src/blocks/品控溯源/index.tsx:62 `margin: '9px 9px 0'`）。外层纯布局 <div> 负责页面边距，OptionalPressable 自己 w-full 撑满；
    // text-left：<button> 默认文字居中；ddds 品控溯源/index.tsx:60 的根节点是块级 <div>（默认左对齐），第 67 行的标题紧跟盾牌靠左。
    return (
      <div style={{ margin: `${vars.space.page.gutter} ${vars.space.page.gutter} 0` }}>
        <OptionalPressable
          onPress={press}
          className="flex w-full flex-col cursor-pointer overflow-hidden box-border text-left"
          style={{
            boxShadow: `inset 0 0 0 ${vars.size['0-5']} ${vars.qualityTraceability.cardBorderColor}`,
            borderRadius: vars.radius.card,
            background: cardBg,
            padding: `${vars.space['14']} ${vars.space.card.padding} ${vars.space['12']}`,
            gap: vars.space['10'],
          }}
        >
          {/* 标题栏 */}
          <div className="flex items-end" style={{ gap: vars.space['6'] }}>
            <Shield />
            <span
              className="flex-1 min-w-0"
              style={{
                font: vars.qualityTraceability.titleText,
                letterSpacing: vars.qualityTraceability.titleTextLetterSpacing,
                color: 'transparent',
                backgroundImage: titleGradient,
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
              }}
            >
              {props.title}
            </span>
            <span className="flex" style={{ color: vars.color.text.tertiary }}>
              <Icon name="Right 2" size={16} />
            </span>
          </div>

          {/* 时间轴步骤 */}
          <div className="flex items-start" style={{ padding: `0 ${vars.space['3']} 0 ${vars.space['1']}` }}>
            {props.steps.map((s, i) => {
              const isFirst = i === 0
              const isLast = i === props.steps.length - 1
              return (
                <React.Fragment key={s}>
                  {i > 0 && (
                    <span
                      className="flex flex-1 min-w-0 items-center"
                      style={{ height: vars.size['5'] }}
                    >
                      <span style={dashLine(true)} />
                    </span>
                  )}
                  <div className="flex shrink-0 flex-col" style={{ gap: vars.space['9'] }}>
                    <div className="flex items-center" style={{ height: vars.size['5'], gap: vars.space['2'] }}>
                      <span style={dashLine(!isFirst)} />
                      <span
                        className="shrink-0"
                        style={{
                          width: vars.qualityTraceability.timelineDotSize,
                          height: vars.qualityTraceability.timelineDotSize,
                          borderRadius: vars.radius.full,
                          background: vars.qualityTraceability.timelineDotColor,
                        }}
                      />
                      <span style={dashLine(!isLast)} />
                    </div>
                    <span
                      className="whitespace-nowrap text-center"
                      style={{
                        font: vars.text.paragraph['12'],
                        color: vars.color.text.secondary,
                      }}
                    >
                      {s}
                    </span>
                  </div>
                </React.Fragment>
              )
            })}
          </div>
        </OptionalPressable>
      </div>
    )
  },
})

export default qualityTraceabilityBlock
