import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SearchPromotionCard } from '../src/search-promotion-card/SearchPromotionCard.js'

describe('搜索促销卡全部仅使用浅色', () => {
  it.each(['card','list'] as const)('%s 全部活动类型在暗黑宿主下均固定浅色', layout => {
    for (const kind of ['bundle','exchange','multi-buy'] as const) {
      const html=renderToStaticMarkup(<div data-theme="dark"><SearchPromotionCard layout={layout} kind={kind}/></div>)
      expect(html).toMatch(/<section[^>]*data-theme="light"/)
      expect(html).toContain('data-ddmc-theme-support="light-only"')
    }
  })
})
