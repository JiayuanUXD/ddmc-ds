import { describe, expect, it } from 'vitest'
import { analyzeStructures, hashSig, makeSigner } from '../src/fingerprint.js'
import { structureTitle } from '../src/labels.js'
import type { FigmaNode } from '../src/types.js'
import { n, tree } from './helpers.js'

const text = (id: string, fontSize: number, fontWeight: number) => n('TEXT', id, { style: { fontSize, fontWeight } })

const card = (id: string, name: string): FigmaNode =>
  n('FRAME', `${id}:0`, {
    name,
    layoutMode: 'VERTICAL',
    absoluteBoundingBox: { x: 0, y: 0, width: 165, height: 240 },
    children: [
      n('RECTANGLE', `${id}:1`, { fills: [{ type: 'IMAGE' }] }),
      text(`${id}:2`, 14, 500),
      n('FRAME', `${id}:3`, { name: '价格行', layoutMode: 'HORIZONTAL', children: [text(`${id}:4`, 16, 600), text(`${id}:5`, 12, 400)] }),
    ],
  })

const library = tree(
  [
    n('COMPONENT_SET', '10:1', {
      name: 'Tag',
      children: [
        n('COMPONENT', '10:2', {
          name: 'Size=Small',
          layoutMode: 'HORIZONTAL',
          children: [text('10:3', 12, 400), n('RECTANGLE', '10:4'), text('10:5', 12, 400)],
        }),
      ],
    }),
  ],
  {
    role: 'library',
    fileKey: 'LIB',
    pageName: '组件',
    components: { '10:2': { key: 'K-TAG-S', name: 'Size=Small', componentSetId: '10:1' } },
    componentSets: { '10:1': { key: 'KS-TAG', name: 'Tag' } },
  },
)

const pages = tree(
  [
    n('FRAME', '1:1', {
      name: '屏一',
      children: [
        card('2', '商品卡'),
        card('3', '商品卡'),
        card('4', '卡片'),
        n('FRAME', '5:0', { name: '标签', layoutMode: 'HORIZONTAL', children: [text('5:1', 12, 400), n('RECTANGLE', '5:2'), text('5:3', 12, 400)] }),
        n('INSTANCE', '6:0', { componentId: '50:1', children: [n('INSTANCE', '6:1', { componentId: '50:2' })] }),
        n('INSTANCE', '7:0', { componentId: '50:1' }),
        n('FRAME', '8:0', { visible: false, children: [card('9', '隐藏卡')] }),
      ],
    }),
  ],
  {
    components: {
      '50:1': { key: 'K-TAG-S', name: 'Size=Small', componentSetId: '50:9' },
      '50:2': { key: 'K-ICON', name: 'Icon' },
    },
    componentSets: { '50:9': { key: 'KS-TAG', name: 'Tag' } },
  },
)

describe('makeSigner', () => {
  it('忽略文案与尺寸，区分布局方向、文字字号字重、图片、组件身份', () => {
    const sign = makeSigner(pages)
    expect(sign(card('2', 'x'))?.sig).toBe('FV[IMG,T(14/500),FH[T(16/600),T(12/400)]]')
    expect(sign(card('2', 'x'))?.nodes).toBe(6)
    expect(sign(n('INSTANCE', '1:9', { componentId: '50:1' }))?.sig).toBe('I(KS-TAG)')
    expect(sign(n('TEXT', '1:8', { visible: false }))).toBeNull()
    expect(hashSig('abc')).toMatch(/^[0-9a-f]{12}$/)
  })
})

describe('analyzeStructures', () => {
  const report = analyzeStructures([library, pages], { minOccurrences: 3, minNodes: 3 })

  it('出现 ≥ 3 次的结构成为候选；总是作为卡片一部分出现的「价格行」被去掉', () => {
    expect(report.candidates).toHaveLength(1)
    const [g] = report.candidates
    expect(g).toMatchObject({
      count: 3,
      nodeCount: 6,
      frames: 1,
      pages: ['页面甲'],
      detachedFrom: null,
      names: [{ name: '商品卡', count: 2 }, { name: '卡片', count: 1 }],
    })
    expect(g.id).toBe(`component.${g.hash}`)
    expect(g.samples[0]).toMatchObject({ nodeId: '2:0', frameName: '屏一', width: 165, height: 240 })
    expect(g.screens).toEqual(['屏一'])
  })

  it('与库组件结构一致的页面结构标为疑似拆散的实例', () => {
    expect(report.detached.map((d) => [d.detachedFrom, d.count, d.samples[0].nodeId])).toEqual([['Tag / Size=Small', 1, '5:0']])
  })

  it('库组件使用率按组件集聚合，只统计最外层实例；隐藏节点不计', () => {
    expect(report.libraryUsage).toEqual([{ key: 'KS-TAG', name: 'Tag', instances: 2, inLibrary: true }])
  })
})

