import { Icon, OptionalPressable, SegmentedFilter, Tabs } from '@ddmc-ds/ui'
import { SearchField, SearchQuickFilter } from '@ddmc-ds/biz'
import { vars } from '@ddmc-ds/tokens'
import { defineBlock } from '../define.js'
import { nextSearch } from '../search-model.js'
import { SearchHeaderRegion, SearchHeaderSession } from '../templates/search/search-header-motion.js'
import { searchHeaderDef } from './search-header.contract.js'
export const searchHeaderBlock = defineBlock({
  ...searchHeaderDef,
  render(p, ctx) {
    const search = ctx.handler('search'),
      change = ctx.handler('keywordChange'),
      back = ctx.handler('back'),
      cart = ctx.handler('cartPress'),
      layout = ctx.handler('layoutChange'),
      sort = ctx.handler('sortChange'),
      filter = ctx.handler('filterChange'),
      promotion = ctx.handler('promotionChange')
    const input = p.view === 'discovery' || p.view === 'suggestions'
    return (
      <SearchHeaderSession sessionKey={`${p.view}:${p.keyword}`}>
        <div className="bg-card">
          {input && (
            <SearchHeaderRegion stage="navigation">
              <div
                className="flex items-center gap-9 px-9"
                style={{ height: `calc(${vars.size['32']} + ${vars.space['6']})` }}
              >
                <OptionalPressable
                  onPress={back && (() => back())}
                  aria-label="返回"
                  className="hit-area-min-y relative inline-flex h-24 w-24 items-center justify-center text-primary text-center"
                >
                  <Icon name="Left 2" size={24} />
                </OptionalPressable>
                <div className="min-w-0 flex-1">
                  <Tabs
                    appearance="search"
                    textSize={p.size}
                    value="goods"
                    items={[
                      { key: 'goods', label: '搜商品' },
                    ]}
                    aria-label="搜索类别"
                  />
                </div>
                <OptionalPressable
                  onPress={cart && (() => cart({ items: p.cartItems?.length ? p.cartItems : p.initialCart }))}
                  data-part="cart"
                  aria-label="购物车"
                  className="hit-area-min-s relative inline-flex h-24 w-24 items-center justify-center text-primary text-center"
                >
                  <Icon name="Cart2" size={24} />
                </OptionalPressable>
              </div>
            </SearchHeaderRegion>
          )}
          <SearchHeaderRegion stage="search">
            <SearchField
              mode={input ? (p.view === 'suggestions' ? 'editing' : 'idle') : 'results'}
              resultLayout={p.layout}
              value={p.keyword}
              showBadge={p.view === 'discovery'}
              badge={{ count: p.cartCount }}
              onChange={
                change &&
                (({ value }) => change({ keyword: value, view: value ? 'suggestions' : 'discovery' }))
              }
              onSearch={search && (({ keyword }) => search(nextSearch(keyword, p.history)))}
              onBackPress={back && (() => back())}
              onCartPress={cart && (() => cart({ items: p.cartItems?.length ? p.cartItems : p.initialCart }))}
              onLayoutPress={layout && (() => layout({ layout: p.layout === 'grid' ? 'list' : 'grid' }))}
            />
          </SearchHeaderRegion>
          {!input && (
            <SearchHeaderRegion stage="sort">
              <SegmentedFilter
                appearance="search"
                items={[
                  { key: 'relevance', label: '综合' },
                  { key: 'sales', label: '销量' },
                  { key: 'price', label: '价格', sortable: true },
                ]}
                value={p.sort}
                onChange={sort}
              />
            </SearchHeaderRegion>
          )}
          {p.view === 'mixed' && (
            <SearchHeaderRegion stage="quick">
              <div className="flex gap-8 overflow-x-auto px-9 py-6" style={{ scrollbarWidth: 'none' }}>
                {p.filters.map((f) => (
                  <SearchQuickFilter
                    key={f.key}
                    label={f.label}
                    contentSized
                    image={f.image}
                    size={p.size}
                    selected={p.selectedFilters.includes(f.key)}
                    showBadge={Boolean(f.badgeText)}
                    badgeText={f.badgeText}
                    onChange={
                      filter &&
                      (({ checked }) =>
                        filter({
                          selected:
                            f.key === 'all'
                              ? []
                              : checked
                                ? [...p.selectedFilters, f.key]
                                : p.selectedFilters.filter((k) => k !== f.key),
                        }))
                    }
                  />
                ))}
              </div>
              <div className="px-9 py-6">
                <OptionalPressable
                  onPress={promotion && (() => promotion({ active: !p.promotionOnly }))}
                  aria-pressed={p.promotionOnly}
                  className="hit-area-min-y relative flex w-full justify-center rounded-full py-6 type-standard-12 text-secondary text-center"
                  style={{ background: vars.color.status.errorSubtle }}
                >
                  点击筛选&nbsp;<span className="text-price">促销活动</span>&nbsp;商品
                  {p.promotionOnly && <Icon name="Close" size={12} />}
                </OptionalPressable>
              </div>
            </SearchHeaderRegion>
          )}
        </div>
      </SearchHeaderSession>
    )
  },
})
export default searchHeaderBlock
