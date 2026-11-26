import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Icon } from '@ddmc-ds/ui'
import { searchHeaderBlock } from '../src/search-header/index.js'
import { demoBlockContext } from '../src/define.js'

// Figma SqyZjJ4dOJ6cPnzsD5iDFP 11840:216970 / 11840:220097 明确为 Cart2，不能按通用 NavBar 换成 Cart。
const cartSvg = renderToStaticMarkup(<Icon name="Cart2" size={24} />).match(/<svg[\s\S]*?<\/svg>/)![0]
function header(view: 'discovery' | 'suggestions' | 'results') {
  return renderToStaticMarkup(searchHeaderBlock.render(searchHeaderBlock.props.parse({view,keyword:'酸奶',cartCount:10,sort:{key:'relevance',order:'default'}}),demoBlockContext('source-search-header')))
}
function cartMarkup(html: string) {
  return html.match(/<button[^>]*aria-label="购物车"[\s\S]*?<\/button>/)![0]
}
describe('搜索顶部按原稿组合库组件', () => {
  it.each(['discovery','suggestions','results'] as const)('%s 购物车始终使用库Cart2的24px原生SVG', view => {
    expect(cartMarkup(header(view)).match(/<svg[\s\S]*?<\/svg>/)![0]).toBe(cartSvg)
  })
  it('发现和联想原稿不显示数字角标，结果角标使用16px规格与原稿定位', () => {
    for(const view of ['discovery','suggestions'] as const) expect(cartMarkup(header(view))).not.toContain('data-ddmc-component="Badge"')
    const result=header('results')
    expect(cartMarkup(result)).toContain('h-16')
    expect(cartMarkup(result)).toContain('bottom-12 left-14')
    expect(result).toContain('gap-15')
  })
  it('保留搜索类36px筛选栏，排序箭头直接使用库12px规格而非transform缩放', () => {
    const html=header('results')
    expect(html).toContain('data-ddmc-component="SegmentedFilter"')
    expect(html).toContain('h-36')
    expect(html).toContain('ddmc-sort-arrows flex h-12 w-12')
    expect(html).not.toContain('scale(0.333333')
  })
})
