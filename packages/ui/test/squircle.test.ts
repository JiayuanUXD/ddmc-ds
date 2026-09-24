import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Squircle } from '../src/squircle/Squircle.js'
import { squirclePath } from '../src/squircle/squircle-path.js'

interface PathSegment {
  cmd: string
  args: number[]
}

/** 把 squirclePath 输出的 "M x y c ... a ... L x y Z" 按命令字母切分，方便断言结构而不依赖具体格式 */
function parsePath(d: string): PathSegment[] {
  const tokens = d.trim().split(/\s+/)
  const segments: PathSegment[] = []
  let current: PathSegment | null = null
  for (const token of tokens) {
    if (/^[A-Za-z]$/.test(token)) {
      current = { cmd: token, args: [] }
      segments.push(current)
    } else if (current) {
      current.args.push(Number(token))
    }
  }
  return segments
}

describe('squirclePath', () => {
  it('相同输入产生确定性输出', () => {
    const path = squirclePath(200, 120, 16, 0.6)
    expect(path).toBe(squirclePath(200, 120, 16, 0.6))
  })

  it('输出格式确定（快照）', () => {
    expect(squirclePath(200, 120, 16, 0.6)).toMatchSnapshot()
  })

  it('smoothing=0 时退化为普通圆角路径：4 段标准圆弧，曲线控制点全部退化为 0', () => {
    const segments = parsePath(squirclePath(100, 100, 20, 0))
    const cCommands = segments.filter((s) => s.cmd === 'c')
    const aCommands = segments.filter((s) => s.cmd === 'a')

    expect(aCommands).toHaveLength(4)
    expect(cCommands).toHaveLength(8)
    for (const seg of cCommands) {
      expect(seg.args.every((n) => n === 0)).toBe(true)
    }
    for (const seg of aCommands) {
      const [rx, ry, , , , dx, dy] = seg.args
      expect(rx).toBe(20)
      expect(ry).toBe(20)
      expect(Math.abs(dx)).toBe(20)
      expect(Math.abs(dy)).toBe(20)
    }
  })

  it('radius 超出可用空间时按 min(width, height) / 2 裁剪（退化为完整圆/胶囊，不自相交）', () => {
    const segments = parsePath(squirclePath(40, 40, 999, 0.6))
    expect(segments[0]).toEqual({ cmd: 'M', args: [20, 0] })
  })

  it('radius 为 0 时退化为直角矩形，不含弧线/曲线命令', () => {
    const segments = parsePath(squirclePath(50, 30, 0, 0.6))
    expect(segments.map((s) => s.cmd)).toEqual(['M', 'l', 'L', 'l', 'L', 'l', 'L', 'l', 'Z'])
  })

  it('smoothing 越大，圆弧本身越短（曲率过渡更平缓）', () => {
    const low = parsePath(squirclePath(100, 100, 20, 0.2)).find((s) => s.cmd === 'a')!
    const high = parsePath(squirclePath(100, 100, 20, 0.9)).find((s) => s.cmd === 'a')!
    expect(Math.abs(high.args[5]!)).toBeLessThan(Math.abs(low.args[5]!))
  })
})

describe('Squircle（服务端渲染 / 测量就绪前的兜底）', () => {
  it('renderToStaticMarkup 不会跑 effect，测量结果为空时不裁切，只标 data-squircle-pending', () => {
    const html = renderToStaticMarkup(createElement(Squircle, { radius: 'card' }, '内容'))
    expect(html).toContain('data-squircle-pending')
    expect(html).not.toContain('clip-path')
    expect(html).toContain('data-ddmc-component="Squircle"')
    expect(html).toMatch(/data-ddmc-version="\d+\.\d+\.\d+"/)
    expect(html).toContain('内容')
  })
})
