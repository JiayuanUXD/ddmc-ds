import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Button, Icon, OptionalPressable } from '@ddmc-ds/ui'
import { HeaderIconButton } from '../header-parts.js'
import { defineBlock } from '../define.js'
import { newArrivalsHeaderDef } from './new-arrivals-header.contract.js'

export const newArrivalsHeaderBlock = defineBlock({
  ...newArrivalsHeaderDef,
  render: (props, ctx) => {
    const onBack = ctx.handler('back')
    const onSharePress = ctx.handler('sharePress')
    const onCartPress = ctx.handler('cartPress')
    const onHeroAdd = ctx.handler('heroAdd')
    const onTrialApply = ctx.handler('trialApply')
    const onTabChange = ctx.handler('tabChange')

    const embedded = Boolean(props.embedded)
    const compact = Boolean(props.compact)

    return (
      <div className={embedded ? 'flex flex-col' : 'flex flex-col bg-page'}>
        {!compact && (
          <div
            className="flex flex-col"
            style={
              embedded
                ? {
                    paddingTop: vars.space['6'],
                    paddingBottom: vars.space['4'],
                  }
                : {
                    paddingTop: vars.statusBar.height,
                    paddingBottom: vars.space['12'],
                    background: vars.gradient.memberGreenDeep,
                    gap: vars.space['10'],
                  }
            }
          >
            {!embedded && (
              <div
                className="flex items-center justify-between"
                style={{
                  height: vars.size['44'],
                  paddingLeft: vars.space['3'],
                  paddingRight: vars.space['3'],
                }}
              >
                <div className="flex items-center" style={{ gap: vars.space['4'] }}>
                  <HeaderIconButton label="返回" icon="Left 2" tone="inverse" onPress={onBack && (() => onBack())} />
                  <span className="type-header-20 text-inverse">{props.title}</span>
                </div>

                <div className="flex shrink-0 items-center">
                  <HeaderIconButton label="分享" icon="Share2" tone="inverse" shrink={false} onPress={onSharePress && (() => onSharePress())} />
                  <HeaderIconButton label="购物车" icon="Cart2" tone="inverse" shrink={false} onPress={onCartPress && (() => onCartPress())} />
                </div>
              </div>
            )}

          <div
            className="flex overflow-x-auto"
            style={{
              paddingLeft: vars.space['12'],
              paddingRight: vars.space['12'],
              paddingBottom: vars.space['10'],
              gap: vars.space['10'],
              scrollbarWidth: 'none',
            }}
          >
            {props.heroItems.map((item) => (
              <div
                key={item.id}
                className="bg-card flex flex-col shrink-0"
                style={{
                  width: vars.dialog.width,
                  borderRadius: vars.radius.card,
                }}
              >
                <div
                  className="relative overflow-hidden"
                  style={{
                    borderTopLeftRadius: vars.radius.card,
                    borderTopRightRadius: vars.radius.card,
                  }}
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full object-cover block"
                    style={{ height: vars.secondaryTemplate.headerBackdropHeight }}
                  />
                  <span
                    className="absolute type-standard-11 text-inverse"
                    style={{
                      left: vars.space['8'],
                      bottom: vars.space['8'],
                      backgroundColor: vars.color.bg.mask,
                      borderRadius: vars.radius.full,
                      paddingLeft: vars.space['8'],
                      paddingRight: vars.space['8'],
                      paddingTop: vars.space['3'],
                      paddingBottom: vars.space['3'],
                    }}
                  >
                    {item.quote}
                  </span>
                </div>

                <div
                  className="flex flex-col"
                  style={{ padding: vars.space['10'], gap: vars.space['8'] }}
                >
                  <span className="type-header-14 text-primary line-clamp-2">{item.title}</span>
                  <div className="flex items-center justify-between">
                    <div className="flex items-baseline" style={{ gap: vars.space['3'] }}>
                      <span className="type-price-20 text-price">{`¥${item.price}`}</span>
                      <span className="type-standard-11 text-tertiary">{item.unit}</span>
                      {item.originPrice && (
                        <span className="type-strike-12 text-tertiary">{`¥${item.originPrice}`}</span>
                      )}
                    </div>
                    <Button variant="primary" size="large" onPress={onHeroAdd && (() => onHeroAdd({ id: item.id }))}>
                      加购
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        )}

        {!compact && (
          <div style={{ padding: vars.space['9'] }}>
          <div
            className="bg-brand-subtle flex flex-col"
            style={{
              borderRadius: vars.radius.card,
              padding: vars.space['10'],
              gap: vars.space['8'],
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center" style={{ gap: vars.space['6'] }}>
                <span className="type-header-16 text-brand">0元试吃</span>
                <span
                  className="type-standard-10 text-inverse"
                  style={{
                    backgroundColor: vars.color.brand.default,
                    borderRadius: vars.radius.full,
                    paddingLeft: vars.space['6'],
                    paddingRight: vars.space['6'],
                    paddingTop: vars.space['2'],
                    paddingBottom: vars.space['2'],
                  }}
                >
                  {props.trialSchedule}
                </span>
              </div>
              <span className="flex items-center type-standard-12 text-secondary" style={{ gap: vars.space['2'] }}>
                查看更多
                <Icon name="Right 2" size={12} className="icon-secondary" />
              </span>
            </div>

            <div className="grid grid-cols-4" style={{ gap: vars.space['6'] }}>
              {props.trialItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-card flex flex-col items-center text-center"
                  style={{
                    borderRadius: vars.radius['8'],
                    padding: vars.space['6'],
                    gap: vars.space['4'],
                  }}
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full aspect-square object-contain"
                    style={{ borderRadius: vars.radius['6'] }}
                  />
                  <div className="flex flex-col items-center w-full" style={{ gap: vars.space['4'] }}>
                    <div className="flex items-baseline justify-center" style={{ gap: vars.space['3'] }}>
                      <span className="type-price-12 text-price">¥0</span>
                      <span className="type-strike-10 text-tertiary">{`¥${item.originPrice}`}</span>
                    </div>
                    <OptionalPressable
                      onPress={onTrialApply && (() => onTrialApply({ id: item.id }))}
                      className="hit-area-min-y relative w-full flex items-center justify-center text-center type-header-10 text-inverse cursor-pointer"
                      style={{
                        background: vars.gradient.promoOrange,
                        borderRadius: vars.radius.full,
                        height: vars.size['24'],
                      }}
                    >
                      报名
                    </OptionalPressable>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        )}

        <div
          className="grid grid-cols-3 bg-card"
          style={{
            borderBottom: `${vars.size['1']} solid ${vars.color.border.divider}`,
          }}
        >
          {props.tabs.map((tab) => {
            const active = tab.key === props.activeTab
            return (
              <OptionalPressable
                key={tab.key}
                onPress={onTabChange && (() => onTabChange({ key: tab.key }))}
                className="flex flex-col items-center justify-between text-center cursor-pointer"
                style={{ height: vars.size['44'], paddingTop: vars.space['10'] }}
              >
                <span className={active ? 'type-header-14 text-primary' : 'type-standard-14 text-secondary'}>
                  {tab.label}
                </span>
                <span
                  aria-hidden="true"
                  style={{
                    width: vars.size['28'],
                    height: vars.size['2'],
                    borderRadius: vars.radius.full,
                    backgroundColor: active ? vars.color.brand.default : 'transparent',
                  }}
                />
              </OptionalPressable>
            )
          })}
        </div>
      </div>
    )
  },
})

export default newArrivalsHeaderBlock
