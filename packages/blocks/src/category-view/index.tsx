import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable, Tabs } from '@ddmc-ds/ui'
import { ProductCard } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { categoryViewDef } from './category-view.contract.js'

export const categoryViewBlock = defineBlock({
  ...categoryViewDef,
  render: (props, ctx) => {
    const onSubCategoryChange = ctx.handler('subCategoryChange')
    const onSubTagChange = ctx.handler('subTagChange')
    const onSortChange = ctx.handler('sortChange')
    const onProductPress = ctx.handler('productPress')
    const onCartAdd = ctx.handler('cartAdd')

    return (
      <div className="flex-1 flex overflow-hidden bg-card">
        {/* 左侧二级分类竖排导航 */}
        <div className="shrink-0 flex flex-col overflow-y-auto bg-page">
          <Tabs
            orientation="vertical"
            items={props.subCategories.map((sub) => ({ key: sub.id, label: sub.name }))}
            value={props.activeSubCategoryId}
            onChange={
              onSubCategoryChange &&
              (({ key }) => {
                const sub = props.subCategories.find((s) => s.id === key)
                if (sub) onSubCategoryChange({ id: sub.id, name: sub.name })
              })
            }
            aria-label="二级分类"
          />
        </div>

        {/* 右侧主内容流 */}
        <div className="flex-1 flex flex-col overflow-hidden bg-card">
          {/* 三级分类筛选胶囊与排序栏 */}
          <div
            className="shrink-0 flex flex-col border-b border-subtle"
            style={{
              paddingTop: vars.space['2'],
              paddingBottom: vars.space['2'],
              paddingLeft: vars.space['9'],
              paddingRight: vars.space['9'],
              gap: vars.space['2'],
            }}
          >
            {/* 三级类目标签胶囊 */}
            {props.subTags.length > 0 && (
              <div
                className="flex items-center overflow-x-auto"
                style={{ scrollbarWidth: 'none', gap: vars.space['2'] }}
              >
                {props.subTags.map((tag) => {
                  const isActive = tag === props.activeSubTag
                  return (
                    <OptionalPressable
                      key={tag}
                      onPress={onSubTagChange && (() => onSubTagChange({ tag }))}
                      className="hit-area-min-y shrink-0 flex items-center justify-center cursor-pointer rounded-2"
                      style={{
                        position: 'relative',
                        height: vars.size['24'],
                        paddingLeft: vars.space['8'],
                        paddingRight: vars.space['8'],
                        backgroundColor: isActive ? vars.color.bg.brandSubtle : vars.color.bg.page,
                        color: isActive ? vars.color.text.brand : vars.color.text.primary,
                      }}
                    >
                      <span className="type-standard-11 whitespace-nowrap">{tag}</span>
                    </OptionalPressable>
                  )
                })}
              </div>
            )}

            {/* 排序栏 */}
            <div className="flex items-center justify-between" style={{ height: vars.size['24'] }}>
              <div className="flex items-center" style={{ gap: vars.space['16'] }}>
                {(
                  [
                    { key: 'default', label: '综合' },
                    { key: 'sales', label: '销量' },
                    { key: 'price', label: '价格' },
                  ] as const
                ).map((sortItem) => {
                  const isSortActive = props.sort === sortItem.key
                  return (
                    <OptionalPressable
                      key={sortItem.key}
                      onPress={onSortChange && (() => onSortChange({ sort: sortItem.key }))}
                      className="hit-area-min-y cursor-pointer bg-transparent p-0"
                      style={{ position: 'relative' }}
                    >
                      <span
                        className={
                          isSortActive
                            ? 'type-header-14 text-brand'
                            : 'type-standard-14 text-secondary'
                        }
                      >
                        {sortItem.label}
                      </span>
                    </OptionalPressable>
                  )
                })}
              </div>
            </div>
          </div>

          {/* 商品单列列表 */}
          <div
            className="flex-1 overflow-y-auto flex flex-col"
            style={{
              scrollbarWidth: 'none',
              paddingLeft: vars.space['9'],
              paddingRight: vars.space['9'],
            }}
          >
            {props.products.map((prod) => (
              <div
                key={prod.id}
                className="border-b border-subtle"
                style={{
                  paddingTop: vars.space['8'],
                  paddingBottom: vars.space['8'],
                }}
              >
                <ProductCard
                  layout="single-col"
                  image={prod.image}
                  title={prod.title}
                  price={prod.price}
                  originPrice={prod.originPrice}
                  unit={prod.unit}
                  benefitPoint={prod.benefitPoint}
                  orderCount={prod.orderCount}
                  star={prod.star}
                  outOfStock={prod.outOfStock}
                  onPress={onProductPress && (() => onProductPress({ id: prod.id, title: prod.title }))}
                  onCartPress={onCartAdd && (() => onCartAdd({ id: prod.id, title: prod.title, price: prod.price }))}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  },
})

export default categoryViewBlock
