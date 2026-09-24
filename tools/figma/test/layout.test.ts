import { describe, expect, it } from 'vitest'
import { extractOccurrences } from '../src/extract/index.js'
import { extractLayout } from '../src/extract/layout.js'
import type { FigmaNode } from '../src/types.js'
import { n, solid, tree } from './helpers.js'

const run = (node: FigmaNode) => extractOccurrences([tree([n('FRAME', '9:9', { children: [node] })])], [extractLayout])
const brief = (node: FigmaNode) => run(node).map((o) => `${o.category}.${o.prop}=${o.key}${o.bound ? `(${o.bound})` : ''}`)

describe('extractLayout', () => {
  it('自动布局：统计非零内边距与间距，绑定变量的记为 variable', () => {
    const node = n('FRAME', '1:1', {
      layoutMode: 'HORIZONTAL',
      paddingLeft: 12,
      paddingRight: 12,
      paddingTop: 0,
      itemSpacing: 6,
      boundVariables: { itemSpacing: { type: 'VARIABLE_ALIAS', id: 'V:3' } },
    })
    expect(brief(node)).toEqual(['spacing.paddingLeft=12', 'spacing.paddingRight=12', 'spacing.itemSpacing=6(variable)'])
  })

  it('两端对齐时不统计间距；非自动布局不统计；换行时统计行间距', () => {
    expect(brief(n('FRAME', '1:1', { layoutMode: 'HORIZONTAL', itemSpacing: 8, primaryAxisAlignItems: 'SPACE_BETWEEN' }))).toEqual([])
    expect(brief(n('FRAME', '1:2', { layoutMode: 'NONE', paddingLeft: 12, itemSpacing: 8 }))).toEqual([])
    expect(brief(n('FRAME', '1:3', { layoutMode: 'HORIZONTAL', layoutWrap: 'WRAP', counterAxisSpacing: 9 }))).toEqual([
      'spacing.counterAxisSpacing=9',
    ])
  })

  it('圆角：统一圆角记一次，四角不同按不同取值各记一次；有圆角时才记平滑度', () => {
    expect(brief(n('RECTANGLE', '1:1', { cornerRadius: 8, cornerSmoothing: 0.6 }))).toEqual([
      'radius.cornerRadius=8',
      'smoothing.cornerSmoothing=0.6',
    ])
    expect(brief(n('RECTANGLE', '1:2', { rectangleCornerRadii: [12, 12, 0, 0] }))).toEqual(['radius.cornerRadius=12'])
    expect(brief(n('RECTANGLE', '1:3', { rectangleCornerRadii: [4, 8, 8, 4] }))).toEqual(['radius.cornerRadius=4', 'radius.cornerRadius=8'])
    expect(brief(n('RECTANGLE', '1:4', { cornerSmoothing: 0.6 }))).toEqual([])
  })

  it('组件实例与组件定义记录宽高；普通 FRAME 不记', () => {
    const box = { x: 0, y: 0, width: 24, height: 24 }
    expect(brief(n('INSTANCE', '1:1', { absoluteBoundingBox: box }))).toEqual(['size.width=24', 'size.height=24'])
    expect(brief(n('FRAME', '1:2', { absoluteBoundingBox: box }))).toEqual([])
  })

  it('可见描边的宽度记为 size.strokeWeight', () => {
    expect(brief(n('RECTANGLE', '1:1', { strokes: [solid(0, 0, 0)], strokeWeight: 0.5 }))).toEqual(['size.strokeWeight=0.5'])
    expect(brief(n('RECTANGLE', '1:2', { strokes: [solid(0, 0, 0, { visible: false })], strokeWeight: 1 }))).toEqual([])
  })
})
