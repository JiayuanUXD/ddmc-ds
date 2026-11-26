import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { addressHeaderDef } from './address-header.contract.js'

export const addressHeaderBlock = defineBlock({
  ...addressHeaderDef,
  render: (props, ctx) => {
    const onBack = ctx.handler('back')
    const onAddPress = ctx.handler('addPress')
    const onCityPress = ctx.handler('cityPress')
    const onSearchPress = ctx.handler('searchPress')

    return (
      <div className="bg-card flex flex-col" style={{ paddingTop: vars.statusBar.height }}>
        <div
          className="flex items-center justify-between"
          style={{
            height: vars.size['44'],
            paddingLeft: vars.space['9'],
            paddingRight: vars.space['12'],
          }}
        >
          <OptionalPressable
            aria-label="返回"
            onPress={onBack && (() => onBack())}
            className="hit-area-min-e relative flex shrink-0 items-center justify-center text-center cursor-pointer"
          >
            <Icon name="Left 2" size={24} className="icon-primary" />
          </OptionalPressable>

          <span className="type-header-16 text-primary">{props.title}</span>

          <OptionalPressable
            onPress={onAddPress && (() => onAddPress())}
            className="hit-area-min-s relative flex shrink-0 items-center justify-center text-center type-standard-14 text-brand cursor-pointer"
          >
            {props.addText}
          </OptionalPressable>
        </div>

        <div
          className="flex items-center"
          style={{
            paddingLeft: vars.space['12'],
            paddingRight: vars.space['12'],
            paddingTop: vars.space['6'],
            paddingBottom: vars.space['10'],
            gap: vars.space['9'],
          }}
        >
          <OptionalPressable
            onPress={onCityPress && (() => onCityPress())}
            className="hit-area-min-y relative flex shrink-0 items-center text-center cursor-pointer type-standard-14 text-primary"
            style={{ gap: vars.space['3'] }}
          >
            <span>{props.city}</span>
            <Icon name="TriangleDown" size={12} className="icon-primary" />
          </OptionalPressable>

          <OptionalPressable
            onPress={onSearchPress && (() => onSearchPress())}
            className="hit-area-min-y relative bg-page flex flex-1 min-w-0 items-center text-left cursor-pointer"
            style={{
              height: vars.size['32'],
              borderRadius: vars.radius.full,
              paddingLeft: vars.space['12'],
              paddingRight: vars.space['12'],
              gap: vars.space['6'],
            }}
          >
            <Icon name="Search" size={16} className="icon-tertiary shrink-0" />
            <span className="type-standard-14 text-tertiary truncate">{props.searchPlaceholder}</span>
          </OptionalPressable>
        </div>
      </div>
    )
  },
})

export default addressHeaderBlock
