import { describe, expect, it } from 'vitest'
import { extractOccurrences } from '../src/extract/index.js'
import { extractPaints } from '../src/extract/paint.js'
import type { FigmaNode } from '../src/types.js'
import { n, solid, tree } from './helpers.js'

const run = (node: FigmaNode) =>
  extractOccurrences([tree([n('FRAME', '9:9', { name: '屏', children: [node] })])], [extractPaints])
const brief = (node: FigmaNode) => run(node).map((o) => [o.category, o.prop, o.key, o.bound])

describe('extractPaints', () => {
  it('纯色填充：带样式引用记为 style，绑定变量记为 variable', () => {
    expect(brief(n('RECTANGLE', '1:1', { fills: [solid(0, 0.7176, 0.251)], styles: { fill: 'S:1' } }))).toEqual([
      ['color', 'fill', '#00B740', 'style'],
    ])
    const bound = solid(0, 0, 0, { boundVariables: { color: { type: 'VARIABLE_ALIAS', id: 'V:1' } } })
    expect(brief(n('RECTANGLE', '1:2', { fills: [bound] }))).toEqual([['color', 'fill', '#000000', 'variable']])
  })

  it('跳过隐藏的、图片的、完全透明的填充', () => {
    const fills = [solid(1, 0, 0, { visible: false }), { type: 'IMAGE' }, solid(0, 0, 0, { opacity: 0 })]
    expect(run(n('RECTANGLE', '1:1', { fills }))).toEqual([])
  })

  it('填充透明度计入 alpha', () => {
    expect(brief(n('RECTANGLE', '1:1', { fills: [solid(0, 0, 0, { opacity: 0.5 })] }))).toEqual([
      ['color', 'fill', '#000000@0.5', null],
    ])
  })

  it('文字颜色记为 text，局部样式覆盖里的颜色也统计', () => {
    const text = n('TEXT', '1:1', {
      fills: [solid(0.102, 0.102, 0.102)],
      styleOverrideTable: { '1': { fills: [solid(1, 0, 0)] } },
    })
    expect(brief(text)).toEqual([
      ['color', 'text', '#1A1A1A', null],
      ['color', 'text', '#FF0000', null],
    ])
  })

  it('描边宽度为 0 时不统计描边', () => {
    expect(run(n('RECTANGLE', '1:1', { strokes: [solid(0, 0, 0)], strokeWeight: 0 }))).toEqual([])
    expect(brief(n('RECTANGLE', '1:2', { strokes: [solid(0, 0, 0)], strokeWeight: 1 }))).toEqual([
      ['color', 'stroke', '#000000', null],
    ])
  })

  it('渐变按类型和色标归一化', () => {
    const node = n('RECTANGLE', '1:1', {
      fills: [
        {
          type: 'GRADIENT_LINEAR',
          gradientStops: [
            { position: 0, color: { r: 1, g: 1, b: 1, a: 1 } },
            { position: 1, color: { r: 1, g: 1, b: 1, a: 0 } },
          ],
        },
      ],
    })
    expect(brief(node)).toEqual([['gradient', 'fill', 'GRADIENT_LINEAR|#FFFFFF:0,#FFFFFF@0:1', null]])
  })

  it('线性渐变按把手位置算出角度（CSS 约定：0=向上，90=向右），写入 key 的 @角度 后缀', () => {
    const stops = [
      { position: 0, color: { r: 1, g: 1, b: 1, a: 1 } },
      { position: 1, color: { r: 0, g: 0, b: 0, a: 1 } },
    ]
    const withHandles = (gradientHandlePositions: { x: number; y: number }[]) =>
      n('RECTANGLE', '1:1', { fills: [{ type: 'GRADIENT_LINEAR', gradientHandlePositions, gradientStops: stops }] })
    expect(brief(withHandles([{ x: 0, y: 1 }, { x: 0, y: 0 }]))[0][2]).toMatch(/@0$/)
    expect(brief(withHandles([{ x: 0, y: 0 }, { x: 1, y: 0 }]))[0][2]).toMatch(/@90$/)
  })

  it('没有把手位置时不带 @角度 后缀（兼容旧数据）', () => {
    const node = n('RECTANGLE', '1:1', {
      fills: [
        {
          type: 'GRADIENT_LINEAR',
          gradientStops: [
            { position: 0, color: { r: 1, g: 1, b: 1, a: 1 } },
            { position: 1, color: { r: 0, g: 0, b: 0, a: 1 } },
          ],
        },
      ],
    })
    expect(brief(node)[0][2]).not.toContain('@')
  })

  it('渐变色标全透明，或填充透明度为 0 时跳过', () => {
    const handles = [{ x: 0, y: 1 }, { x: 0, y: 0 }]
    const allTransparent = n('RECTANGLE', '1:1', {
      fills: [
        {
          type: 'GRADIENT_LINEAR',
          gradientHandlePositions: handles,
          gradientStops: [
            { position: 0, color: { r: 1, g: 1, b: 1, a: 0 } },
            { position: 1, color: { r: 0, g: 0, b: 0, a: 0 } },
          ],
        },
      ],
    })
    expect(run(allTransparent)).toEqual([])
    const opacityZero = n('RECTANGLE', '1:2', {
      fills: [
        {
          type: 'GRADIENT_LINEAR',
          opacity: 0,
          gradientHandlePositions: handles,
          gradientStops: [
            { position: 0, color: { r: 1, g: 1, b: 1, a: 1 } },
            { position: 1, color: { r: 0, g: 0, b: 0, a: 1 } },
          ],
        },
      ],
    })
    expect(run(opacityZero)).toEqual([])
  })

  it('记录来源：屏、节点与是否在实例内', () => {
    const [o] = run(n('INSTANCE', '1:1', { name: '按钮', fills: [solid(0, 0, 0)] }))
    expect(o.inInstance).toBe(true)
    expect(o.source).toEqual({ fileKey: 'FILE', pageName: '页面甲', frameId: '9:9', frameName: '屏', nodeId: '1:1', nodeName: '按钮' })
  })
})
