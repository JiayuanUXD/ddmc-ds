import {
  DividerTitle,
  Price,
  ProductCard,
  SearchPromotionCard,
  SearchRankingCard,
  SearchSuggestionItem,
} from '@ddmc-ds/biz'
import { Icon, ImageDim, LayeredImage, OptionalPressable, Tag } from '@ddmc-ds/ui'
import { vars } from '@ddmc-ds/tokens'
import { defineBlock } from '../define.js'
import { nextCart, nextSearch } from '../search-model.js'
import type { SearchProduct } from '../search-model.js'
import { searchContentDef } from './search-content.contract.js'
import { topicRankLayers } from './layers.js'
import { DiscoveryTags, HistoryTags } from './DiscoveryTags.js'
import heatRed from './assets/215b3.svg'
import heatGray from './assets/b0197.svg'
export const searchContentBlock = defineBlock({
  ...searchContentDef,
  render(p, ctx) {
    const search = ctx.handler('search'),
      clear = ctx.handler('clearHistory'),
      historyExpansion = ctx.handler('historyExpansionChange'),
      refresh = ctx.handler('refreshDiscovery'),
      add = ctx.handler('add'),
      press = ctx.handler('productPress')
    const run = search && ((keyword: string) => search(nextSearch(keyword, p.history)))
    const cardPress =
      press &&
      ((product: SearchProduct) =>
        press({ id: product.id, title: product.title, price: product.price, image: product.image }))
    const addItem =
      add &&
      ((product: SearchProduct) =>
        add(nextCart(product, p.cartItems?.length ? p.cartItems : p.initialCart, p.quantities)))
    const text = p.size === 'large' ? 'type-standard-16' : 'type-standard-14'
    const tag = (word: string, i: number, tone: 'page' | 'card' = 'page', literal = false) => (
      <OptionalPressable
        key={word + '-' + i}
        onPress={
          run && (() => (literal ? search?.({ ...nextSearch(word, p.history), view: 'results' }) : run(word)))
        }
        className="hit-area-min-y relative inline-flex min-w-44 justify-center text-center"
      >
        <Tag
          size={p.size === 'large' ? '28' : '28-search'}
          tone={{ bg: tone === 'page' ? 'color.bg.page' : 'color.bg.card', text: 'color.text.primary' }}
        >
          {word}
        </Tag>
      </OptionalPressable>
    )
    if (p.view === 'discovery')
      return (
        <div className="bg-card">
          {p.history.length > 0 && (
            <section className="pt-9">
              <div className="flex items-center justify-between gap-6 px-9 py-3">
                <h2 className="type-header-12 text-primary m-0">搜索历史</h2>
                <OptionalPressable
                  onPress={clear && (() => clear())}
                  aria-label="清空搜索历史"
                  className="hit-area-min-y relative inline-flex text-tertiary text-center"
                >
                  <Icon name="Trash can" size={16} />
                </OptionalPressable>
              </div>
              <HistoryTags expanded={p.historyExpanded} onChange={historyExpansion}>
                {p.history.map((w, i) => tag(w, i))}
              </HistoryTags>
            </section>
          )}
          <section className="pt-9">
            <div className="flex items-center justify-between gap-6 px-9 py-3">
              <h2 className="type-header-12 text-primary m-0">搜索发现</h2>
              <OptionalPressable
                onPress={refresh && (() => refresh())}
                className="hit-area-min-y relative inline-flex items-center gap-3 type-standard-11 text-tertiary text-center"
              >
                <Icon name="Refresh" size={16} />
                换一换
              </OptionalPressable>
            </div>
            <DiscoveryTags>
              {[
                ...p.discovery.slice(p.discoveryOffset % Math.max(1, p.discovery.length)),
                ...p.discovery.slice(0, p.discoveryOffset % Math.max(1, p.discovery.length)),
              ]
                .map((w, i) => tag(w, i))}
            </DiscoveryTags>
          </section>
          <div
            className="flex items-start gap-9 overflow-x-auto px-9 py-9"
            style={{ scrollbarWidth: 'none' }}
          >
            {p.boards.map((board) => (
              <section
                key={board.key}
                className="relative isolate shrink-0 overflow-hidden rounded-card"
                style={{ width: vars.searchContent.boardWidth }}
              >
                <div
                  className="pointer-events-none absolute inset-0 rounded-card"
                  style={board.backgroundStyle === 'ranking' ? {
                    background: vars.searchContent.rankingBackground,
                    boxShadow: `inset ${vars.searchContent.rankingInsetShadow}`,
                  } : undefined}
                >
                  {board.backgroundStyle === 'ranking' ? (
                    <div className="absolute inset-0" style={{ maskImage: `url("${board.background}")`, maskMode: 'alpha', maskRepeat: 'no-repeat' }}>
                      <div className="absolute left-15 rounded-card" style={{
                        top: `calc(0px - ${vars.space['18']})`,
                        width: vars.searchContent.rankingRibbonWidth,
                        height: vars.searchContent.rankingRibbonHeight,
                        transform: vars.searchContent.rankingRibbonTransform,
                        background: vars.searchContent.rankingRibbonBackground,
                      }} />
                    </div>
                  ) : <img src={board.background} alt="" className="h-full w-full object-fill" />}
                  <ImageDim />
                </div>
                <div className="relative flex h-36 items-end justify-between gap-3 px-9 pb-6 pt-12">
                  <h3 className="type-header-16 text-primary m-0">{board.title}</h3>
                  {board.showMore && <OptionalPressable
                    onPress={run && (() => run(board.items[0]?.keyword ?? '酸奶'))}
                    className="hit-area-min-y relative inline-flex items-center type-standard-12 text-secondary text-center"
                  >
                    更多
                    <Icon name="Right 2" size={12} />
                  </OptionalPressable>}
                </div>
                <div className="relative mx-6 mb-12 flex flex-col gap-9 rounded-card bg-card p-9">
                  {board.items.slice(0, 6).map((item, i) => (
                    <OptionalPressable
                      key={item.title}
                      onPress={run && (() => run(item.keyword))}
                      className="relative flex w-full items-center gap-6 text-left"
                      style={{ height: vars.searchContent.topicRowHeight }}
                    >
                      <span
                        className="relative shrink-0 overflow-hidden rounded-6"
                        style={{
                          width: vars.searchContent.topicImageSize,
                          height: vars.searchContent.topicImageSize,
                        }}
                      >
                        <img src={item.image} alt="" className="h-full w-full object-cover" />
                        <span
                          className="absolute left-0 top-0 h-24"
                          style={{ width: vars.searchContent.medalWidth }}
                        >
                          <LayeredImage layers={topicRankLayers[i]!} />
                        </span>
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-6">
                        <span className={text + ' line-clamp-2 text-primary'}>{item.title}</span>
                        {item.price ? (
                          <Price size="compact" value={item.price} />
                        ) : (
                          <span
                            className={
                              'inline-flex items-center gap-3 self-start rounded-full px-6 py-3 type-standard-11 ' +
                              (item.heat === '15.18W' ? 'text-price' : 'text-tertiary')
                            }
                            style={{
                              background:
                                item.heat === '15.18W' ? vars.color.status.errorSubtle : vars.color.bg.page,
                            }}
                          >
                            <img
                              alt=""
                              src={item.heat === '15.18W' ? heatRed : heatGray}
                              className="h-12 w-12"
                            />
                            热度 {item.heat ?? '15.18W'}
                          </span>
                        )}
                      </span>
                    </OptionalPressable>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )
    if (p.view === 'suggestions') {
      const list = p.suggestions.length
        ? p.suggestions
        : [
            `高钙${p.keyword}`,
            `鲜${p.keyword}`,
            `日日鲜${p.keyword}`,
            `${p.keyword}整箱`,
            `光明鲜${p.keyword}`,
            `脱脂${p.keyword}`,
            `龙凤${p.keyword}`,
            `${p.keyword}青枣`,
            `${p.keyword}巧克力`,
            `${p.keyword}鸭血`,
          ]
      return (
        <div className="bg-card">
          <div className="flex items-center gap-9 overflow-x-auto px-18 py-9">
            <span className="shrink-0 type-header-12 text-primary">猜你想搜</span>
            {['草莓', '鲈鱼', '小番茄', '黄金苹果', '西瓜'].map((w, i) => tag(w, i))}
          </div>
          <div className="px-9">
            {list.map((q, i) => {
              const at = q.indexOf(p.keyword)
              return (
                <SearchSuggestionItem
                  key={q + i}
                  size={p.size}
                  prefix={at < 0 ? '' : q.slice(0, at)}
                  keyword={at < 0 ? q : p.keyword}
                  suffix={at < 0 ? '' : q.slice(at + p.keyword.length)}
                  onSelect={run && (({ keyword }) => run(keyword))}
                />
              )
            })}
          </div>
        </div>
      )
    }
    let products = p.products.filter(
      (item) =>
        (!p.selectedFilters.length || p.selectedFilters.includes(item.brand ?? '')) &&
        (!p.promotionOnly || item.promotion),
    )
    const q = p.keyword.trim()
    const matches = products.filter((item) => item.title.includes(q))
    let view = p.view
    if (!products.length) {
      view = 'empty'
      products = p.products
    }
    if (view === 'results' && q && matches.length === 0) view = 'empty'
    if (view === 'results' && matches.length) products = matches
    if (view === 'few') products = products.slice(0, 2)
    if (p.sort.key === 'price')
      products = [...products].sort(
        (a, b) => (Number(a.price) - Number(b.price)) * (p.sort.order === 'descending' ? -1 : 1),
      )
    if (p.sort.key === 'sales') products = [...products].sort((a, b) => (b.sales ?? 0) - (a.sales ?? 0))
    const product = (item: SearchProduct) => (
      <ProductCard
        key={item.id}
        layout={p.layout === 'grid' ? 'double-col' : 'single-col'}
        textSize={p.size}
        image={item.image}
        title={item.title}
        price={item.price}
        unit={item.unit}
        benefitPoint={item.benefitPoint}
        mktTags={item.mktTags}
        orderCount={item.orderCount}
        rankBanner={item.rankBanner}
        titleTags={item.titleTags}
        star={item.star}
        badge={{ count: p.quantities[item.id] ?? 0 }}
        onPress={cardPress && (() => cardPress(item))}
        onCartPress={addItem && (() => addItem(item))}
      />
    )
    const find = (key: string) =>
      [...p.products, ...p.promotionProducts, ...p.rankProducts].find((item) => item.id === key)
    const promoItems = [
      ...p.promotionProducts,
      ...p.promotionProducts.map((item) => ({ ...item, id: item.id + '-next' })),
    ].map((item) => ({
      key: item.id,
      image: item.image,
      title: item.title,
      price: item.price,
      originPrice: item.originPrice,
      orderCount: item.orderCount,
    }))
    const rankItems = p.rankProducts.map((item) => ({
      key: item.id,
      image: item.image,
      title: item.title,
      price: item.price,
    }))
    const promo = (
      kind: 'exchange' | 'multi-buy' | 'bundle',
      content: 'static' | 'carousel' = 'carousel',
    ) => (
      <SearchPromotionCard
        layout={p.layout === 'grid' ? 'card' : 'list'}
        kind={kind}
        content={content}
        products={promoItems}
        onPress={run && (() => run(kind === 'bundle' ? '水果' : '荔枝'))}
        onProductPress={
          cardPress &&
          (({ key }) => {
            const item = find(key.replace(/-next$/, ''))
            if (item) cardPress(item)
          })
        }
        onCartPress={
          addItem &&
          (({ key }) => {
            const item = find(key.replace(/-next$/, ''))
            if (item) addItem(item)
          })
        }
      />
    )
    const ranking = (
      <SearchRankingCard
        layout={p.layout === 'grid' ? 'card' : 'list'}
        products={rankItems}
        onPress={run && (() => run('酸奶'))}
        onProductPress={
          cardPress &&
          (({ key }) => {
            const item = find(key)
            if (item) cardPress(item)
          })
        }
      />
    )
    const special = view === 'few' || view === 'empty' || view === 'empty-tags' || view === 'corrected'
    return (
      <div className={p.layout === 'grid' || special ? 'bg-page' : 'bg-card'}>
        {special && (
          <div className="flex flex-col gap-9 px-9 py-12">
            {view === 'corrected' ? (
              <div className="flex flex-wrap items-center gap-6 type-standard-12 text-tertiary">
                为您显示{tag('牛肉', 0, 'card')}相关的商品，仍然搜索
                {tag(p.keyword || 'niurou', 1, 'card', true)}
              </div>
            ) : (
              <div className="flex items-center gap-6">
                <span className="min-w-0 flex-1 truncate type-standard-12 text-tertiary">
                  {view === 'few'
                    ? `搜索结果较少，为您推荐“${q}”的相关商品`
                    : p.selectedFilters.length || p.promotionOnly
                      ? '暂无符合筛选条件的商品，为您推荐'
                      : `未找到“${q}”相关商品，为您推荐`}
                </span>
              </div>
            )}
            {view === 'empty-tags' && (
              <div className="flex items-center gap-9 type-standard-12 text-tertiary">
                试试搜{['土豆', '西红柿', '黄瓜'].map((w, i) => tag(w, i, 'card'))}
              </div>
            )}
          </div>
        )}
        {view === 'mixed' && !p.selectedFilters.length && !p.promotionOnly && p.layout === 'grid' ? (
          <div className="flex items-start gap-9 px-9 pb-16 pt-9">
            <div className="flex min-w-0 flex-1 flex-col gap-9">
              {product(products[0]!)}
              {ranking}
              {product(products[2]!)}
              {promo('multi-buy')}
              {product(products[4]!)}
              {product(products[1]!)}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-9">
              {promo('exchange')}
              {product(products[1]!)}
              {promo('bundle')}
              {product(products[2]!)}
              {promo('exchange', 'static')}
              {product(products[2]!)}
            </div>
          </div>
        ) : view === 'mixed' && !p.selectedFilters.length && !p.promotionOnly ? (
          <div className="flex flex-col">
            {product(products[0]!)}
            {ranking}
            {product(products[1]!)}
            {promo('exchange')}
            {product(products[2]!)}
            {promo('multi-buy')}
            {product(products[3]!)}
            {promo('bundle')}
            {product(products[4]!)}
          </div>
        ) : (
          <div className={p.layout === 'grid' ? 'flex items-start gap-9 px-9 pb-16 pt-9' : 'flex flex-col'}>
            {p.layout === 'grid' ? (
              <>
                {[0, 1].map((col) => (
                  <div key={col} className="flex min-w-0 flex-1 flex-col gap-9">
                    {products.filter((_, i) => i % 2 === col).map(product)}
                  </div>
                ))}
              </>
            ) : (
              products.map(product)
            )}
          </div>
        )}
        {view === 'mixed' && !p.selectedFilters.length && !p.promotionOnly && (
          <section className="bg-page px-9 pb-16">
            <DividerTitle />
            <div className="flex items-start gap-9">
              {p.promotionProducts.slice(1, 3).map((item) => (
                <div key={item.id} className="min-w-0 flex-1">
                  <ProductCard
                    layout="double-col"
                    textSize={p.size}
                    image={item.image}
                    title={item.title}
                    price={item.price}
                    originPrice={item.originPrice}
                    onPress={cardPress && (() => cardPress(item))}
                    onCartPress={addItem && (() => addItem(item))}
                  />
                </div>
              ))}
            </div>
            <p className="m-0 py-32 text-center type-standard-12 text-tertiary">抱歉，没有更多商品啦</p>
          </section>
        )}
        {view === 'few' && (
          <div className="px-9 pb-16">
            <h2 className="type-header-14 text-primary py-12">为你推荐</h2>
            <div className="flex gap-9">
              {p.products.slice(2, 4).map((item) => (
                <div key={item.id} className="min-w-0 flex-1">
                  {product(item)}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  },
})
export default searchContentBlock
