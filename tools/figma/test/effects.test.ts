import { describe, expect, it } from 'vitest'
import { extractEffects } from '../src/extract/effects.js'
import { extractOccurrences } from '../src/extract/index.js'
import type { FigmaNode } from '../src/types.js'
import { n, tree } from './helpers.js'

const run = (node: FigmaNode) => extractOccurrences([tree([n('FRAME', '9:9', { children: [node] })])], [extractEffects])

describe('extractEffects', () => {
  it('投影归一化为「类型|x,y,模糊,扩展|颜色」，效果样式记为 style', () => {
    const node = n('RECTANGLE', '1:1', {
      styles: { effect: 'S:2' },
      effects: [{ type: 'DROP_SHADOW', offset: { x: 0, y: 2 }, radius: 8, spread: 0, color: { r: 0, g: 0, b: 0, a: 0.1 } }],
    })
    expect(run(node).map((o) => [o.category, o.key, o.bound])).toEqual([['shadow', 'DROP_SHADOW|0,2,8,0|#000000@0.1', 'style']])
  })

  it('背景模糊与图层模糊分别记录；隐藏的效果跳过', () => {
    const node = n('FRAME', '1:1', {
      effects: [{ type: 'BACKGROUND_BLUR', radius: 9.7 }, { type: 'LAYER_BLUR', radius: 4, visible: false }],
    })
    expect(run(node).map((o) => [o.category, o.prop, o.key])).toEqual([['blur', 'backgroundBlur', '9.7']])
  })

  it('图层透明度小于 1 时记录，等于 1 时不记录', () => {
    expect(run(n('FRAME', '1:1', { opacity: 0.5 })).map((o) => [o.category, o.key])).toEqual([['opacity', '0.5']])
    expect(run(n('FRAME', '1:2', { opacity: 1 }))).toEqual([])
  })
})
