import { describe, expect, it } from 'vitest'
import { collectStats, extractOccurrences } from '../src/extract/index.js'
import { n, solid, tree } from './helpers.js'

describe('collectStats', () => {
  it('按页面统计节点与屏；只统计实例外、含 2 个以上可见子节点的容器', () => {
    const t = tree([
      n('FRAME', '1:1', {
        layoutMode: 'VERTICAL',
        children: [
          n('FRAME', '1:2', { children: [n('TEXT', '1:3'), n('TEXT', '1:4')] }),
          n('INSTANCE', '1:5', {
            children: [n('FRAME', '1:6', { layoutMode: 'HORIZONTAL', children: [n('TEXT', '1:7'), n('TEXT', '1:8')] })],
          }),
        ],
      }),
      n('FRAME', '2:1'),
    ])
    expect(collectStats([t])).toEqual({
      sources: [{ fileKey: 'FILE', fileName: '测试文件', role: 'pages', pageName: '页面甲', frames: 2, nodes: 9 }],
      totalNodes: 9,
      containers: 2,
      autoLayoutContainers: 1,
    })
  })
})

describe('extractOccurrences 默认提取器', () => {
  it('同时提取颜色、文字样式与间距', () => {
    const t = tree([
      n('FRAME', '1:1', {
        layoutMode: 'VERTICAL',
        itemSpacing: 6,
        fills: [solid(1, 1, 1)],
        children: [n('TEXT', '1:2', { style: { fontSize: 14, lineHeightPx: 20, lineHeightUnit: 'PIXELS' } })],
      }),
    ])
    expect(new Set(extractOccurrences([t]).map((o) => o.category))).toEqual(new Set(['color', 'spacing', 'typography']))
  })
})
