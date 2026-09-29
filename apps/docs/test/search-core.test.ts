// 搜索匹配与排序（方案 §6）：完全匹配 > 前缀匹配 > 单字/双字切分命中；多个词之间是「并且」。
import { describe, expect, it } from 'vitest'
import { groupHits, highlightParts, search, scoreDoc, SCORE_EXACT, SCORE_PREFIX, tokenize } from '../src/search/search-core.js'
import type { SearchDoc } from '../src/search/search-core.js'

const DOCS: SearchDoc[] = [
  { group: 'component', title: '加购按钮', subtitle: 'CartButton', href: '/components/CartButton', keywords: ['CartButton', '商品卡片右下角的加购'] },
  { group: 'component', title: '按钮', subtitle: 'Button', href: '/components/Button', keywords: ['Button', '通用按钮'] },
  { group: 'component', title: '按钮组', subtitle: 'ButtonGroup', href: '/components/ButtonGroup', keywords: ['ButtonGroup'] },
  { group: 'token', title: '文字·主要', subtitle: 'color.text.primary', href: '/tokens/color#token-color.text.primary', keywords: ['color.text.primary', '#1A1A1A'] },
  { group: 'token', title: '品牌·默认', subtitle: 'color.brand.default', href: '/tokens/color#token-color.brand.default', keywords: ['color.brand.default', '#00B740'] },
  { group: 'page', title: '商品详情', subtitle: 'product-detail', href: '/pages/product-detail', keywords: ['product-detail', 'viewCoupons'] },
]
const hrefs = (query: string) => search(DOCS, query).map((h) => h.doc.href)

describe('tokenize', () => {
  it('中文拆成单字与相邻双字，英文按词小写', () => {
    expect(tokenize('按钮 Red')).toEqual({ cjkChars: ['按', '钮'], cjkBigrams: ['按钮'], words: ['red'] })
  })
})

describe('search', () => {
  it('完全匹配排第一，前缀匹配其次，片段命中最后', () => {
    expect(hrefs('按钮')).toEqual(['/components/Button', '/components/ButtonGroup', '/components/CartButton'])
  })

  it('首尾空格不影响结果；英文不分大小写并按前缀匹配', () => {
    expect(hrefs('  按钮 ')).toEqual(hrefs('按钮'))
    expect(hrefs('BUTT')).toEqual(['/components/Button', '/components/ButtonGroup'])
  })

  it('色值与路径片段都能搜到', () => {
    expect(hrefs('#00B740')).toEqual(['/tokens/color#token-color.brand.default'])
    expect(scoreDoc(DOCS[3]!, '#1a1a1a')).toBe(SCORE_EXACT)
    expect(hrefs('文字 primary')).toEqual(['/tokens/color#token-color.text.primary'])
  })

  it('多个词之间是「并且」', () => {
    expect(hrefs('按钮 商品')).toEqual(['/components/CartButton'])
  })

  it('空白、纯符号输入不报错，返回空', () => {
    expect(hrefs('')).toEqual([])
    expect(hrefs('   ')).toEqual([])
    expect(hrefs('(')).toEqual([])
    expect(hrefs('[*]')).toEqual([])
  })

  it('状态名等关键词也能搜到页面', () => {
    expect(hrefs('viewcoupons')).toEqual(['/pages/product-detail'])
    expect(scoreDoc(DOCS[5]!, 'view')).toBe(SCORE_PREFIX)
  })
})

describe('groupHits', () => {
  it('分组按组内最高分排序，同分按分组顺序', () => {
    const hits = [
      { doc: DOCS[1]!, score: 100 },
      { doc: DOCS[4]!, score: 1000 },
    ]
    expect(groupHits(hits).map((g) => g.group)).toEqual(['token', 'component'])
    const tied = [
      { doc: DOCS[5]!, score: 100 },
      { doc: DOCS[1]!, score: 100 },
    ]
    expect(groupHits(tied).map((g) => g.group)).toEqual(['component', 'page'])
  })
})

describe('highlightParts', () => {
  it('整串命中时高亮整串，否则逐字高亮命中的中文', () => {
    expect(highlightParts('加购按钮', '按钮')).toEqual([
      { text: '加购', hit: false },
      { text: '按钮', hit: true },
    ])
    expect(highlightParts('文字·主要', '主文')).toEqual([
      { text: '文', hit: true },
      { text: '字·', hit: false },
      { text: '主', hit: true },
      { text: '要', hit: false },
    ])
  })
})
