// 搜索匹配与排序（方案 §6）：完全匹配 > 前缀匹配 > 单字/双字切分命中；多个词之间是「并且」。
import { describe, expect, it } from 'vitest'
import { groupHits, highlightParts, search, scoreDoc, SCORE_EXACT, SCORE_MATCH, SCORE_PREFIX, tokenize, valueHits } from '../src/search/search-core.js'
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

// 评审修复（主会话裁定，2026-10-14）：设计变量页的页内搜索去掉以后，原来靠「包含就算命中」找得到的两类写法全站搜索也要认——
// 不带 # 的十六进制（515151）、路径中间带点的一段（border.divider）。做法是在切分命中这一档给每个词补写法（带点的词补各级后缀、#xxxxxx 补去掉 # 的写法），
// 不把这些写法当关键词加进索引：加进去会落到完全匹配、前缀匹配那两档，分组排序可能与「组件」组对调。
describe('切分命中补的写法：带点的路径后缀、不带 # 的十六进制', () => {
  const divider: SearchDoc = {
    group: 'token',
    title: '描边·分割线',
    subtitle: 'color.border.divider',
    href: '/tokens/color#token-color.border.divider',
    keywords: ['color.border.divider'],
    values: ['#E6E6E6', '#515151'],
  }

  it('不带 # 的十六进制能找到（不分大小写），落在切分命中一档；带 # 的照旧是完全匹配', () => {
    expect(scoreDoc(divider, '515151')).toBe(SCORE_MATCH)
    expect(scoreDoc(divider, 'e6e6e6')).toBe(SCORE_MATCH)
    expect(scoreDoc(divider, '#515151')).toBe(SCORE_EXACT)
  })

  it('路径中间带点的一段能找到，落在切分命中一档；不是哪一段开头的不算', () => {
    expect(scoreDoc(divider, 'border.divider')).toBe(SCORE_MATCH)
    expect(scoreDoc(divider, 'border.div')).toBe(SCORE_MATCH)
    expect(scoreDoc(divider, 'order.divider')).toBe(0)
    expect(scoreDoc(divider, 'color.border')).toBe(SCORE_PREFIX)
  })

  it('补的写法不进完全匹配、前缀匹配两档：组件组的完全匹配照样排在前面', () => {
    const docs: SearchDoc[] = [divider, { group: 'component', title: '分割线', subtitle: 'Divider', href: '/components/Divider', keywords: ['Divider'] }]
    expect(search(docs, 'divider').map((hit) => [hit.doc.href, hit.score])).toEqual([
      ['/components/Divider', SCORE_EXACT],
      ['/tokens/color#token-color.border.divider', SCORE_MATCH],
    ])
    expect(groupHits(search(docs, 'divider')).map((g) => g.group)).toEqual(['component', 'token'])
  })
})

// 评审修复：设计变量按取值命中时，搜索弹窗在副标题后写出命中的是哪个取值（浅色还是夜间）。只在取值确实让这条结果命中、或者让它排得更前时才算——
// 路径、中文名已经说明了为什么命中的，不另外写取值
describe('valueHits：按取值命中时命中的是哪个取值', () => {
  const divider: SearchDoc = { group: 'token', title: '描边·分割线', subtitle: 'color.border.divider', href: '#', keywords: ['color.border.divider'], values: ['#E6E6E6', '#515151'] }
  const neutral: SearchDoc = { group: 'token', title: '中性色·675', subtitle: 'color.neutral.675', href: '#', keywords: ['color.neutral.675'], values: ['#515151'] }
  const dimension: SearchDoc = { group: 'token', title: '像素·16', subtitle: 'dimension.16', href: '#', keywords: ['dimension.16'], values: ['16px'] }

  it('命中夜间取值、浅色取值，带不带 # 都行；取值数组第一个是浅色、第二个是夜间', () => {
    expect(valueHits(divider, '#515151')).toEqual([{ text: '#515151', theme: 'dark' }])
    expect(valueHits(divider, '515151')).toEqual([{ text: '#515151', theme: 'dark' }])
    expect(valueHits(divider, '#e6e6e6')).toEqual([{ text: '#E6E6E6', theme: 'light' }])
    expect(valueHits(neutral, '#515151')).toEqual([{ text: '#515151', theme: 'light' }])
  })

  it('路径或中文名已经说明了为什么命中的，不写取值；取值让它排得更前的照样写', () => {
    expect(valueHits(divider, 'divider')).toEqual([])
    expect(valueHits(divider, '分割线')).toEqual([])
    expect(valueHits(dimension, '16'), '路径「16」只是切分命中，取值 16px 是前缀匹配').toEqual([{ text: '16px', theme: 'light' }])
  })

  it('中文名与取值一起才命中的，也写出取值', () => {
    expect(valueHits(divider, '分割线 #515151')).toEqual([{ text: '#515151', theme: 'dark' }])
  })

  it('没有取值的条目、没命中的、空查询都是空', () => {
    expect(valueHits(DOCS[0]!, '按钮')).toEqual([])
    expect(valueHits(divider, '#123456')).toEqual([])
    expect(valueHits(divider, '  ')).toEqual([])
  })
})
