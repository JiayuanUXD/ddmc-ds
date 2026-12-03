import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Button, Tabs } from '@ddmc-ds/ui'
import { HeaderIconButton } from '../header-parts.js'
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
            <HeaderIconButton label="返回" icon="Left 2" onPress={onBack && (() => onBack())} />

            <span className="type-header-16 text-primary">{props.title}</span>

            <div className="flex shrink-0 items-center">
              <HeaderIconButton label="购物车" icon="Cart2" shrink={false} onPress={onCartPress && (() => onCartPress())} />
              <HeaderIconButton label="搜索订单" icon="Search" shrink={false} onPress={onSearchPress && (() => onSearchPress())} />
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
