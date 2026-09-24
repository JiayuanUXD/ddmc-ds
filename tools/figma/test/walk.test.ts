import { describe, expect, it } from 'vitest'
import { sourceRef, walk } from '../src/walk.js'
import { n, tree } from './helpers.js'

describe('walk', () => {
  it('SECTION 下的第一层节点才是「屏」；隐藏节点及其子树被跳过', () => {
    const t = tree([
      n('SECTION', '1:0', {
        children: [
          n('FRAME', '1:1', {
            name: '屏一',
            children: [n('TEXT', '1:2'), n('FRAME', '1:3', { visible: false, children: [n('TEXT', '1:4')] })],
          }),
        ],
      }),
      n('FRAME', '2:1', { name: '屏二' }),
    ])
    const seen: [string, string | null, number][] = []
    walk(t, (node, ctx) => seen.push([node.id, ctx.frame?.id ?? null, ctx.depth]))
    expect(seen).toEqual([
      ['1:0', null, 0],
      ['1:1', '1:1', 1],
      ['1:2', '1:1', 2],
      ['2:1', '2:1', 0],
    ])
  })

  it('标记实例与组件定义内部，并记录实例嵌套层数', () => {
    const t = tree([
      n('FRAME', '1:1', {
        children: [
          n('INSTANCE', '1:2', { children: [n('INSTANCE', '1:3', { children: [n('TEXT', '1:4')] })] }),
          n('COMPONENT', '1:5', { children: [n('TEXT', '1:6')] }),
        ],
      }),
    ])
    const flags: Record<string, [boolean, number, boolean]> = {}
    walk(t, (node, ctx) => {
      flags[node.id] = [ctx.inInstance, ctx.instanceDepth, ctx.inComponent]
    })
    expect(flags).toEqual({
      '1:1': [false, 0, false],
      '1:2': [true, 1, false],
      '1:3': [true, 2, false],
      '1:4': [true, 2, false],
      '1:5': [false, 0, true],
      '1:6': [false, 0, true],
    })
  })

  it('sourceRef 带上文件、页面、屏和节点', () => {
    const t = tree([n('FRAME', '1:1', { name: '屏一', children: [n('TEXT', '1:2', { name: '标题' })] })])
    const refs: ReturnType<typeof sourceRef>[] = []
    walk(t, (node, ctx) => refs.push(sourceRef(node, ctx)))
    expect(refs[1]).toEqual({ fileKey: 'FILE', pageName: '页面甲', frameId: '1:1', frameName: '屏一', nodeId: '1:2', nodeName: '标题' })
  })
})
