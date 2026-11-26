import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Badge, Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { searchHeaderDef } from './search-header.contract.js'

export const searchHeaderBlock = defineBlock({
  ...searchHeaderDef,
  render: (props, ctx) => {
    const onBack = ctx.handler('back')
    const onTabChange = ctx.handler('tabChange')
    const onCartPress = ctx.handler('cartPress')
    const onSearch = ctx.handler('search')
    const onInputPress = ctx.handler('inputPress')
    const onClear = ctx.handler('clear')
    const onLayoutToggle = ctx.handler('layoutToggle')

    if (props.mode === 'result') {
      const nextLayout = props.resultLayout === 'double-col' ? 'single-col' : 'double-col'
      return (
        <div
          className="bg-card flex flex-col"
          style={{ paddingTop: vars.statusBar.height }}
        >
          <div
            className="flex items-center"
            style={{
              height: vars.size['44'],
              paddingLeft: vars.space['3'],
              paddingRight: vars.space['3'],
              gap: vars.space['4'],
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

          <div
            className="bg-card flex flex-1 min-w-0 items-center"
            style={{
              height: vars.size['32'],
              borderRadius: vars.radius.full,
              border: `${vars.size['1']} solid ${vars.color.brand.default}`,
              paddingLeft: vars.space['9'],
              paddingRight: vars.space['9'],
              gap: vars.space['6'],
            }}
          >
            <Icon name="Search" size={16} className="icon-tertiary shrink-0" />

            {props.keyword ? (
              <OptionalPressable
                aria-label={`清除关键词 ${props.keyword}`}
                onPress={onClear && (() => onClear())}
                className="hit-area-min-y relative flex items-center text-center cursor-pointer shrink-0"
                style={{
                  backgroundColor: vars.color.text.tertiary,
                  color: vars.color.text.inverse,
                  borderRadius: vars.radius.full,
                  paddingLeft: vars.space['9'],
                  paddingRight: vars.space['6'],
                  paddingTop: vars.space['3'],
                  paddingBottom: vars.space['3'],
                  gap: vars.space['3'],
                }}
              >
                <span className="type-standard-12">{props.keyword}</span>
                <Icon name="Close" size={12} className="icon-inverse" />
              </OptionalPressable>
            ) : (
              <OptionalPressable
                onPress={onInputPress && (() => onInputPress())}
                className="hit-area-min-y relative flex flex-1 min-w-0 items-center text-left type-standard-14 text-tertiary cursor-pointer"
              >
                <span className="truncate">{props.placeholder}</span>
              </OptionalPressable>
            )}
          </div>

          <OptionalPressable
            aria-label="购物车"
            onPress={onCartPress && (() => onCartPress())}
            className="relative flex shrink-0 items-center justify-center text-center cursor-pointer"
            style={{ width: vars.size['44'], height: vars.size['44'] }}
          >
            <span className="relative inline-flex items-center justify-center">
              <Icon name="Cart2" size={24} className="icon-primary" />
              {props.cartBadge && <Badge {...props.cartBadge} size="small" />}
            </span>
          </OptionalPressable>

          <OptionalPressable
            aria-label={props.resultLayout === 'double-col' ? '切换为单列视图' : '切换为双列视图'}
            onPress={onLayoutToggle && (() => onLayoutToggle({ layout: nextLayout }))}
            className="flex shrink-0 items-center justify-center text-center cursor-pointer"
            style={{ width: vars.size['44'], height: vars.size['44'] }}
          >
            <Icon name={props.resultLayout === 'double-col' ? 'Category' : 'Category2'} size={24} className="icon-primary" />
          </OptionalPressable>
          </div>
        </div>
      )
    }

    const activeKeyword = props.keyword || props.placeholder
    return (
      <div className="bg-card flex flex-col" style={{ paddingTop: vars.statusBar.height }}>
        <div
          className="flex items-center"
          style={{
            height: vars.size['44'],
            paddingLeft: vars.space['3'],
            paddingRight: vars.space['3'],
            gap: vars.space['8'],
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

          <div className="flex flex-1 min-w-0 items-center" style={{ gap: vars.space['16'] }}>
            <OptionalPressable
              onPress={onTabChange && (() => onTabChange({ tab: 'goods' }))}
              className="flex flex-col items-center justify-center text-center cursor-pointer"
              style={{ height: vars.size['44'], gap: vars.space['3'] }}
            >
              <span className={props.activeTab === 'goods' ? 'type-header-16 text-primary' : 'type-standard-16 text-secondary'}>
                搜商品
              </span>
              <span
                aria-hidden="true"
                style={{
                  width: vars.size['16'],
                  height: vars.size['3'],
                  borderRadius: vars.radius.full,
                  backgroundColor: props.activeTab === 'goods' ? vars.color.brand.default : 'transparent',
                }}
              />
            </OptionalPressable>

            <OptionalPressable
              onPress={onTabChange && (() => onTabChange({ tab: 'ai' }))}
              className="flex items-center justify-center text-center cursor-pointer"
              style={{ height: vars.size['44'], gap: vars.space['4'] }}
            >
              <span className={props.activeTab === 'ai' ? 'type-header-16 text-primary' : 'type-standard-16 text-secondary'}>
                问AI
              </span>
              {props.aiBadgeText && (
                <span
                  className="type-standard-10 text-inverse"
                  style={{
                    backgroundColor: vars.color.status.info,
                    borderRadius: vars.radius['4'],
                    paddingLeft: vars.space['4'],
                    paddingRight: vars.space['4'],
                    paddingTop: vars.space['2'],
                    paddingBottom: vars.space['2'],
                  }}
                >
                  {props.aiBadgeText}
                </span>
              )}
            </OptionalPressable>
          </div>

          <OptionalPressable
            aria-label="购物车"
            onPress={onCartPress && (() => onCartPress())}
            className="relative flex shrink-0 items-center justify-center text-center cursor-pointer"
            style={{ width: vars.size['44'], height: vars.size['44'] }}
          >
            <span className="relative inline-flex items-center justify-center">
              <Icon name="Cart2" size={24} className="icon-primary" />
              {props.cartBadge && <Badge {...props.cartBadge} size="small" />}
            </span>
          </OptionalPressable>
        </div>

        <div
          style={{
            paddingLeft: vars.space['9'],
            paddingRight: vars.space['9'],
            paddingTop: vars.space['6'],
            paddingBottom: vars.space['8'],
          }}
        >
          <div
            className="bg-card flex items-center"
            style={{
              height: vars.size['32'],
              borderRadius: vars.radius.full,
              border: `${vars.size['1']} solid ${vars.color.brand.default}`,
              paddingLeft: vars.space['10'],
              paddingRight: vars.space['2'],
              gap: vars.space['6'],
            }}
          >
            <Icon name="Search" size={16} className="icon-tertiary shrink-0" />

            <OptionalPressable
              onPress={onInputPress && (() => onInputPress())}
              className="hit-area-min-y relative flex flex-1 min-w-0 items-center text-left cursor-pointer"
              style={{ height: vars.size['30'], gap: vars.space['6'] }}
            >
              {props.keyword ? (
                <span className="type-standard-14 text-primary truncate">{props.keyword}</span>
              ) : (
                <>
                  <span className="type-standard-14 text-tertiary truncate">{props.placeholder}</span>
                  {props.placeholderTag && (
                    <span
                      className="type-standard-11 text-brand bg-brand-subtle shrink-0"
                      style={{
                        borderRadius: vars.radius['4'],
                        paddingLeft: vars.space['4'],
                        paddingRight: vars.space['4'],
                        paddingTop: vars.space['1'],
                        paddingBottom: vars.space['1'],
                      }}
                    >
                      {props.placeholderTag}
                    </span>
                  )}
                </>
              )}
            </OptionalPressable>

            {props.keyword ? (
              <OptionalPressable
                aria-label="清空输入"
                onPress={onClear && (() => onClear())}
                className="hit-area-min-y relative flex shrink-0 items-center justify-center text-center cursor-pointer"
                style={{ width: vars.size['44'], height: vars.size['30'] }}
              >
                <Icon name="Close filled" size={16} className="icon-tertiary" />
              </OptionalPressable>
            ) : (
              props.showVoice && (
                <Icon name="Microphone" size={16} className="icon-secondary shrink-0" />
              )
            )}

            <OptionalPressable
              onPress={onSearch && (() => onSearch({ keyword: activeKeyword }))}
              className="hit-area-min-y relative flex shrink-0 items-center justify-center text-center type-header-12 text-inverse cursor-pointer"
              style={{
                background: vars.gradient.brand,
                borderRadius: vars.radius.full,
                height: vars.size['28'],
                paddingLeft: vars.space['14'],
                paddingRight: vars.space['14'],
              }}
            >
              搜索
            </OptionalPressable>
          </div>
        </div>
      </div>
    )
  },
})

export default searchHeaderBlock
