// 组件暗黑模式 D3（主会话补充说明 .superpowers/sdd/dark-mode/D3-notes.md 裁定 5）：Icon 的单色图标走 currentColor，
// 暗黑模式下跟着文字或图标颜色（color.icon.*、color.text.*）变；SVG 里换成 currentColor 之后仍写死颜色、又看得见的，夜间不会跟着变，
// 逐个列出——没有夜间设计的保留，进治理项 tokens.darkDerived（tools/governance/src/seeds-phase6.ts 扫同一个目录，两边结论一致）。
// 「看不见」的两种不算：<mask> 里定义遮罩形状用的白色（只决定遮罩范围，不画出来），以及只有填充、路径围不出面积的线段（M x y V/H n Z）。
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Icon, ICON_NAMES } from '../src/index.js'
import type { IconSize } from '../src/index.js'

const SIZES: IconSize[] = [12, 16, 24, 32]

/** 去掉 <mask>…</mask>（可能嵌套：由内向外一层层去掉） */
function stripMasks(svg: string): string {
  let out = svg
  for (;;) {
    const next = out.replace(/<mask\b[^>]*>(?:(?!<mask\b)[\s\S])*?<\/mask>/g, '')
    if (next === out) return out
    out = next
  }
}

/** 换成 currentColor 之后仍写死、又看得见的颜色：「颜色（填充 / 描边）」 */
function visibleFixedColors(svg: string): string[] {
  const out = new Set<string>()
  for (const m of stripMasks(svg).matchAll(/<(\w+)\b([^>]*)>/g)) {
    const [, tag, attrs] = m
    for (const a of attrs!.matchAll(/\b(fill|stroke)="([^"]+)"/g)) {
      const [, prop, value] = a
      if (value === 'none' || value === 'currentColor' || value!.startsWith('url(')) continue
      const d = /\bd="([^"]*)"/.exec(attrs!)?.[1]?.trim()
      const zeroArea = prop === 'fill' && tag === 'path' && d !== undefined && /^M\s*[-\d.]+[\s,]+[-\d.]+\s*[HV]\s*[-\d.]+\s*Z?$/i.test(d)
      if (zeroArea) continue
      out.add(`${value}（${prop === 'fill' ? '填充' : '描边'}）`)
    }
  }
  return [...out].sort()
}

describe('Icon：换成 currentColor 之后仍写死颜色的图标（组件暗黑模式 D3）', () => {
  it('211 个图标里，只有 like-filled、Dislike-filled 还写死了看得见的颜色（大拇指中间那道白色描边），四个尺寸都是', () => {
    expect(ICON_NAMES).toHaveLength(211)
    const fixed: Record<string, string[]> = {}
    for (const name of ICON_NAMES) {
      for (const size of (name === 'Close filled' ? [16] as const : ['Sheet Close', 'Coupon Close'].includes(name) ? [24] as const : name === 'Cart' ? [11, 12, 14, 16, 24, 32] as const : ['Pluses', 'Minuses'].includes(name) ? [12, 14, 16, 24, 32] as const : SIZES)) {
        const colors = visibleFixedColors(renderToStaticMarkup(<Icon name={name} size={size} />))
        if (colors.length > 0) fixed[`${name}/${size}`] = colors
      }
    }
    const want: Record<string, string[]> = {}
    for (const name of ['Dislike-filled', 'like-filled']) for (const size of SIZES) want[`${name}/${size}`] = ['white（描边）']
    want['Close filled/16'] = ['white（描边）']
    expect(fixed).toEqual(want)
  })

  it('扫描本身认得出写死的颜色：去掉 <mask> 里的定义、零面积的填充线段，其余的十六进制以外的颜色都算', () => {
    expect(visibleFixedColors('<svg><mask id="a" fill="white"><path d="M0 0H4V4Z"/></mask><path d="M0 0H4V4Z" fill="currentColor"/></svg>')).toEqual([])
    expect(visibleFixedColors('<svg><path d="M7.3 9.2V19.2Z" fill="white"/></svg>')).toEqual([])
    expect(visibleFixedColors('<svg><path d="M7.3 9.2V19.2" stroke="white"/></svg>')).toEqual(['white（描边）'])
    expect(visibleFixedColors('<svg><circle r="2" fill="white"/></svg>')).toEqual(['white（填充）'])
    expect(visibleFixedColors('<svg><mask id="m"><mask id="n" fill="white"><path d="M0 0H1V1Z"/></mask><path fill="black" d="M0 0H1V1Z"/></mask></svg>')).toEqual([])
  })

  it('单色图标的十六进制颜色全部换成了 currentColor（暗黑模式下跟着 color.icon.* / color.text.* 变）', () => {
    for (const name of ICON_NAMES) {
      for (const size of (name === 'Close filled' ? [16] as const : ['Sheet Close', 'Coupon Close'].includes(name) ? [24] as const : name === 'Cart' ? [11, 12, 14, 16, 24, 32] as const : ['Pluses', 'Minuses'].includes(name) ? [12, 14, 16, 24, 32] as const : SIZES)) {
        const html = renderToStaticMarkup(<Icon name={name} size={size} />)
        expect(html, `${name}/${size}`).not.toMatch(/(?:fill|stroke)="#[0-9A-Fa-f]{3,8}"/)
      }
    }
  })
})
