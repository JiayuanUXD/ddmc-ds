import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable, Tag } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { checkoutAddressDeliveryDef } from './checkout-address-delivery.contract.js'

export const checkoutAddressDeliveryBlock = defineBlock({
  ...checkoutAddressDeliveryDef,
  render: (props, ctx) => {
    const onAddressPress = ctx.handler('addressPress')
    const onDeliveryTimePress = ctx.handler('deliveryTimePress')
    const hasAddress = Boolean(props.address)

    return (
      <div
        className="flex flex-col bg-card rounded-card"
        style={{
          marginLeft: vars.space['9'],
          marginRight: vars.space['9'],
          marginTop: vars.space['8'],
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
          paddingTop: vars.space['10'],
          paddingBottom: vars.space['10'],
          gap: vars.space['10'],
        }}
      >
        {/* 地址区域 */}
        {/* 接手 T4（触控探针遍历全部变体后发现）：未填地址（empty-address）时这一行只有 24 高、原来没有扩热区。
            加 hit-area-min-y 纵向扩到 44（有地址时行高本来就超过 44，不受影响）。text-left：整行，文字靠左（交接 §5.5）。 */}
        <OptionalPressable
          aria-label="选择收货地址"
          onPress={onAddressPress}
          className="hit-area-min-y relative flex items-center justify-between text-left"
        >
          {hasAddress ? (
            <div className="flex-1 min-w-0 flex flex-col" style={{ gap: vars.space['4'] }}>
              <div className="flex items-center" style={{ gap: vars.space['6'] }}>
                {props.tag && (
                  <Tag variant="solid" color="green" size="18">
                    {props.tag}
                  </Tag>
                )}
                <span className="type-header-16 text-primary">{props.address}</span>
              </div>
              <div className="flex items-center" style={{ gap: vars.space['8'] }}>
                <span className="type-standard-12 text-secondary">{props.name}</span>
                <span className="type-standard-12 text-tertiary">{props.phone}</span>
              </div>
            </div>
          ) : (
            <div className="flex items-center" style={{ gap: vars.space['6'] }}>
              <Icon name="Location" size={24} className="text-brand" />
              <span className="type-header-16 text-brand">点击添加收货地址</span>
            </div>
          )}
          <Icon name="Right" size={16} className="text-tertiary shrink-0" />
        </OptionalPressable>

        {/* 分隔线 */}
        <div className="border-b border-subtle" />

        {/* 配送时段选择 */}
        <OptionalPressable
          aria-label="选择配送时段"
          onPress={onDeliveryTimePress}
          className="hit-area-min relative flex items-center justify-between text-left"
        >
          <div className="flex items-center" style={{ gap: vars.space['6'] }}>
            <span className="type-standard-14 text-secondary">{props.deliveryType}</span>
            <span className="type-header-14 text-brand">{props.deliveryTime}</span>
          </div>
          <Icon name="Right" size={16} className="text-tertiary shrink-0" />
        </OptionalPressable>
      </div>
    )
  },
})

export default checkoutAddressDeliveryBlock
