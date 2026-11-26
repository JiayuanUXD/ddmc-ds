import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { serviceCenterBodyDef } from './service-center-body.contract.js'

export const serviceCenterBodyBlock = defineBlock({
  ...serviceCenterBodyDef,
  render: (props, ctx) => {
    const onAllTicketsPress = ctx.handler('allTicketsPress')
    const onTicketDetailPress = ctx.handler('ticketDetailPress')
    const onOrderDetailPress = ctx.handler('orderDetailPress')
    const onFaqTabChange = ctx.handler('faqTabChange')
    const onFaqPress = ctx.handler('faqPress')
    const isMember = props.theme === 'member'
    const accentColor = isMember ? vars.couponCard.memberAccent : vars.color.brand.default

    const visibleFaqs = props.faqs.filter((f) => f.tab === props.activeFaqTab)
    const displayFaqs = visibleFaqs.length > 0 ? visibleFaqs : props.faqs

    return (
      <div
        className="flex flex-col bg-page"
        style={{
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
          paddingBottom: vars.space['16'],
          gap: vars.space['9'],
        }}
      >
        <div
          className="flex overflow-x-auto"
          style={{ gap: vars.space['9'], scrollbarWidth: 'none' }}
        >
          <div
            className="bg-card flex flex-col shrink-0"
            style={{
              width: vars.dialog.width,
              borderRadius: vars.radius.card,
              padding: vars.space['12'],
              gap: vars.space['10'],
            }}
          >
            <div className="flex items-center justify-between">
              <span className="type-header-16 text-primary">服务进度</span>
              <OptionalPressable
                onPress={onAllTicketsPress && (() => onAllTicketsPress())}
                className="hit-area-min-s relative flex items-center text-center type-standard-12 text-secondary cursor-pointer"
                style={{ gap: vars.space['2'] }}
              >
                <span>全部</span>
                <Icon name="Right 2" size={12} className="icon-tertiary" />
              </OptionalPressable>
            </div>

            <div
              className="bg-page flex flex-col"
              style={{
                borderRadius: vars.radius['8'],
                padding: vars.space['10'],
                gap: vars.space['6'],
              }}
            >
              <div className="flex items-center justify-between">
                <span className="type-header-14 text-primary">{props.ticketTitle}</span>
                <span className="type-standard-14" style={{ color: vars.color.status.warning }}>
                  {props.ticketStatus}
                </span>
              </div>
              <span className="type-standard-12 text-tertiary">{`创建时间：${props.ticketCreatedAt}`}</span>
              <span className="type-standard-12 text-tertiary">{`工单号：${props.ticketNo}`}</span>
            </div>

            <div className="flex justify-end">
              <OptionalPressable
                onPress={onTicketDetailPress && (() => onTicketDetailPress())}
                className="hit-area-min-y relative flex items-center justify-center text-center type-standard-12 cursor-pointer"
                style={{
                  color: accentColor,
                  boxShadow: `inset 0 0 0 ${vars.size['1']} ${accentColor}`,
                  borderRadius: vars.radius.full,
                  height: vars.size['28'],
                  paddingLeft: vars.space['14'],
                  paddingRight: vars.space['14'],
                }}
              >
                查看详情
              </OptionalPressable>
            </div>
          </div>

          <div
            className="bg-card flex flex-col shrink-0 justify-between"
            style={{
              width: vars.dialog.width,
              borderRadius: vars.radius.card,
              padding: vars.space['12'],
              gap: vars.space['10'],
            }}
          >
            <span className="type-header-16 text-primary">订单服务</span>

            <div
              className="bg-page flex items-center"
              style={{
                borderRadius: vars.radius['8'],
                padding: vars.space['10'],
                gap: vars.space['10'],
              }}
            >
              <img
                src={props.orderImage}
                alt={props.orderTitle}
                className="shrink-0 object-cover bg-card"
                style={{
                  width: vars.size['44'],
                  height: vars.size['44'],
                  borderRadius: vars.radius['6'],
                }}
              />
              <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['4'] }}>
                <span className="type-header-14 text-primary truncate">{props.orderTitle}</span>
                <span className="type-standard-12 text-tertiary truncate">{props.orderTime}</span>
              </div>
            </div>

            <div className="flex justify-end">
              <OptionalPressable
                onPress={onOrderDetailPress && (() => onOrderDetailPress())}
                className="hit-area-min-y relative flex items-center justify-center text-center type-standard-12 cursor-pointer"
                style={{
                  color: accentColor,
                  boxShadow: `inset 0 0 0 ${vars.size['1']} ${accentColor}`,
                  borderRadius: vars.radius.full,
                  height: vars.size['28'],
                  paddingLeft: vars.space['14'],
                  paddingRight: vars.space['14'],
                }}
              >
                查看详情
              </OptionalPressable>
            </div>
          </div>
        </div>

        <div
          className="bg-card flex flex-col"
          style={{
            borderRadius: vars.radius.card,
            paddingLeft: vars.space['12'],
            paddingRight: vars.space['12'],
            paddingTop: vars.space['4'],
            paddingBottom: vars.space['4'],
          }}
        >
          <div
            className="flex items-center overflow-x-auto"
            style={{
              gap: vars.space['16'],
              borderBottom: `${vars.size['1']} solid ${vars.color.border.divider}`,
              scrollbarWidth: 'none',
            }}
          >
            {props.faqTabs.map((tab) => {
              const active = tab.key === props.activeFaqTab
              return (
                <OptionalPressable
                  key={tab.key}
                  onPress={onFaqTabChange && (() => onFaqTabChange({ key: tab.key }))}
                  className="flex flex-col shrink-0 items-center justify-between text-center cursor-pointer"
                  style={{ height: vars.size['44'], paddingTop: vars.space['10'] }}
                >
                  <span
                    className={active ? 'type-header-14' : 'type-standard-14 text-secondary'}
                    style={{ color: active ? accentColor : undefined }}
                  >
                    {tab.label}
                  </span>
                  <span
                    aria-hidden="true"
                    style={{
                      width: vars.size['36'],
                      height: vars.size['2'],
                      borderRadius: vars.radius.full,
                      backgroundColor: active ? accentColor : 'transparent',
                    }}
                  />
                </OptionalPressable>
              )
            })}
          </div>

          <div className="flex flex-col">
            {displayFaqs.map((faq, idx) => {
              const showDivider = idx + 1 < displayFaqs.length
              return (
                <OptionalPressable
                  key={faq.id}
                  onPress={onFaqPress && (() => onFaqPress({ id: faq.id, title: faq.title }))}
                  className="flex items-center justify-between text-left cursor-pointer"
                  style={{
                    minHeight: vars.size['44'],
                    paddingTop: vars.space['10'],
                    paddingBottom: vars.space['10'],
                    gap: vars.space['8'],
                    borderBottom: showDivider ? `${vars.size['1']} solid ${vars.color.border.divider}` : undefined,
                  }}
                >
                  <span className="type-standard-14 text-primary flex-1 min-w-0 truncate">{faq.title}</span>
                  <Icon name="Right 2" size={16} className="icon-tertiary shrink-0" />
                </OptionalPressable>
              )
            })}
          </div>
        </div>
      </div>
    )
  },
})

export default serviceCenterBodyBlock
