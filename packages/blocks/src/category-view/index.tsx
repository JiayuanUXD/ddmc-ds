import React, { useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable, useRovingFocus } from '@ddmc-ds/ui'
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
  // 接手整修 A：二级分类侧栏按设计稿在楼层里自己实现（ui Tabs 竖排宽 124、没有选中标条），保持 tablist/tab + aria-selected 与方向键（同 ui Tabs，自动激活）
  const { itemRef, handleKeyDown: rovingKeyDown } = useRovingFocus<HTMLButtonElement>({ length: props.subCategories.length, orientation: 'vertical' })
  const selectedSubIndex = props.subCategories.findIndex((sub) => sub.id === activeSubCategoryId)
  const tabbableSubIndex = selectedSubIndex >= 0 ? selectedSubIndex : 0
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
        {/* 左侧二级分类竖排导航（Figma AJikPirZmrpaP59L6Gqhnn 19364:84030）：宽 85、底 #FAFAFA（按 G5 归并为 color.bg.page #F5F5F5）、行高 48、
            选中行白底（:380）+ 左侧 3×24 绿色标条右侧圆角 2（:389-390）、文字 12/14，选中 #00B740/500、未选中 #1A1A1A/400（:394-397） */}
        <div
          role="tablist"
          aria-label="二级分类"
          aria-orientation="vertical"
          className="shrink-0 flex flex-col overflow-y-auto bg-page"
          style={{ width: vars.categoryView.sidebarWidth, scrollbarWidth: 'none' }}
        >
          {props.subCategories.map((sub, index) => {
            const selected = sub.id === activeSubCategoryId
            return (
              <button
                key={sub.id}
                ref={itemRef(index)}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={index === tabbableSubIndex ? 0 : -1}
                onClick={() => selectSubCategory(sub.id, sub.name)}
                onKeyDown={(e) => {
                  const target = rovingKeyDown(e, index)
                  const next = target === undefined ? undefined : props.subCategories[target]
                  if (next) selectSubCategory(next.id, next.name)
                }}
                className={`relative shrink-0 flex w-full items-center justify-center cursor-pointer text-center ${selected ? 'bg-card' : 'bg-transparent'}`}
                style={{ height: vars.categoryView.sidebarRowHeight, ...(selected ? { boxShadow: vars.categoryView.sidebarActiveShadow } : {}) }}
              >
                {selected && (
                  <span
                    aria-hidden="true"
                    data-part="active-indicator"
                    className="absolute left-0 bg-brand"
                    style={{
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: vars.size['3'],
                      height: vars.size['24'],
                      borderRadius: `0 ${vars.radius['2']} ${vars.radius['2']} 0`,
                    }}
                  />
                )}
                <span
                  className={selected ? 'text-brand' : 'type-standard-12 text-primary'}
                  style={{
                    paddingLeft: vars.space['5'],
                    paddingRight: vars.space['5'],
                    ...(selected ? { font: vars.categoryView.sidebarActiveText } : {}),
                  }}
                >
                  {sub.name}
                </span>
              </button>
            )
          })}
        </div>

        {/* 右侧主内容流 */}
        <div className="flex-1 flex flex-col overflow-hidden bg-card">
          {/* 三级分类筛选胶囊与排序栏 */}
          <div className="shrink-0 flex flex-col">
            {/* 三级类目标签栏：高 40（Figma AJikPirZmrpaP59L6Gqhnn 19364:84030）、左内边距 9、标签间距 6 */}
            {props.subTags.length > 0 && (
              <div
                className="flex items-center overflow-x-auto"
                style={{
                  scrollbarWidth: 'none',
                  height: vars.categoryView.subTagBarHeight,
                  paddingLeft: vars.space['9'],
                  gap: vars.space['6'],
                }}
              >
                {props.subTags.map((tag) => {
                  const isActive = tag === activeSubTag
                  return (
                    <OptionalPressable
                      key={tag}
                      aria-pressed={isActive}
                      onPress={() => selectSubTag(tag)}
                      className="shrink-0 flex items-center justify-center cursor-pointer rounded-3 text-center"
                      style={{
                        position: 'relative',
                        // 标签高 22、左右 8、圆角 3（Figma AJikPirZmrpaP59L6Gqhnn 19364:84030）
                        height: vars.categoryView.subTagHeight,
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

            {/* 排序栏：高 32、左右 9（Figma AJikPirZmrpaP59L6Gqhnn 19364:84030）；下分隔 0.5 #F5F5F5用内侧阴影画——
                Chromium 在 1 倍屏上会把 0.5px 的 border 取整成 1px（同 order-button.tsx 的描边） */}
            <div
              data-part="sort-bar"
              className="flex items-center justify-between"
              style={{
                height: vars.size['32'],
                paddingLeft: vars.space['9'],
                paddingRight: vars.space['9'],
                boxShadow: `inset 0 calc(${vars.size['0-5']} * -1) 0 ${vars.color.border.subtle}`,
              }}
            >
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
                      aria-pressed={isSortActive}
                      onPress={() => selectSort(sortItem.key)}
                      className="hit-area-min-y cursor-pointer bg-transparent p-0"
                      style={{ position: 'relative' }}
                    >
                      {/* 排序文字 12/14 #4D4D4D（Figma AJikPirZmrpaP59L6Gqhnn 19364:84030）；设计稿没有选中态，本楼层的选中项只换品牌色 */}
                      <span className={isSortActive ? 'type-standard-12 text-brand' : 'type-standard-12 text-secondary'}>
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
                // data-part="empty-state"：给逐页点击脚本识别「本来就是空态」用（整体评审修复波：空态下切分类，内容如实保持为空，不是假切换）
                data-part="empty-state"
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
