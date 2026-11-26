import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { ProductCard } from '@ddmc-ds/biz'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { searchResultListDef } from './search-result-list.contract.js'

const SORT_OPTIONS = [
  { key: 'default', label: '综合' },
  { key: 'sales', label: '销量' },
  { key: 'price', label: '价格' },
] as const

export const searchResultListBlock = defineBlock({
  ...searchResultListDef,
  render: (props, ctx) => {
    const onSortChange = ctx.handler('sortChange')
    const onBrandSelect = ctx.handler('brandSelect')
    const onPromoFilterPress = ctx.handler('promoFilterPress')
    const onCardPress = ctx.handler('cardPress')
    const onAdd = ctx.handler('add')
    const onRankPress = ctx.handler('rankPress')

    const leftProducts = props.products.filter((_, idx) => idx % 2 === 0)
    const rightProducts = props.products.filter((_, idx) => idx % 2 === 1)

    return (
      <div className="flex flex-col">
        {/* 筛选头：白底 */}
        <div className="bg-card flex flex-col" style={{ paddingBottom: vars.space['9'] }}>
          <div className="flex items-center" style={{ height: vars.size['36'] }}>
            {SORT_OPTIONS.map((opt) => {
              const active = props.activeSort === opt.key
              return (
                <OptionalPressable
                  key={opt.key}
                  onPress={onSortChange && (() => onSortChange({ sort: opt.key }))}
                  className="hit-area-min-y relative flex flex-1 items-center justify-center text-center cursor-pointer"
                  style={{ gap: vars.space['3'] }}
                >
                  <span className={active ? 'type-header-14 text-brand' : 'type-standard-14 text-secondary'}>{opt.label}</span>
                  {opt.key === 'price' && <Icon name="Sorter" size={12} className="icon-tertiary" />}
                </OptionalPressable>
              )
            })}
          </div>

          {props.brands.length > 0 && (
            <div
              className="flex overflow-x-auto"
              style={{
                paddingLeft: vars.space['9'],
                paddingRight: vars.space['9'],
                paddingTop: vars.space['6'],
                paddingBottom: vars.space['9'],
                gap: vars.space['8'],
              }}
            >
              {props.brands.map((brand) => {
                const selected = props.selectedBrandId === brand.id
                return (
                  <OptionalPressable
                    key={brand.id}
                    onPress={onBrandSelect && (() => onBrandSelect({ id: brand.id }))}
                    className="relative flex shrink-0 flex-col items-center text-center cursor-pointer bg-card overflow-hidden"
                    style={{
                      width: vars.size['72'],
                      borderRadius: vars.radius['6'],
                      padding: vars.space['4'],
                      gap: vars.space['4'],
                      border: `${vars.size['1']} solid ${selected ? vars.color.brand.default : vars.color.border.subtle}`,
                    }}
                  >
                    {brand.badgeText && (
                      <span
                        className="absolute top-0 left-0 type-standard-9 text-inverse"
                        style={{
                          backgroundColor: brand.badgeTone === 'warning' ? vars.color.status.warning : vars.color.status.error,
                          borderBottomRightRadius: vars.radius['6'],
                          paddingLeft: vars.space['4'],
                          paddingRight: vars.space['4'],
                          paddingTop: vars.space['1'],
                          paddingBottom: vars.space['1'],
                        }}
                      >
                        {brand.badgeText}
                      </span>
                    )}
                    <div
                      className="overflow-hidden bg-page"
                      style={{
                        width: vars.size['44'],
                        height: vars.size['44'],
                        borderRadius: vars.radius['6'],
                      }}
                    >
                      <img src={brand.image} alt={brand.label} className="block w-full h-full object-cover" />
                    </div>
                    <span className={`type-standard-11 truncate w-full text-center ${selected ? 'text-brand' : 'text-secondary'}`}>
                      {brand.label}
                    </span>
                  </OptionalPressable>
                )
              })}
            </div>
          )}

          <div style={{ paddingLeft: vars.space['9'], paddingRight: vars.space['9'] }}>
            <OptionalPressable
              onPress={onPromoFilterPress && (() => onPromoFilterPress())}
              className="hit-area-min-y relative flex w-full items-center justify-center text-center cursor-pointer type-standard-12 text-secondary"
              style={{
                height: vars.size['28'],
                borderRadius: vars.radius.full,
                backgroundColor: vars.color.status.errorSubtle,
                border: props.promoActive ? `${vars.size['1']} solid ${vars.color.status.errorBorder}` : undefined,
                gap: vars.space['3'],
              }}
            >
              <span>{props.promoPrefix}</span>
              <span className="text-price">{props.promoHighlight}</span>
              <span>{props.promoSuffix}</span>
            </OptionalPressable>
          </div>
        </div>

        {/* 商品列表 */}
        {props.layout === 'double-col' ? (
          <div
            className="bg-page flex items-start"
            style={{
              padding: vars.space['9'],
              paddingBottom: vars.space['16'],
              gap: vars.space['9'],
            }}
          >
            <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['9'] }}>
              {leftProducts.map((item, idx) => (
                <React.Fragment key={item.id}>
                  <ProductCard
                    layout="double-col"
                    image={item.image}
                    title={item.title}
                    price={item.price}
                    unit={item.unit}
                    originPrice={item.originPrice}
                    benefitPoint={item.benefitPoint}
                    mktTags={item.mktTags}
                    orderCount={item.orderCount}
                    rankBanner={item.rankBanner}
                    titleTags={item.titleTags}
                    star={item.star}
                    outOfStock={item.outOfStock}
                    onPress={onCardPress && (() => onCardPress({ id: item.id }))}
                    onCartPress={onAdd && (() => onAdd({ id: item.id }))}
                  />
                  {idx === 0 && props.rankCard && (
                    <OptionalPressable
                      onPress={onRankPress && (() => onRankPress())}
                      className="flex w-full flex-col items-center text-center overflow-hidden cursor-pointer"
                      style={{
                        borderRadius: vars.radius.card,
                        backgroundColor: vars.color.status.warningSubtle,
                        padding: vars.space['12'],
                        gap: vars.space['8'],
                      }}
                    >
                      <span
                        className="type-standard-11 text-inverse"
                        style={{
                          backgroundColor: vars.color.member.gold,
                          borderRadius: vars.radius['4'],
                          paddingLeft: vars.space['6'],
                          paddingRight: vars.space['6'],
                          paddingTop: vars.space['2'],
                          paddingBottom: vars.space['2'],
                        }}
                      >
                        {props.rankCard.badge}
                      </span>
                      <span className="type-header-18 text-primary">{props.rankCard.title}</span>
                      {props.rankCard.subtitle && (
                        <span className="type-standard-12 text-secondary">{props.rankCard.subtitle}</span>
                      )}
                      {props.rankCard.images[0] && (
                        <div
                          className="w-full overflow-hidden bg-card"
                          style={{ borderRadius: vars.radius['9'], padding: vars.space['8'] }}
                        >
                          <img src={props.rankCard.images[0]} alt={props.rankCard.title} className="block w-full aspect-square object-contain" />
                        </div>
                      )}
                    </OptionalPressable>
                  )}
                </React.Fragment>
              ))}
            </div>

            <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['9'] }}>
              {rightProducts.map((item) => (
                <ProductCard
                  key={item.id}
                  layout="double-col"
                  image={item.image}
                  title={item.title}
                  price={item.price}
                  unit={item.unit}
                  originPrice={item.originPrice}
                  benefitPoint={item.benefitPoint}
                  mktTags={item.mktTags}
                  orderCount={item.orderCount}
                  rankBanner={item.rankBanner}
                  titleTags={item.titleTags}
                  star={item.star}
                  outOfStock={item.outOfStock}
                  onPress={onCardPress && (() => onCardPress({ id: item.id }))}
                  onCartPress={onAdd && (() => onAdd({ id: item.id }))}
                />
              ))}
            </div>
          </div>
        ) : (
          <div
            className="bg-card flex flex-col"
            style={{
              paddingLeft: vars.space['9'],
              paddingRight: vars.space['9'],
              paddingBottom: vars.space['16'],
              gap: vars.space['9'],
            }}
          >
            {props.products.map((item, idx) => (
              <React.Fragment key={item.id}>
                <ProductCard
                  layout="single-col"
                  image={item.image}
                  title={item.title}
                  price={item.price}
                  unit={item.unit}
                  originPrice={item.originPrice}
                  benefitPoint={item.benefitPoint}
                  mktTags={item.mktTags}
                  orderCount={item.orderCount}
                  rankBanner={item.rankBanner}
                  titleTags={item.titleTags}
                  star={item.star}
                  outOfStock={item.outOfStock}
                  onPress={onCardPress && (() => onCardPress({ id: item.id }))}
                  onCartPress={onAdd && (() => onAdd({ id: item.id }))}
                />
                {idx === 1 && props.rankCard && (
                  <OptionalPressable
                    onPress={onRankPress && (() => onRankPress())}
                    className="flex w-full items-center text-left overflow-hidden cursor-pointer"
                    style={{
                      borderRadius: vars.radius.card,
                      backgroundColor: vars.color.status.warningSubtle,
                      padding: vars.space['12'],
                      gap: vars.space['9'],
                    }}
                  >
                    <div className="flex flex-col items-start shrink-0" style={{ gap: vars.space['6'] }}>
                      <span
                        className="type-standard-10 text-inverse"
                        style={{
                          backgroundColor: vars.color.member.gold,
                          borderRadius: vars.radius['4'],
                          paddingLeft: vars.space['6'],
                          paddingRight: vars.space['6'],
                          paddingTop: vars.space['2'],
                          paddingBottom: vars.space['2'],
                        }}
                      >
                        {props.rankCard.badge}
                      </span>
                      <span className="type-header-16 text-primary">{props.rankCard.title}</span>
                      <span
                        className="type-standard-11 text-inverse"
                        style={{
                          backgroundColor: vars.color.member.gold,
                          borderRadius: vars.radius['4'],
                          paddingLeft: vars.space['9'],
                          paddingRight: vars.space['9'],
                          paddingTop: vars.space['3'],
                          paddingBottom: vars.space['3'],
                        }}
                      >
                        {props.rankCard.ctaText}
                      </span>
                    </div>
                    <div className="flex flex-1 min-w-0 items-center justify-end" style={{ gap: vars.space['6'] }}>
                      {props.rankCard.images.slice(0, 3).map((img, i) => (
                        <div
                          key={`${img}-${i}`}
                          className="bg-card overflow-hidden shrink-0"
                          style={{
                            width: vars.size['72'],
                            height: vars.size['72'],
                            borderRadius: vars.radius['6'],
                            padding: vars.space['4'],
                          }}
                        >
                          <img src={img} alt={`${props.rankCard?.title} ${i + 1}`} className="block w-full h-full object-contain" />
                        </div>
                      ))}
                    </div>
                  </OptionalPressable>
                )}
              </React.Fragment>
            ))}
          </div>
        )}
      </div>
    )
  },
})

export default searchResultListBlock
