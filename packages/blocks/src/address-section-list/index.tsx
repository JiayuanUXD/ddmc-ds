import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { addressSectionListDef } from './address-section-list.contract.js'

const dividerLine = `${vars.size['0-5']} solid ${vars.color.border.divider}`

function tagStyle(tone: 'brand-solid' | 'warning-subtle' | 'brand-subtle' | 'neutral' | 'outline'): React.CSSProperties {
  if (tone === 'brand-solid') {
    return {
      backgroundColor: vars.color.brand.default,
      color: vars.color.text.inverse,
    }
  }
  if (tone === 'warning-subtle') {
    return {
      backgroundColor: vars.color.status.warningSubtle,
      color: vars.color.status.warning,
    }
  }
  if (tone === 'brand-subtle') {
    return {
      backgroundColor: vars.color.bg.brandSubtle,
      color: vars.color.brand.default,
    }
  }
  if (tone === 'outline') {
    return {
      backgroundColor: vars.color.bg.card,
      color: vars.color.text.tertiary,
      border: `${vars.size['0-5']} solid ${vars.color.border.divider}`,
    }
  }
  return {
    backgroundColor: vars.color.bg.page,
    color: vars.color.text.tertiary,
  }
}

export const addressSectionListBlock = defineBlock({
  ...addressSectionListDef,
  render: (props, ctx) => {
    const onSelect = ctx.handler('select')
    const onManagePress = ctx.handler('managePress')
    const onRelocatePress = ctx.handler('relocatePress')

    return (
      <div
        className="bg-page flex flex-col"
        style={{
          padding: vars.space['9'],
          paddingBottom: vars.space['16'],
          gap: vars.space['12'],
        }}
      >
        {/* 我的收货地址 */}
        {props.savedAddresses.length > 0 && (
          <section className="flex flex-col" style={{ gap: vars.space['8'] }}>
            <div className="flex items-center justify-between" style={{ paddingLeft: vars.space['6'], paddingRight: vars.space['6'] }}>
              <span className="type-standard-12 text-tertiary">{props.mySectionTitle}</span>
              <OptionalPressable
                onPress={onManagePress && (() => onManagePress())}
                className="hit-area-min-s relative flex items-center text-center cursor-pointer type-standard-12 text-brand"
                style={{ gap: vars.space['3'] }}
              >
                <Icon name="Edit 1" size={16} className="icon-brand" />
                <span>{props.manageText}</span>
              </OptionalPressable>
            </div>

            <div
              className="bg-card flex flex-col overflow-hidden"
              style={{
                borderRadius: vars.radius.card,
                paddingLeft: vars.space['12'],
                paddingRight: vars.space['12'],
              }}
            >
              {props.savedAddresses.map((addr, idx) => {
                const selected = !addr.disabled && props.selectedId === addr.id
                const showDivider = idx + 1 < props.savedAddresses.length
                return (
                  <OptionalPressable
                    key={addr.id}
                    onPress={!addr.disabled && onSelect ? () => onSelect({ id: addr.id }) : undefined}
                    className={`flex w-full items-center text-left ${addr.disabled ? '' : 'cursor-pointer'}`}
                    style={{
                      paddingTop: vars.space['12'],
                      paddingBottom: vars.space['12'],
                      gap: vars.space['12'],
                      borderBottom: showDivider ? dividerLine : undefined,
                    }}
                  >
                    <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['6'] }}>
                      <div className="flex flex-wrap items-center" style={{ gap: vars.space['4'] }}>
                        {addr.tags.map((tag) => (
                          <span
                            key={tag.text}
                            className="type-standard-10 shrink-0"
                            style={{
                              ...tagStyle(tag.tone),
                              borderRadius: vars.radius['3'],
                              paddingLeft: vars.space['5'],
                              paddingRight: vars.space['5'],
                              paddingTop: vars.space['2'],
                              paddingBottom: vars.space['2'],
                            }}
                          >
                            {tag.text}
                          </span>
                        ))}
                        <span className={`type-header-14 ${addr.disabled ? 'text-disabled' : 'text-primary'}`}>
                          {addr.title}
                        </span>
                      </div>
                      <span className={`type-standard-12 ${addr.disabled ? 'text-disabled' : 'text-primary'}`}>{addr.detail}</span>
                      <span className={`type-standard-12 ${addr.disabled ? 'text-disabled' : 'text-tertiary'}`}>{addr.contact}</span>
                    </div>

                    <div className="shrink-0 flex items-center justify-center">
                      {selected ? (
                        <Icon name="circle-Check" size={24} className="icon-brand" />
                      ) : (
                        <span
                          aria-hidden="true"
                          style={{
                            width: vars.size['18'],
                            height: vars.size['18'],
                            borderRadius: vars.radius.full,
                            backgroundColor: addr.disabled ? vars.color.bg.page : 'transparent',
                            border: `${vars.size['1']} solid ${vars.color.border.divider}`,
                          }}
                        />
                      )}
                    </div>
                  </OptionalPressable>
                )
              })}
            </div>
          </section>
        )}

        {/* 当前地址 */}
        {props.currentAddress && (
          <section className="flex flex-col" style={{ gap: vars.space['8'] }}>
            <span className="type-standard-12 text-tertiary" style={{ paddingLeft: vars.space['6'] }}>
              {props.currentSectionTitle}
            </span>
            <div
              className="bg-card flex flex-col"
              style={{
                borderRadius: vars.radius.card,
                padding: vars.space['12'],
                gap: vars.space['6'],
              }}
            >
              <div className="flex items-center justify-between" style={{ gap: vars.space['8'] }}>
                <OptionalPressable
                  onPress={onSelect && (() => onSelect({ id: props.currentAddress!.id }))}
                  className="hit-area-min-y relative flex flex-1 min-w-0 items-center text-left type-header-14 text-primary cursor-pointer"
                >
                  <span className="truncate">{props.currentAddress.title}</span>
                </OptionalPressable>
                <OptionalPressable
                  onPress={onRelocatePress && (() => onRelocatePress())}
                  className="hit-area-min-s relative flex shrink-0 items-center text-center cursor-pointer type-standard-12 text-brand"
                  style={{ gap: vars.space['4'] }}
                >
                  <Icon name="locate" size={16} className="icon-brand" />
                  <span>{props.relocateText}</span>
                </OptionalPressable>
              </div>
              <span className="type-standard-12 text-tertiary">{props.currentAddress.subtitle}</span>
            </div>
          </section>
        )}

        {/* 附近地址 */}
        {props.nearbyAddresses.length > 0 && (
          <section className="flex flex-col" style={{ gap: vars.space['8'] }}>
            <span className="type-standard-12 text-tertiary" style={{ paddingLeft: vars.space['6'] }}>
              {props.nearbySectionTitle}
            </span>
            <div
              className="bg-card flex flex-col overflow-hidden"
              style={{
                borderRadius: vars.radius.card,
                paddingLeft: vars.space['12'],
                paddingRight: vars.space['12'],
              }}
            >
              {props.nearbyAddresses.map((poi, idx) => {
                const showDivider = idx + 1 < props.nearbyAddresses.length
                return (
                <OptionalPressable
                  key={poi.id}
                  onPress={!poi.disabled && onSelect ? () => onSelect({ id: poi.id }) : undefined}
                  className={`flex w-full flex-col text-left ${poi.disabled ? '' : 'cursor-pointer'}`}
                  style={{
                    paddingTop: vars.space['12'],
                    paddingBottom: vars.space['12'],
                    gap: vars.space['6'],
                    borderBottom: showDivider ? dividerLine : undefined,
                  }}
                >
                  <div className="flex items-center" style={{ gap: vars.space['6'] }}>
                    {poi.disabledTag && (
                      <span
                        className="type-standard-10 shrink-0"
                        style={{
                          ...tagStyle('outline'),
                          borderRadius: vars.radius['3'],
                          paddingLeft: vars.space['5'],
                          paddingRight: vars.space['5'],
                          paddingTop: vars.space['2'],
                          paddingBottom: vars.space['2'],
                        }}
                      >
                        {poi.disabledTag}
                      </span>
                    )}
                    <span className={`type-header-14 ${poi.disabled ? 'text-disabled' : 'text-primary'}`}>{poi.title}</span>
                  </div>
                  <span className={`type-standard-12 ${poi.disabled ? 'text-disabled' : 'text-tertiary'}`}>{poi.subtitle}</span>
                </OptionalPressable>
                )
              })}
            </div>
          </section>
        )}
      </div>
    )
  },
})

export default addressSectionListBlock
