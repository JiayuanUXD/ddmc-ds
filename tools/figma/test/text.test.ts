import { describe, expect, it } from 'vitest'
import { extractOccurrences } from '../src/extract/index.js'
import { extractText, toTypography } from '../src/extract/text.js'
import type { FigmaNode } from '../src/types.js'
import { n, tree } from './helpers.js'

const run = (node: FigmaNode) => extractOccurrences([tree([n('FRAME', '9:9', { children: [node] })])], [extractText])
const base = { fontFamily: 'PingFang SC', fontWeight: 500, fontSize: 14, lineHeightPx: 20, lineHeightUnit: 'PIXELS' }

describe('toTypography', () => {
  it('像素行高原样保留', () => {
    expect(toTypography(base)).toEqual({ fontFamily: 'PingFang SC', fontWeight: 500, fontSize: 14, lineHeight: 20, letterSpacing: 0 })
  })
  it('百分比行高换算成像素', () => {
    expect(toTypography({ fontSize: 12, lineHeightUnit: 'FONT_SIZE_%', lineHeightPercentFontSize: 150, lineHeightPx: 17.3 })?.lineHeight).toBe(18)
  })
  it('自动行高记为 auto；缺字号时返回 null', () => {
    expect(toTypography({ fontSize: 12, lineHeightUnit: 'INTRINSIC_%', lineHeightPx: 16.8 })?.lineHeight).toBe('auto')
    expect(toTypography({ fontWeight: 400 })).toBeNull()
  })
})

describe('extractText', () => {
  it('组合成文字样式键；文字样式引用记为 style，绑定变量记为 variable', () => {
    expect(run(n('TEXT', '1:1', { style: base, styles: { text: 'S:3' } })).map((o) => [o.key, o.bound])).toEqual([
      ['PingFang SC|500|14|20|0', 'style'],
    ])
    const bound = n('TEXT', '1:2', { style: base, boundVariables: { fontSize: [{ type: 'VARIABLE_ALIAS', id: 'V:2' }] } })
    expect(run(bound).map((o) => o.bound)).toEqual(['variable'])
  })
  it('文字样式引用兼容复数键 texts', () => {
    expect(run(n('TEXT', '1:3', { style: base, styles: { texts: 'S:4' } })).map((o) => o.bound)).toEqual(['style'])
  })
  it('局部样式覆盖改变了文字属性时多记一次；只改颜色的覆盖不记', () => {
    const node = n('TEXT', '1:1', { style: base, styleOverrideTable: { '1': { fontSize: 18 }, '2': { fills: [] } } })
    expect(run(node).map((o) => o.key)).toEqual(['PingFang SC|500|14|20|0', 'PingFang SC|500|18|20|0'])
  })
  it('不是文字节点时不记录', () => {
    expect(run(n('FRAME', '1:1', { style: base }))).toEqual([])
  })
})
