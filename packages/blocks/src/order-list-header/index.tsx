import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Button, Icon, OptionalPressable, Tabs } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { orderListHeaderDef } from './order-list-header.contract.js'

export const orderListHeaderBlock = defineBlock({
  ...orderListHeaderDef,
  render: (props, ctx) => {
    const onBack = ctx.handler('back')
    const onCartPress = ctx.handler('cartPress')
    const onSearchPress = ctx.handler('searchPress')
    const onTabChange = ctx.handler('tabChange')
    const onFrequentPress = ctx.handler('frequentPress')

    return (
      <div className="flex flex-col bg-page" style={{ gap: vars.space['9'], paddingBottom: vars.space['9'] }}>
        <div className="bg-card flex flex-col" style={{ paddingTop: vars.statusBar.height }}>
          <div
            className="relative flex items-center justify-between"
            style={{
              height: vars.size['44'],
              paddingLeft: vars.space['3'],
              paddingRight: vars.space['3'],
            }}
          >
            <OptionalPressable
              aria-label="返回"
              onPress={onBack && (() => onBack())}
              className="flex shrink-0 items-center justify-center text-center cursor-pointer"
              style={{ width: vars.size['44'], height: vars.size['44'] }}
            >
              <Icon name="Left 2" size={24} className="icon-primary" />
            </OptionalPressable>

            <span className="type-header-16 text-primary">{props.title}</span>

            <div className="flex shrink-0 items-center">
              <OptionalPressable
                aria-label="购物车"
                onPress={onCartPress && (() => onCartPress())}
                className="flex items-center justify-center text-center cursor-pointer"
                style={{ width: vars.size['44'], height: vars.size['44'] }}
              >
                <Icon name="Cart2" size={24} className="icon-primary" />
              </OptionalPressable>
              <OptionalPressable
                aria-label="搜索订单"
                onPress={onSearchPress && (() => onSearchPress())}
                className="flex items-center justify-center text-center cursor-pointer"
                style={{ width: vars.size['44'], height: vars.size['44'] }}
              >
                <Icon name="Search" size={24} className="icon-primary" />
              </OptionalPressable>
            </div>
          </div>

          <Tabs
            items={props.tabs}
            value={props.activeTab}
            aria-label="订单状态页签"
            onChange={
              onTabChange &&
              (({ key }) =>
                onTabChange({
                  key: key as 'all' | 'pending-pay' | 'pending-receive' | 'pending-review',
                }))
            }
          />
        </div>

        <div
          className="bg-card flex items-center justify-between"
          style={{
            paddingLeft: vars.space['12'],
            paddingRight: vars.space['12'],
            paddingTop: vars.space['10'],
            paddingBottom: vars.space['10'],
          }}
        >
          <span className="type-standard-14 text-primary">{props.frequentTitle}</span>
          <Button variant="primary" size="large" onPress={onFrequentPress && (() => onFrequentPress())}>
            {props.frequentActionText}
          </Button>
        </div>
      </div>
    )
  },
})

export default orderListHeaderBlock