describe('analyzeStructures：冗余判定按容器实例而非计数', () => {
  it('同签名容器里分布不均的结构不会被误判为冗余', () => {
    const x = (id: string, type: 'FRAME' | 'GROUP' | 'COMPONENT'): FigmaNode =>
      n(type, `${id}:0`, { children: [text(`${id}:1`, 12, 400), text(`${id}:2`, 12, 400), n('RECTANGLE', `${id}:3`)] })
    const y = (id: string, children: FigmaNode[]): FigmaNode => n('FRAME', `${id}:0`, { layoutMode: 'VERTICAL', children })

    const uneven = tree([
      n('FRAME', 'S:0', {
        name: '屏',
        children: [
          y('Y1', [x('Y1A', 'FRAME'), x('Y1B', 'GROUP')]),
          y('Y2', [x('Y2A', 'FRAME'), x('Y2B', 'COMPONENT')]),
          y('Y3', [x('Y3A', 'COMPONENT'), x('Y3B', 'COMPONENT')]),
        ],
      }),
    ])

    const result = analyzeStructures([uneven], { minOccurrences: 3, minNodes: 3 })
    expect(result.candidates).toHaveLength(2)
    expect(result.candidates.map((g) => g.count)).toEqual([3, 3])
    expect(result.candidates.map((g) => g.nodeCount).sort((a, b) => a - b)).toEqual([4, 9])
  })
})

describe('analyzeStructures：候选按 count × nodeCount 排序', () => {
  it('出现次数少但结构更大的候选排在前面（不是单纯按 count 排序）', () => {
    // small：4 次出现，每次 3 个节点（乘积 12）；big：3 次出现，每次 5 个节点（乘积 15）→ big 应排第一
    const small = (id: string): FigmaNode => n('FRAME', `${id}:0`, { children: [n('RECTANGLE', `${id}:1`), n('RECTANGLE', `${id}:2`)] })
    const big = (id: string): FigmaNode =>
      n('FRAME', `${id}:0`, {
        children: [n('RECTANGLE', `${id}:1`), n('RECTANGLE', `${id}:2`), n('RECTANGLE', `${id}:3`), n('RECTANGLE', `${id}:4`)],
      })
    const screen = tree([
      n('FRAME', 'S:0', { name: '屏', children: [small('A1'), small('A2'), small('A3'), small('A4'), big('B1'), big('B2'), big('B3')] }),
    ])
    const result = analyzeStructures([screen], { minOccurrences: 3, minNodes: 3 })
    expect(result.candidates).toHaveLength(2)
    expect(result.candidates[0]).toMatchObject({ count: 3, nodeCount: 5 })
    expect(result.candidates[1]).toMatchObject({ count: 4, nodeCount: 3 })
  })
})

describe('screens：出现过的屏名，去重且最多 8 个', () => {
  it('同一结构出现在超过 8 个不同的屏时只保留 8 个', () => {
    const item = (id: string): FigmaNode => n('FRAME', `${id}:0`, { children: [n('RECTANGLE', `${id}:1`), n('RECTANGLE', `${id}:2`)] })
    const manyScreens = tree(Array.from({ length: 10 }, (_, i) => n('FRAME', `S${i}:0`, { name: `屏${i}`, children: [item(`${i}a`)] })))
    const result = analyzeStructures([manyScreens], { minOccurrences: 3, minNodes: 3 })
    expect(result.candidates).toHaveLength(1)
    expect(result.candidates[0].screens).toHaveLength(8)
    expect(new Set(result.candidates[0].screens).size).toBe(8)
  })
})

describe('structureTitle：跳过 Figma 默认图层名', () => {
  it('优先选出现次数最多的非默认名；全是默认名时兜底为「未命名结构」', () => {
    expect(structureTitle([{ name: 'Frame 12', count: 5 }, { name: '商品卡', count: 3 }])).toBe('商品卡')
    expect(structureTitle([{ name: 'Frame', count: 5 }, { name: 'Group 3', count: 2 }, { name: 'Auto layout', count: 1 }])).toBe('未命名结构')
    expect(structureTitle([{ name: '价格行', count: 1 }])).toBe('价格行')
    expect(structureTitle([])).toBe('未命名结构')
  })
})
