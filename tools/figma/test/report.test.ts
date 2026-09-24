import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { analyze, unboundByFrame } from '../src/analyze.js'
import { renderHtml } from '../src/report-html.js'
import { figmaLink, mdCode, mdLinkText, renderMarkdown } from '../src/report-md.js'
import { parseSnapRules } from '../src/rules.js'
import type { AnalysisResult, FigmaNode } from '../src/types.js'
import { n, occ, solid, tree } from './helpers.js'

const rules = parseSnapRules(JSON.parse(readFileSync(new URL('../snap-rules.json', import.meta.url), 'utf8')))

const text = (id: string) =>
  n('TEXT', id, {
    style: { fontFamily: 'PingFang SC', fontWeight: 500, fontSize: 14, lineHeightPx: 20, lineHeightUnit: 'PIXELS' },
    fills: [solid(0.102, 0.102, 0.102)],
  })

const card = (id: string, name: string): FigmaNode =>
  n('FRAME', `${id}:0`, {
    name,
    layoutMode: 'VERTICAL',
    itemSpacing: 6,
    cornerRadius: 8,
    fills: [solid(1, 1, 1)],
    children: [n('RECTANGLE', `${id}:1`, { fills: [{ type: 'IMAGE' }] }), text(`${id}:2`), text(`${id}:3`)],
  })

function result(): AnalysisResult {
  const pages = tree([n('FRAME', '1:1', { name: '屏一', children: [card('2', '商品卡'), card('3', '商品卡'), card('4', '<script>alert(1)</script>')] })])
  const core = analyze([pages], rules, { minOccurrences: 3, minNodes: 3 })
  return {
    ...core,
    generatedAt: '2026-09-24T10:00:00.000Z',
    sources: [{ label: '测试', fileKey: 'FILE', fileName: '测试文件', role: 'pages', version: '1', pages: ['页面甲'], versions: ['1'] }],
    images: {},
  }
}

describe('analyze', () => {
  it('汇总取值、候选、模拟与结构', () => {
    const r = result()
    expect(r.occurrenceCount).toBe(r.values.reduce((sum, v) => sum + v.count, 0))
    expect(r.candidates.colors.clusters.map((c) => c.representative.hex)).toEqual(['#1A1A1A', '#FFFFFF'])
    expect(r.structures.candidates).toHaveLength(1)
    expect(r.snap.overall).toBe(1)
  })

  it('unboundByFrame 按屏统计未绑定取值，实例内部不计', () => {
    const frames = unboundByFrame([
      ...occ({ category: 'spacing', prop: 'itemSpacing', key: '6', value: 6 }, 2),
      ...occ({ category: 'spacing', prop: 'itemSpacing', key: '6', value: 6, bound: 'variable' }),
      ...occ({ category: 'spacing', prop: 'itemSpacing', key: '6', value: 6, inInstance: true }),
    ])
    expect(frames).toEqual([{ fileKey: 'FILE', pageName: '页面甲', frameId: '1:1', frameName: '屏一', total: 3, unbound: 2 }])
  })
})

describe('mdLinkText', () => {
  it('转义反斜杠与方括号，并复用 cell 的竖线、换行处理', () => {
    expect(mdLinkText('旧版[废弃]|x')).toBe('旧版\\[废弃\\]\\|x')
  })
})

describe('mdCode', () => {
  it('围栏比内容里最长的连续反引号多一个', () => {
    expect(mdCode('a`b')).toBe('``a`b``')
  })

  it('内容首尾是反引号时两侧补一个空格', () => {
    expect(mdCode('`x')).toBe('`` `x ``')
  })
})

describe('renderMarkdown', () => {
  it('包含概览、覆盖率、颜色、候选组件等章节与 Figma 链接', () => {
    const md = renderMarkdown(result())
    expect(md).toContain('# Figma 普查报告（2026-09-24）')
    expect(md).toContain('## 各分组候选覆盖率')
    expect(md).toContain('`#1A1A1A`')
    expect(md).toContain('## 候选组件（1 组')
    expect(md).toContain(figmaLink('FILE', '2:0'))
    expect(figmaLink('FILE', '25699:12512')).toBe('https://www.figma.com/design/FILE/?node-id=25699-12512')
  })

  it('候选组件表显示出现的屏名（screens），与 HTML 卡片一致，而不是 Figma 页面名', () => {
    const pages = tree([
      n('FRAME', '1:1', { name: '屏一', children: [card('2', '商品卡'), card('3', '商品卡')] }),
      n('FRAME', '1:2', { name: '屏二', children: [card('4', '商品卡')] }),
    ])
    const core = analyze([pages], rules, { minOccurrences: 3, minNodes: 3 })
    const r: AnalysisResult = {
      ...core,
      generatedAt: '2026-09-24T10:00:00.000Z',
      sources: [{ label: '测试', fileKey: 'FILE', fileName: '测试文件', role: 'pages', version: '1', pages: ['页面甲'], versions: ['1'] }],
      images: {},
    }
    const group = r.structures.candidates[0]
    expect(group.pages).toEqual(['页面甲'])
    expect(group.screens).toEqual(['屏一', '屏二'])
    const md = renderMarkdown(r)
    expect(md).toContain('屏一、屏二')
  })

  it('候选组件示例位置的链接文字转义方括号，不破坏 [text](url) 语法', () => {
    const pages = tree([
      n('FRAME', '1:1', { name: '屏一', children: [card('2', '旧版[废弃]'), card('3', '商品卡'), card('4', '商品卡')] }),
    ])
    const core = analyze([pages], rules, { minOccurrences: 3, minNodes: 3 })
    const r: AnalysisResult = {
      ...core,
      generatedAt: '2026-09-24T10:00:00.000Z',
      sources: [{ label: '测试', fileKey: 'FILE', fileName: '测试文件', role: 'pages', version: '1', pages: ['页面甲'], versions: ['1'] }],
      images: {},
    }
    const md = renderMarkdown(r)
    expect(md).toContain('旧版\\[废弃\\]')
    expect(md).not.toContain('[屏一 / 旧版[废弃]]')
  })
})

describe('renderHtml', () => {
  it('有各章节锚点、转义图层名、引用截图，且不含脚本', () => {
    const r = result()
    const hash = r.structures.candidates[0].hash
    const html = renderHtml({ ...r, images: { '2:0': 'img/2-0.png' } })
    for (const id of ['overview', 'coverage', 'color', 'typography', 'spacing', 'radius', 'gradient', 'shadow', 'pending-values', 'components', 'detached', 'library-usage', 'unbound']) {
      expect(html).toContain(`<section id="${id}">`)
    }
    expect(html).toContain(`id="component-${hash}"`)
    expect(html).toContain('<img src="img/2-0.png"')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).not.toContain('<script')
  })
})
