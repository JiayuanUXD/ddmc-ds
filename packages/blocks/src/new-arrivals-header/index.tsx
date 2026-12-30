import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Button, Icon, OptionalPressable } from '@ddmc-ds/ui'
import { HeaderIconButton } from '../header-parts.js'
import { defineBlock } from '../define.js'
import { newArrivalsHeaderDef } from './new-arrivals-header.contract.js'
import tabActiveBg from './assets/tab-active-bg.svg'
import tabActiveStar from './assets/tab-active-star.svg'
import tabActiveUnderline from './assets/tab-active-underline.svg'
import topBadge from './assets/top-badge.svg'
import trialBg from './assets/trial-bg.jpg'
import trialScheduleBg from './assets/trial-schedule-bg.svg'
import trialSmiley from './assets/trial-smiley.svg'
import trialTitle from './assets/trial-title.svg'

export const newArrivalsHeaderBlock = defineBlock({
  ...newArrivalsHeaderDef,
  render: (props, ctx) => {
    const onBack = ctx.handler('back')
    const onSharePress = ctx.handler('sharePress')
    const onCartPress = ctx.handler('cartPress')
    const onHeroAdd = ctx.handler('heroAdd')
    const onTrialApply = ctx.handler('trialApply')
    const onTabChange = ctx.handler('tabChange')
    const onSubFilterChange = ctx.handler('subFilterChange')

    const embedded = Boolean(props.embedded)
    const compact = Boolean(props.compact)

    if (embedded) {
      return (
        <div className="flex flex-col">
          {!compact && (
            <div
              className="flex overflow-x-auto"
              style={{
                paddingTop: vars.space['3'],
                paddingLeft: vars.space['9'],
                paddingRight: vars.space['9'],
                paddingBottom: vars.space['9'],
                gap: vars.space['9'],
                scrollbarWidth: 'none',
              }}
            >
              {props.heroItems.map((item) => {
                const [intPart, decPart] = item.price.split('.')
                return (
                  <div
                    key={item.id}
                    className="flex flex-col shrink-0 overflow-hidden"
                    style={{
                      width: vars.newArrivalsHeader.heroCardWidth,
                      borderRadius: vars.radius.card,
                    }}
                  >
                    <div className="relative overflow-hidden">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="block w-full object-cover"
                        style={{ height: vars.newArrivalsHeader.heroImageHeight }}
                      />
                      <span
                        className="absolute inline-flex items-center type-standard-11 text-inverse"
                        style={{
                          left: vars.space['6'],
                          bottom: vars.space['6'],
                          backgroundColor: vars.color.bg.mask,
                          borderRadius: vars.radius.full,
                          paddingLeft: item.avatar ? vars.space['2'] : vars.space['3'],
                          paddingRight: vars.space['6'],
                          paddingTop: vars.space['2'],
                          paddingBottom: vars.space['2'],
                          gap: vars.space['3'],
                        }}
                      >
                        {item.avatar && (
                          <img
                            src={item.avatar}
                            alt=""
                            className="block shrink-0 rounded-full object-cover"
                            style={{
                              width: vars.size['16'],
                              height: vars.size['16'],
                              border: `${vars.size['0-5']} solid ${vars.color.text.inverse}`,
                            }}
                          />
                        )}
                        {item.quoteIcon === 'top' && (
                          <img src={topBadge} alt="" aria-hidden="true" className="block shrink-0" />
                        )}
                        <span className="whitespace-nowrap">{item.quote}</span>
                        {item.quoteIcon === 'top' && (
                          <Icon name="Right 2" size={12} className="icon-inverse shrink-0" />
                        )}
                      </span>
                    </div>

                    <div
                      className="flex flex-col justify-between"
                      style={{
                        backgroundImage: vars.newArrivalsHeader.heroBodyBg,
                        borderLeft: `${vars.size['1']} solid ${vars.color.bg.card}`,
                        borderRight: `${vars.size['1']} solid ${vars.color.bg.card}`,
                        borderBottom: `${vars.size['1']} solid ${vars.color.bg.card}`,
                        borderBottomLeftRadius: vars.radius.card,
                        borderBottomRightRadius: vars.radius.card,
                        paddingLeft: vars.space['9'],
                        paddingRight: vars.space['9'],
                        paddingTop: vars.space['6'],
                        paddingBottom: vars.space['6'],
                        gap: vars.space['3'],
                      }}
                    >
                      <span
                        className="type-header-14 text-primary line-clamp-2"
                        style={{ minHeight: vars.size['32'] }}
                      >
                        {item.title}
                      </span>
                      <div className="flex items-center justify-between">
                        <div className="flex items-baseline" style={{ gap: vars.space['2'] }}>
                          <span className="flex items-baseline text-price">
                            <span className="type-price-14">¥</span>
                            <span className="type-price-20">{intPart}</span>
                            {decPart && <span className="type-price-16">{`.${decPart}`}</span>}
                          </span>
                          <span className="type-standard-11 text-tertiary">{item.unit}</span>
                          {item.originPrice && (
                            <span className="type-strike-12 text-tertiary">{`¥${item.originPrice}`}</span>
                          )}
                        </div>
                        <Button
                          variant="primary"
                          size="large"
                          onPress={onHeroAdd && (() => onHeroAdd({ id: item.id }))}
                        >
                          加购
                        </Button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {!compact && (
            <div style={{ paddingLeft: vars.space['9'], paddingRight: vars.space['9'], paddingBottom: vars.space['9'] }}>
              <div
                className="relative overflow-hidden flex flex-col"
                style={{
                  borderRadius: vars.radius.card,
                  paddingTop: vars.space['12'],
                  paddingBottom: vars.space['9'],
                  paddingLeft: vars.space['9'],
                  gap: vars.space['12'],
                }}
              >
                <img
                  src={trialBg}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 block h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{ backgroundColor: vars.color.overlay.imageDim }}
                />

                <div
                  className="relative flex items-center justify-between"
                  style={{ paddingLeft: vars.space['3'], paddingRight: vars.space['9'] }}
                >
                  <div className="flex items-center" style={{ gap: vars.space['6'] }}>
                    <img src={trialSmiley} alt="" aria-hidden="true" className="block shrink-0" />
                    <img src={trialTitle} alt="0元试吃" className="block shrink-0" />
                    <span className="relative inline-flex items-center justify-center shrink-0">
                      <img src={trialScheduleBg} alt="" aria-hidden="true" className="block" />
                      <span
                        className="absolute inset-0 flex items-center justify-center type-header-10 text-inverse whitespace-nowrap"
                        style={{ paddingLeft: vars.space['6'] }}
                      >
                        {props.trialSchedule}
                      </span>
                    </span>
                  </div>
                  <span className="flex items-center type-standard-14 text-secondary whitespace-nowrap">
                    查看更多
                    <Icon name="Right 2" size={16} className="icon-secondary" />
                  </span>
                </div>

                <div
                  className="relative flex overflow-x-auto"
                  style={{
                    gap: vars.space['6'],
                    paddingRight: vars.space['9'],
                    scrollbarWidth: 'none',
                  }}
                >
                  {props.trialItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col shrink-0"
                      style={{
                        width: vars.newArrivalsHeader.trialItemWidth,
                        gap: vars.space['6'],
                      }}
                    >
                      <div
                        className="overflow-hidden bg-card"
                        style={{
                          width: vars.newArrivalsHeader.trialItemWidth,
                          height: vars.newArrivalsHeader.trialItemWidth,
                          borderRadius: vars.radius['8'],
                        }}
                      >
                        <img
                          src={item.image}
                          alt={item.title}
                          className="block h-full w-full object-cover"
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex flex-col items-start shrink-0">
                          <span className="flex items-baseline text-price">
                            <span className="type-price-10">¥</span>
                            <span className="type-price-16">0</span>
                          </span>
                          <span className="type-strike-10 text-tertiary">{`¥${item.originPrice}`}</span>
                        </div>
                        <OptionalPressable
                          onPress={onTrialApply && (() => onTrialApply({ id: item.id }))}
                          className="hit-area-min-y relative inline-flex items-center justify-center shrink-0 type-header-12 text-inverse cursor-pointer whitespace-nowrap"
                          style={{
                            background: vars.gradient.promoOrange,
                            borderRadius: vars.radius.full,
                            paddingLeft: vars.space['9'],
                            paddingRight: vars.space['9'],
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
            className="grid grid-cols-3 bg-page relative overflow-hidden"
            style={{
              borderTopLeftRadius: vars.radius.card,
              borderTopRightRadius: vars.radius.card,
            }}
          >
            {props.tabs.map((tab, index) => {
              const active = tab.key === props.activeTab
              const isLast = index === props.tabs.length - 1
              return (
                <OptionalPressable
                  key={tab.key}
                  onPress={onTabChange && (() => onTabChange({ key: tab.key }))}
                  className="hit-area-min-y relative flex items-center justify-center text-center cursor-pointer"
                  style={{ height: vars.size['36'] }}
                >
                  {active && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        maskImage: `url(${tabActiveBg})`,
                        WebkitMaskImage: `url(${tabActiveBg})`,
                        maskSize: '100% 100%',
                        WebkitMaskSize: '100% 100%',
                        maskRepeat: 'no-repeat',
                        WebkitMaskRepeat: 'no-repeat',
                        transform: isLast ? 'scaleX(-1)' : undefined,
                      }}
                    >
                      <div
                        className="h-full w-full"
                        style={{
                          backgroundImage: vars.newArrivalsHeader.heroBodyBg,
                          transform: 'scaleY(-1)',
                        }}
                      />
                    </div>
                  )}
                  <span className="relative inline-flex items-start">
                    <span className={active ? 'type-header-16 text-primary whitespace-nowrap' : 'type-standard-14 text-secondary whitespace-nowrap'}>
                      {tab.label}
                    </span>
                    {active && (
                      <img src={tabActiveStar} alt="" aria-hidden="true" className="pointer-events-none block shrink-0" />
                    )}
                  </span>
                  {active && (
                    <img
                      src={tabActiveUnderline}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-0 block"
                    />
                  )}
                </OptionalPressable>
              )
            })}
          </div>

          {!compact && props.subFilters && props.subFilters.length > 0 && (
            <div
              className="bg-card flex items-center overflow-x-auto"
              style={{
                paddingTop: vars.space['9'],
                paddingBottom: vars.space['6'],
                paddingLeft: vars.space['9'],
                paddingRight: vars.space['9'],
                gap: vars.space['9'],
                scrollbarWidth: 'none',
              }}
            >
              {props.subFilters.map((filter) => {
                const active = filter.key === props.activeSubFilter
                return (
                  <OptionalPressable
                    key={filter.key}
                    onPress={onSubFilterChange && (() => onSubFilterChange({ key: filter.key }))}
                    className={
                      active
                        ? 'hit-area-min-y relative inline-flex items-center justify-center shrink-0 bg-brand-subtle text-brand type-standard-12 whitespace-nowrap cursor-pointer'
                        : 'hit-area-min-y relative inline-flex items-center justify-center shrink-0 bg-page text-secondary type-standard-12 whitespace-nowrap cursor-pointer'
                    }
                    style={{
                      paddingLeft: vars.space['12'],
                      paddingRight: vars.space['12'],
                      paddingTop: vars.space['6'],
                      paddingBottom: vars.space['6'],
                      borderRadius: vars.radius.full,
                    }}
                  >
                    {filter.label}
                  </OptionalPressable>
                )
              })}
            </div>
          )}
        </div>
      )
    }

    return (
      <div className="flex flex-col bg-page">
        {!compact && (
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
                <HeaderIconButton label="返回" icon="Left 2" tone="inverse" onPress={onBack && (() => onBack())} />
                <span className="type-header-20 text-inverse">{props.title}</span>
              </div>

              <div className="flex shrink-0 items-center">
                <HeaderIconButton label="分享" icon="Share2" tone="inverse" shrink={false} onPress={onSharePress && (() => onSharePress())} />
                <HeaderIconButton label="购物车" icon="Cart2" tone="inverse" shrink={false} onPress={onCartPress && (() => onCartPress())} />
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
