import React, { useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable, Tabs } from '@ddmc-ds/ui'
import { ProductCard } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import type { CategoryViewProps } from './category-view.contract.js'
import { categoryViewDef } from './category-view.contract.js'

/** 把价格字符串（"29.90"）解析成数值，用于「价格」排序；解析不出时排到最后。 */
function priceValue(price: string): number {
  const value = Number.parseFloat(price)
  return Number.isFinite(value) ? value : Number.POSITIVE_INFINITY
}

interface CategoryViewBodyProps extends CategoryViewProps {
  onSubCategoryChange?: (payload: { id: string; name: string }) => void
  onSubTagChange?: (payload: { tag: string }) => void
  onSortChange?: (payload: { sort: string }) => void
  onProductPress?: (payload: { id: string; title: string }) => void
  onCartAdd?: (payload: { id: string; title: string; price: string }) => void
}

/** 真正渲染的组件（阶段 4–5 修复波 Track 5）。
 *
 * 选中项/排序这类"级联视图自己的状态"放在这里用 `useState` 维护（受控/非受控，见 CONVENTIONS §3
 * 与 Tabs/SegmentedFilter 同一套写法）。**必须是一个真正的 React 组件**：楼层的 `render` 是被当作普通
 * 函数调用的（`block.render(props, ctx)`），在它里面调 `useState` 会直接报 "Invalid hook call"
 * （截图测试当场抓到过），所以这里把状态拆到组件里、由 render 返回 `<CategoryViewBody/>`。 */
function CategoryViewBody({
  onSubCategoryChange,
  onSubTagChange,
  onSortChange,
  onProductPress,
  onCartAdd,
  ...props
}: CategoryViewBodyProps) {
  // 调用方传了选中值就是受控，不传时由这里自己维护——阶段 4–5 修复波 Track 5（评审 C4 第 6 条）
  // 之前这三个值都是必填的受控值，页面只绑了个 toast，于是"点了二级分类，选中项一动不动"。
  const [internalSubCategoryId, setInternalSubCategoryId] = useState(() => props.subCategories[0]?.id ?? '')
  const [internalSubTag, setInternalSubTag] = useState(() => props.subTags[0] ?? '')
  const [internalSort, setInternalSort] = useState<'default' | 'sales' | 'price'>('default')
  const activeSubCategoryId = props.activeSubCategoryId ?? internalSubCategoryId
  const activeSubTag = props.activeSubTag ?? internalSubTag
  const sort = props.sort ?? internalSort

  const selectSubCategory = (id: string, name: string) => {
    if (props.activeSubCategoryId === undefined) setInternalSubCategoryId(id)
    onSubCategoryChange?.({ id, name })
  }
  const selectSubTag = (tag: string) => {
    if (props.activeSubTag === undefined) setInternalSubTag(tag)
    onSubTagChange?.({ tag })
  }
  const selectSort = (key: 'default' | 'sales' | 'price') => {
    if (props.sort === undefined) setInternalSort(key)
    onSortChange?.({ sort: key })
  }

  // 右侧商品列表按选中的二级分类真正过滤（商品没声明 subCategoryIds 时视为所有分类下都展示），
  // 「销量」「价格」排序也真的重排列表——评审 C4 第 6 条要求"页面交互要真的改变状态"。
  // 接手 T7：页面当前选中的一级分类不是本份数据所属的一级分类时，右侧没有可展示的商品（显示下面已有的空态）
  const otherCategory = props.categoryId !== undefined && props.activeCategoryId !== undefined && props.categoryId !== props.activeCategoryId
  const visibleProducts = (otherCategory ? [] : props.products)
    .filter((product) => !product.subCategoryIds || product.subCategoryIds.includes(activeSubCategoryId))
    .slice()
    .sort((a, b) => {
      if (sort === 'price') return priceValue(a.price) - priceValue(b.price)
      if (sort === 'sales') return (b.salesCount ?? 0) - (a.salesCount ?? 0)
      return 0
    })

  return (
      <div className="flex-1 flex overflow-hidden bg-card">
        {/* 左侧二级分类竖排导航 */}
        <div className="shrink-0 flex flex-col overflow-y-auto bg-page">
          <Tabs
            orientation="vertical"
            items={props.subCategories.map((sub) => ({ key: sub.id, label: sub.name }))}
            value={activeSubCategoryId}
            onChange={({ key }) => {
              const sub = props.subCategories.find((s) => s.id === key)
              if (sub) selectSubCategory(sub.id, sub.name)
            }}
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
                  const isActive = tag === activeSubTag
                  return (
                    <OptionalPressable
                      key={tag}
                      onPress={() => selectSubTag(tag)}
                      className="shrink-0 flex items-center justify-center cursor-pointer rounded-2 text-center"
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
                  const isSortActive = sort === sortItem.key
                  return (
                    <OptionalPressable
                      key={sortItem.key}
                      onPress={() => selectSort(sortItem.key)}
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
            {/* 空态（D4「单页多状态」）：选中的二级分类下没有商品时给出明确提示，而不是留一片空白 */}
            {visibleProducts.length === 0 && (
              <div
                className="flex flex-col items-center justify-center type-standard-12 text-tertiary"
                style={{ paddingTop: vars.space['30'], paddingBottom: vars.space['30'], gap: vars.space['4'] }}
              >
                <span>该分类下暂无商品</span>
                <span>换个分类看看吧</span>
              </div>
            )}
            {visibleProducts.map((prod) => (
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
}

export const categoryViewBlock = defineBlock({
  ...categoryViewDef,
  // 接手 T7（评审 I4）：在一级页骨架 scrollContent: false 的内容区里吃满剩余高度，右侧商品列表才有确定高度、能独立滚动
  fillHeight: true,
  render: (props, ctx) => (
    <CategoryViewBody
      {...props}
      onSubCategoryChange={ctx.handler('subCategoryChange')}
      onSubTagChange={ctx.handler('subTagChange')}
      onSortChange={ctx.handler('sortChange')}
      onProductPress={ctx.handler('productPress')}
      onCartAdd={ctx.handler('cartAdd')}
    />
  ),
})

export default categoryViewBlock
