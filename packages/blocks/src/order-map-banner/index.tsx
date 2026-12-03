import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { orderMapBannerDef } from './order-map-banner.contract.js'

export const orderMapBannerBlock = defineBlock({
  ...orderMapBannerDef,
  render: (props, ctx) => {
    const onLocatePress = ctx.handler('locatePress')

    return (
      <div
        className="relative flex flex-col justify-between overflow-hidden bg-brand-subtle"
        style={{
          minHeight: vars.dialog.descriptionMaxHeight,
          padding: vars.space['16'],
          gap: vars.space['16'],
        }}
      >
        <div className="flex items-start justify-end">
          <div
            className="bg-card flex items-center"
            style={{
              borderRadius: vars.radius.full,
              paddingLeft: vars.space['10'],
              paddingRight: vars.space['10'],
              paddingTop: vars.space['6'],
              paddingBottom: vars.space['6'],
              gap: vars.space['6'],
            }}
          >
            <Icon name="Location" size={16} className="icon-brand" />
            <span className="type-header-12 text-primary">{props.stationLabel}</span>
          </div>
        </div>

        <div className="flex flex-col items-center" style={{ gap: vars.space['6'] }}>
          <div
            className="flex flex-col items-center"
            style={{
              backgroundColor: vars.color.bg.mask,
              borderRadius: vars.radius.card,
              paddingLeft: vars.space['14'],
              paddingRight: vars.space['14'],
              paddingTop: vars.space['8'],
              paddingBottom: vars.space['8'],
              gap: vars.space['2'],
            }}
          >
            <span className="type-header-14 text-inverse">{props.distanceText}</span>
            <span className="type-standard-12 text-brand">{props.etaText}</span>
          </div>

          <span
            className="flex items-center justify-center bg-brand"
            style={{
              width: vars.size['36'],
              height: vars.size['36'],
              borderRadius: vars.radius.full,
              boxShadow: `inset 0 0 0 ${vars.size['2']} ${vars.color.bg.card}`,
            }}
          >
            <Icon name="Location" size={16} className="icon-inverse" />
          </span>
        </div>

        <div className="flex items-end justify-between" style={{ gap: vars.space['8'] }}>
          <div
            className="bg-card flex items-center"
            style={{
              borderRadius: vars.radius['8'],
              paddingLeft: vars.space['10'],
              paddingRight: vars.space['10'],
              paddingTop: vars.space['6'],
              paddingBottom: vars.space['6'],
              gap: vars.space['6'],
            }}
          >
            <Icon name="Location" size={12} className="icon-secondary" />
            <span className="type-standard-12 text-primary">{props.destinationLabel}</span>
          </div>

          <OptionalPressable
            aria-label="重新定位"
            onPress={onLocatePress && (() => onLocatePress())}
            className="bg-card flex shrink-0 items-center justify-center text-center cursor-pointer"
            style={{
              width: vars.size['44'],
              height: vars.size['44'],
              borderRadius: vars.radius.card,
            }}
          >
            <Icon name="Location" size={16} className="icon-primary" />
          </OptionalPressable>
        </div>
      </div>
    )
  },
})

export default orderMapBannerBlock
