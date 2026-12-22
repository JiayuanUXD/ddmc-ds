import { useContext, type CSSProperties } from 'react'
import type { z } from 'zod'
import type { BlockContext } from '../define.js'
import { SearchHeaderArtwork } from './background.js'
import { DomeMedia } from './dome-media.js'
import { Icon, OptionalPressable, SegmentedFilter, Tabs } from '@ddmc-ds/ui'
import { SearchField, SearchQuickFilter } from '@ddmc-ds/biz'
import { vars } from '@ddmc-ds/tokens'
import { defineBlock } from '../define.js'
import { nextSearch } from '../search-model.js'
import { SearchHeaderMotionContext, SearchHeaderRegion, SearchHeaderSession } from '../templates/search/search-header-motion.js'
import { searchHeaderDef } from './search-header.contract.js'
function SearchHeaderView({ p, ctx }: { p: z.infer<typeof searchHeaderDef.props>; ctx: BlockContext<NonNullable<typeof searchHeaderDef.events>> }) {
    const motion = useContext(SearchHeaderMotionContext)
    const domeOffset = motion.mode === 'dome' ? Math.min(motion.distance, motion.heights.dome ?? 0) : 0
    const travel = motion.heights.quick - (motion.heights.compact ?? 0)
    const progress = motion.heights.compact && travel > 0
      ? Math.min(1, Math.max(0, motion.distance - domeOffset) / travel) : 0
    // 图片和顶部内边距退出，图片与文字的间距变为标签顶部内边距。
    const imageTravel = `calc(${vars.searchQuickFilter.imageSize} + ${vars.space['4']})`
    const compact = progress === 1
    const promotionOpacity = 1 - progress
    const domeProgress = motion.heights.dome ? domeOffset / motion.heights.dome : 0
    const surfaceProgress = motion.surfaceProgress ?? 0
    const normalSurface = surfaceProgress >= 0.5
    const decorated = p.appearance !== 'plain' && (p.view === 'mixed' || p.view === 'results')
    const appearance = decorated ? p.appearance : 'plain'
    const inverse = appearance === 'dome' || appearance === 'campaign-dark'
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
      <SearchHeaderSession sessionKey={`${p.view}:${p.keyword}:${appearance}`}>
        <div className={decorated ? 'relative isolate overflow-hidden bg-card' : 'bg-card'} style={appearance==='campaign-light' && !normalSurface?{'--color-text-primary':vars.searchHeader.lightInk} as CSSProperties:undefined}>
          <SearchHeaderArtwork appearance={surfaceProgress === 1 ? 'plain' : appearance} imageSrc={p.headerImage} offset={domeOffset} maskProgress={surfaceProgress}/>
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
              appearance={decorated?(inverse?'overlay-inverse':'overlay'):'default'}
              mode={input ? (p.view === 'suggestions' ? 'editing' : 'idle') : 'results'}
              surfaceProgress={surfaceProgress}
              resultLayout={p.layout}
              value={p.keyword}
              showBadge={p.view === 'discovery'}
              badge={decorated?undefined:{ count: p.cartCount }}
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
          {appearance === 'dome' && (
            <SearchHeaderRegion stage="dome">
              <DomeMedia maskProgress={domeProgress} campaignLabel={p.campaignLabel} key={p.videoSrc} videoSrc={p.videoSrc} onPress={ctx.handler('campaignPress')}/>
            </SearchHeaderRegion>
          )}
          <div className={appearance==='dome'?'relative overflow-hidden rounded-t-card bg-card':'relative'}>
          {!input && (
            <SearchHeaderRegion stage="sort">
              <SegmentedFilter
                appearance={!normalSurface && appearance==='campaign-dark'?'search-overlay-inverse':!normalSurface && appearance==='campaign-light'?'search-overlay':'search'}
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
              <div className="bg-card" style={{
                // 内层保持展开高度供测量，外层只裁切促销入口，横向滚动位置不变。
                paddingBottom: compact ? imageTravel : undefined,
                transform: progress && !compact ? `translateY(calc(-1 * ${imageTravel} * ${progress}))` : undefined,
              }}>
              <div className="flex gap-9 overflow-x-auto px-9 py-6" style={{ scrollbarWidth: 'none' }}>
                {p.filters.map((f) => (
                  <SearchQuickFilter
                    key={f.key}
                    label={f.label}
                    contentSized
                    collapseProgress={progress}
                    image={f.image}
                    size={p.size}
                    selected={p.selectedFilters.includes(f.key)}
                    showBadge={Boolean(f.badgeText)}
                    badgeText={f.badgeText}
                    onChange={
                      filter &&
                      (({ checked }) => {
                        motion.reset()
                        filter({
                          selected:
                            f.key === 'all'
                              ? []
                              : checked
                                ? [...p.selectedFilters, f.key]
                                : p.selectedFilters.filter((k) => k !== f.key),
                        })
                      })
                    }
                  />
                ))}
              </div>
              <div className="px-9 py-6" inert={compact || undefined} style={{ opacity: promotionOpacity }}>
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
              </div>
            </SearchHeaderRegion>
          )}
          </div>
        </div>
      </SearchHeaderSession>
    )
}
export const searchHeaderBlock = defineBlock({
  ...searchHeaderDef,
  render: (p, ctx) => <SearchHeaderView p={p} ctx={ctx} />,
})
export default searchHeaderBlock
