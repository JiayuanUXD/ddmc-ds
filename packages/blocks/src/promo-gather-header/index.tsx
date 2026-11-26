import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Badge, Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { promoGatherHeaderDef } from './promo-gather-header.contract.js'

const SORTS = [
  { key: 'default' as const, label: '综合' },
  { key: 'price' as const, label: '价格区间' },
  { key: 'delivery' as const, label: '配送时效' },
]

export const promoGatherHeaderBlock = defineBlock({
  ...promoGatherHeaderDef,
  render: (props, ctx) => {
    const onBack = ctx.handler('back')
    const onSearchPress = ctx.handler('searchPress')
    const onCartPress = ctx.handler('cartPress')
    const onCategorySelect = ctx.handler('categorySelect')
    const onExpandToggle = ctx.handler('expandToggle')
    const onSortChange = ctx.handler('sortChange')

    return (
      <div className="flex flex-col bg-page">
        <div className="bg-card flex flex-col" style={{ paddingTop: vars.statusBar.height }}>
          <div
            className="flex items-center"
            style={{
              height: vars.size['44'],
              paddingLeft: vars.space['3'],
              paddingRight: vars.space['3'],
              gap: vars.space['6'],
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
              paddingLeft: vars.space['12'],
              paddingRight: vars.space['12'],
              paddingTop: vars.space['6'],
              paddingBottom: vars.space['8'],
            }}
          >
            <div
              className="flex items-center"
              style={{
                backgroundColor: vars.color.status.errorSubtle,
                borderRadius: vars.radius['8'],
                paddingLeft: vars.space['10'],
                paddingRight: vars.space['10'],
                paddingTop: vars.space['8'],
                paddingBottom: vars.space['8'],
                gap: vars.space['8'],
              }}
            >
              <span
                className="shrink-0 type-header-11 text-inverse"
                style={{
                  backgroundColor: vars.color.status.error,
                  borderRadius: vars.radius['3'],
                  paddingLeft: vars.space['5'],
                  paddingRight: vars.space['5'],
                  paddingTop: vars.space['1'],
                  paddingBottom: vars.space['1'],
                }}
              >
                {props.promoTag}
              </span>
              <span className="type-standard-14 text-primary truncate">{props.promoText}</span>
            </div>
          </div>
        </div>

        {props.categoriesExpanded ? (
          <div
            className="bg-card flex flex-col"
            style={{
              borderBottomLeftRadius: vars.radius.card,
              borderBottomRightRadius: vars.radius.card,
              paddingLeft: vars.space['12'],
              paddingRight: vars.space['12'],
              paddingBottom: vars.space['14'],
              gap: vars.space['8'],
              boxShadow: vars.shadow.level2,
            }}
          >
            <div className="flex items-center justify-between" style={{ height: vars.size['44'] }}>
              <span className="type-header-14 text-primary">全部分类</span>
              <OptionalPressable
                aria-label="收起全部分类"
                onPress={onExpandToggle && (() => onExpandToggle())}
                className="flex items-center justify-center text-center cursor-pointer"
                style={{ width: vars.size['44'], height: vars.size['44'] }}
              >
                <Icon name="Close" size={16} className="icon-secondary" />
              </OptionalPressable>
            </div>

            <div className="grid grid-cols-3" style={{ gap: vars.space['8'] }}>
              {props.categories.map((cat) => {
                const active = cat.id === props.activeCategoryId
                return (
                  <OptionalPressable
                    key={cat.id}
                    onPress={onCategorySelect && (() => onCategorySelect({ id: cat.id }))}
                    className={`flex items-center justify-center text-center cursor-pointer ${
                      active ? 'bg-brand-subtle text-brand type-header-12' : 'bg-page text-primary type-standard-12'
                    }`}
                    style={{
                      minHeight: vars.size['44'],
                      borderRadius: vars.radius['8'],
                      paddingLeft: vars.space['8'],
                      paddingRight: vars.space['8'],
                    }}
                  >
                    <span className="truncate">{cat.label}</span>
                  </OptionalPressable>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="bg-card flex flex-col" style={{ paddingBottom: vars.space['8'] }}>
            <div className="flex items-center" style={{ paddingLeft: vars.space['12'] }}>
              <div
                className="flex flex-1 min-w-0 items-center overflow-x-auto"
                style={{ gap: vars.space['16'], scrollbarWidth: 'none' }}
              >
                {props.categories.map((cat) => {
                  const active = cat.id === props.activeCategoryId
                  return (
                    <OptionalPressable
                      key={cat.id}
                      onPress={onCategorySelect && (() => onCategorySelect({ id: cat.id }))}
                      className={`flex shrink-0 items-center justify-center text-center cursor-pointer ${
                        active ? 'type-header-14 text-brand' : 'type-standard-14 text-primary'
                      }`}
                      style={{ minWidth: vars.size['44'], height: vars.size['44'] }}
                    >
                      {cat.label}
                    </OptionalPressable>
                  )
                })}
              </div>

              <OptionalPressable
                aria-label="展开全部分类"
                onPress={onExpandToggle && (() => onExpandToggle())}
                className="flex shrink-0 items-center justify-center text-center cursor-pointer"
                style={{ width: vars.size['44'], height: vars.size['44'] }}
              >
                <Icon name="Category2" size={16} className="icon-primary" />
              </OptionalPressable>
            </div>

            <div
              className="grid grid-cols-3"
              style={{
                paddingLeft: vars.space['12'],
                paddingRight: vars.space['12'],
                gap: vars.space['8'],
              }}
            >
              {SORTS.map((item) => {
                const active = item.key === props.activeSort
                return (
                  <OptionalPressable
                    key={item.key}
                    onPress={onSortChange && (() => onSortChange({ sort: item.key }))}
                    className={`hit-area-min-y relative flex items-center justify-center text-center cursor-pointer ${
                      active ? 'bg-brand-subtle text-brand type-header-12' : 'bg-page text-secondary type-standard-12'
                    }`}
                    style={{
                      height: vars.size['28'],
                      borderRadius: vars.radius['6'],
                      gap: vars.space['4'],
                    }}
                  >
                    <span>{item.label}</span>
                    <Icon name="Down 2" size={12} />
                  </OptionalPressable>
                )
              })}
            </div>
          </div>
        )}
      </div>
    )
  },
})

export default promoGatherHeaderBlock
