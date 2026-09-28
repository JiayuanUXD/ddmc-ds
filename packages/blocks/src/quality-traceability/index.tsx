import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { qualityTraceabilityDef } from './quality-traceability.contract.js'
import shieldBase from './assets/shield-base.svg'
import shieldCheck from './assets/shield-check.svg'
import shieldFrame from './assets/shield-frame.png'
import shieldHighlight from './assets/shield-highlight.svg'
import shieldInnerBorder from './assets/shield-inner-border.svg'
import shieldMask from './assets/shield-mask.svg'
import shieldOuterBorder from './assets/shield-outer-border.svg'

function ShieldLayer({ src, style, inset = '0' }: { src: string; style: React.CSSProperties; inset?: string }) {
  return (
    <span style={{ position: 'absolute', ...style }}>
      <span style={{ position: 'absolute', inset }}>
        <img src={src} alt="" className="block w-full h-full max-w-none" />
      </span>
    </span>
  )
}

function Shield() {
  const bodyStyle: React.CSSProperties = {
    left: vars.qualityTraceability.shieldBodyLeft,
    top: vars.qualityTraceability.shieldBodyTop,
    width: vars.qualityTraceability.shieldBodyWidth,
    height: vars.qualityTraceability.shieldBodyHeight,
  }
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
        <ShieldLayer
          src={shieldFrame}
          style={{
            left: 0,
            top: 0,
            width: vars.qualityTraceability.shieldWidth,
            height: vars.qualityTraceability.shieldHeight,
          }}
          inset="-0.89% -1.53% -1.34% -1.53%"
        />
        <ShieldLayer
          src={shieldOuterBorder}
          style={bodyStyle}
          inset="-1.65% -2.55% -2.18% -2.55%"
        />
        <ShieldLayer src={shieldBase} style={bodyStyle} inset="0.53% 0 0 0" />
        <ShieldLayer
          src={shieldHighlight}
          style={{
            left: vars.qualityTraceability.shieldBodyLeft,
            top: vars.qualityTraceability.shieldHighlightTop,
            width: vars.qualityTraceability.shieldHighlightWidth,
            height: vars.qualityTraceability.shieldHighlightHeight,
          }}
        />
        <ShieldLayer src={shieldMask} style={bodyStyle} />
        <ShieldLayer src={shieldInnerBorder} style={bodyStyle} inset="0.53% 0 0 0" />
        <ShieldLayer
          src={shieldCheck}
          style={{
            left: vars.qualityTraceability.shieldCheckLeft,
            top: vars.qualityTraceability.shieldCheckTop,
            width: vars.qualityTraceability.shieldCheckWidth,
            height: vars.qualityTraceability.shieldCheckHeight,
          }}
        />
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

    return (
      <OptionalPressable
        onPress={press}
        className="flex flex-col cursor-pointer overflow-hidden box-border"
        style={{
          margin: `${vars.space.page.gutter} ${vars.space.page.gutter} 0`,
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
                      font: vars.text.standard['12'],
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
    )
  },
})

export default qualityTraceabilityBlock
