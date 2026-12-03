import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Button, Icon, OptionalPressable } from '@ddmc-ds/ui'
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

    return (
      <div className="flex flex-col bg-page">
        <div
          className="flex flex-col"
          style={{
            paddingTop: vars.statusBar.height,
            paddingBottom: vars.space['12'],
            background: vars.gradient.memberGreenDeep,
            gap: vars.space['10'],
          }}
        >
          <div
            className="flex items-center justify-between"
            style={{
              height: vars.size['44'],
              paddingLeft: vars.space['3'],
              paddingRight: vars.space['3'],
            }}
          >
            <div className="flex items-center" style={{ gap: vars.space['4'] }}>
              <OptionalPressable
                aria-label="返回"
                onPress={onBack && (() => onBack())}
                className="flex shrink-0 items-center justify-center text-center cursor-pointer"
                style={{ width: vars.size['44'], height: vars.size['44'] }}
              >
                <Icon name="Left 2" size={24} className="icon-inverse" />
              </OptionalPressable>
              <span className="type-header-20 text-inverse">{props.title}</span>
            </div>

            <div className="flex shrink-0 items-center">
              <OptionalPressable
                aria-label="分享"
                onPress={onSharePress && (() => onSharePress())}
                className="flex items-center justify-center text-center cursor-pointer"
                style={{ width: vars.size['44'], height: vars.size['44'] }}
              >
                <Icon name="Share2" size={24} className="icon-inverse" />
              </OptionalPressable>
              <OptionalPressable
                aria-label="购物车"
                onPress={onCartPress && (() => onCartPress())}
                className="flex items-center justify-center text-center cursor-pointer"
                style={{ width: vars.size['44'], height: vars.size['44'] }}
              >
                <Icon name="Cart2" size={24} className="icon-inverse" />
              </OptionalPressable>
            </div>
          </div>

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
              <span className="type-standard-12 text-secondary">查看更多 ›</span>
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
