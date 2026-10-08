// 标题 id（跟进计划 F4、D3 + L39；补充说明裁定 3）：指南在构建期按标题文字生成 slug，运行时给没有 id 的标题补 id 也用同一个函数。
// 规则：中文保留原文，英文转小写，空白转 -，去掉标点与符号（- 与 _ 保留）；同一页里重名的依次加 -2、-3。
// 这里测函数本身与构建期的 rehype 插件；浏览器里「指南标题的 id = 同一个函数按页面上的标题文字算出来的」在 test/browser/anchors.test.tsx。
import { describe, expect, it } from 'vitest'
import { rehypeHeadingIds } from '../scripts/docs-plugins.js'
import { createSlugger, headingSlug } from '../src/layout/heading-slug.js'

describe('headingSlug', () => {
  it.each([
    ['栏目', '栏目'],
    ['组件页的六节', '组件页的六节'],
    ['API 参考', 'api-参考'],
    ['8.1 从 Figma 导出变量', '81-从-figma-导出变量'],
    ['4. 推荐插件——目前都还没有实际验证过', '4-推荐插件目前都还没有实际验证过'],
    ['7. 验证清单（对照总体方案 §4.6）', '7-验证清单对照总体方案-46'],
    ['  首尾空白  ', '首尾空白'],
    ['中间  两个空格\t和制表符', '中间-两个空格-和制表符'],
    ['snake_case 与 kebab-case', 'snake_case-与-kebab-case'],
    ['「引号」、顿号。句号！', '引号顿号句号'],
    ['button（按钮）', 'button按钮'],
    ['⌘K 打开搜索 + 选中', 'k-打开搜索-选中'],
  ])('「%s」→「%s」', (text, slug) => {
    expect(headingSlug(text)).toBe(slug)
  })

  it('全是标点或空白：给一个固定的 section，不产生空 id', () => {
    expect(headingSlug('……')).toBe('section')
    expect(headingSlug('   ')).toBe('section')
  })
})

describe('createSlugger', () => {
  it('同一页里重名：第一个不加序号，之后依次 -2、-3', () => {
    const slug = createSlugger()
    expect(['甲', '乙', '甲', '甲', '乙'].map(slug)).toEqual(['甲', '乙', '甲-2', '甲-3', '乙-2'])
  })

  it('加了序号的结果撞上已有的标题时继续往后找', () => {
    const slug = createSlugger()
    expect(['甲-2', '甲', '甲'].map(slug)).toEqual(['甲-2', '甲', '甲-3'])
  })

  it('isTaken：页面上别的元素已经占用的 id 也要让开（运行时补 id 用）', () => {
    const taken = new Set(['语义色', '语义色-2'])
    const slug = createSlugger((id) => taken.has(id))
    expect(slug('语义色')).toBe('语义色-3')
    expect(slug('渐变')).toBe('渐变')
  })

  it('每个 slugger 各自计数：两页互不影响', () => {
    const a = createSlugger()
    const b = createSlugger()
    expect(a('甲')).toBe('甲')
    expect(b('甲')).toBe('甲')
  })
})

/** hast 的最小形状，与插件里的一致 */
interface Node {
  type: string
  tagName?: string
  value?: string
  properties?: Record<string, unknown>
  children?: Node[]
}
const text = (value: string): Node => ({ type: 'text', value })
const element = (tagName: string, children: Node[], properties: Record<string, unknown> = {}): Node => ({ type: 'element', tagName, properties, children })

describe('rehypeHeadingIds（指南构建期补 id）', () => {
  it('二、三级标题按标题文字（含行内代码、加粗里的字）补 id，重名加序号；一级、四级标题不动；已有 id 的不改', () => {
    const tree = element('root', [
      element('h1', [text('快速上手')]),
      element('h2', [text('栏目')]),
      element('h3', [text('用 '), element('code', [text('Button')]), text(' 的'), element('strong', [text('写法')])]),
      element('h2', [text('栏目')]),
      element('h4', [text('四级')]),
      element('h2', [text('自带 id')], { id: 'custom' }),
      element('div', [element('h3', [text('嵌套的标题')])]),
    ])
    rehypeHeadingIds()(tree)
    const ids = (node: Node): [string, unknown][] => [
      ...(node.tagName && /^h\d$/.test(node.tagName) ? [[node.tagName, node.properties?.id] as [string, unknown]] : []),
      ...(node.children ?? []).flatMap(ids),
    ]
    expect(ids(tree)).toEqual([
      ['h1', undefined],
      ['h2', '栏目'],
      ['h3', '用-button-的写法'],
      ['h2', '栏目-2'],
      ['h4', undefined],
      ['h2', 'custom'],
      ['h3', '嵌套的标题'],
    ])
  })

  it('补出来的 id 不撞已有的 id（作者手写的 id 先占位）', () => {
    const tree = element('root', [element('h2', [text('甲')]), element('h2', [text('乙')], { id: '甲-2' }), element('h2', [text('甲')])])
    rehypeHeadingIds()(tree)
    expect(tree.children!.map((h) => h.properties?.id)).toEqual(['甲', '甲-2', '甲-3'])
  })
})
