// 「复制为 Markdown」（方案 §5.2）：把组件说明拼成 Markdown，方便贴给 AI；以及与参数表共用的参数格式化。
import { describe, expect, it } from 'vitest'
import { buildComponentMarkdown, demoteHeadings, importLine } from '../src/pages/components/component-markdown.js'
import { PROPS_TEXT_STRING_LIMIT, describeProps } from '../src/pages/components/props-format.js'
import { renderRulesMarkdown } from '../src/pages/components/rules-markdown.js'

describe('buildComponentMarkdown', () => {
  it('包含名称、状态、场景、引入代码、参数表、回调表与降级后的使用规则', () => {
    const md = buildComponentMarkdown({
      name: 'Button',
      label: '按钮',
      status: 'stable',
      summary: '页面主流程操作的通用按钮',
      layer: 'ui',
      props: {
        properties: {
          fullWidth: { type: 'boolean', label: '撑满宽度', description: '宽度撑满父容器', default: false },
          size: { enum: ['large', 'medium'], label: '尺寸' },
        },
      },
      callbacks: [{ name: 'onPress', label: '点击回调', description: '点击按钮时触发', payloadFields: [] }],
      events: [],
      rulesMd: '# 按钮使用规则\n\n## 何时使用\n\n主操作。',
    })
    expect(md).toContain('# 按钮（Button）')
    expect(md).toContain('状态：稳定')
    expect(md).toContain("import { Button } from '@ddmc-ds/ui'")
    expect(md).toContain('| fullWidth | boolean | false | 撑满宽度：宽度撑满父容器 |')
    expect(md).toContain('| size | large / medium | — | 尺寸 |')
    expect(md).toContain('| onPress | 点击回调 | — | 点击按钮时触发 |')
    expect(md).not.toContain('## 事件')
    expect(md).toContain('### 按钮使用规则')
    expect(md).toContain('#### 何时使用')
  })

  it('楼层没有引入代码，改为页面配置写法提示；没有参数时写明', () => {
    const md = buildComponentMarkdown({ name: 'ReviewArea', label: '评价区', status: 'draft', summary: '商详评价', layer: 'block', props: {}, callbacks: [], events: [] })
    expect(md).toContain('"type": "ReviewArea"')
    expect(md).toContain('没有参数。')
    expect(md).toContain('状态：草稿')
  })

  it('表格单元格里的竖线与换行被转义', () => {
    const md = buildComponentMarkdown({
      name: 'X',
      label: '甲',
      status: 'stable',
      summary: '',
      layer: 'ui',
      props: { properties: { a: { type: 'string', label: '说明|含竖线', description: '第一行\n第二行' } } },
      callbacks: [],
      events: [],
    })
    expect(md).toContain('说明\\|含竖线：第一行 第二行')
  })
})

describe('importLine / demoteHeadings', () => {
  it('ui 与 biz 给出各自的包名，楼层没有', () => {
    expect(importLine('Price', 'biz')).toBe("import { Price } from '@ddmc-ds/biz'")
    expect(importLine('ReviewArea', 'block')).toBeUndefined()
  })
  it('标题整体下降两级', () => {
    expect(demoteHeadings('# a\n## b\n正文 # 不是标题')).toBe('### a\n#### b\n正文 # 不是标题')
  })
})

// 变体、状态表里的「参数」列：示例数据里有整段正文、data:image/svg+xml 图片地址，单条能有几 KB，原样展示会把表格撑爆。
describe('describeProps', () => {
  it('短的字符串、数字、布尔、键名原样保留，结构完整', () => {
    expect(describeProps({ variant: 'primary', size: 'large', fullWidth: true, count: 3, tags: [{ label: '新鲜' }] })).toBe(
      '{"variant":"primary","size":"large","fullWidth":true,"count":3,"tags":[{"label":"新鲜"}]}',
    )
  })

  it('过长的字符串（含嵌套在对象、数组里的）只留开头几个字加「…」，其余结构不变', () => {
    const long = 'data:image/svg+xml;utf8,' + '%3Csvg%20'.repeat(200)
    const text = describeProps({ avatar: long, reviews: [{ text: '好'.repeat(100), images: [long, long] }], ok: 1 })
    const parsed = JSON.parse(text) as { avatar: string; reviews: { text: string; images: string[] }[]; ok: number }
    expect(parsed.avatar).toBe(long.slice(0, PROPS_TEXT_STRING_LIMIT) + '…')
    expect(parsed.reviews[0]!.text).toBe('好'.repeat(PROPS_TEXT_STRING_LIMIT) + '…')
    expect(parsed.reviews[0]!.images).toEqual([parsed.avatar, parsed.avatar])
    expect(parsed.ok).toBe(1)
    expect(text.length, '缩短后比原文小得多').toBeLessThan(400)
  })

  it('刚好达到上限的字符串不缩短；按字符（不是 UTF-16 单元）数，不会把一个表情从中间截断', () => {
    const exact = 'a'.repeat(PROPS_TEXT_STRING_LIMIT)
    expect(describeProps({ v: exact })).toBe(`{"v":"${exact}"}`)
    const emoji = '😀'.repeat(PROPS_TEXT_STRING_LIMIT + 1)
    expect((JSON.parse(describeProps({ v: emoji })) as { v: string }).v).toBe('😀'.repeat(PROPS_TEXT_STRING_LIMIT) + '…')
  })
})

// 使用规则（rules.md）放在「使用规则」二级标题之下：一级降为三级，其余依次下降两级，最多到六级
describe('renderRulesMarkdown', () => {
  it('一级标题降为三级，其余依次下降两级，最多到六级', () => {
    const html = renderRulesMarkdown('# a\n## b\n### c\n#### d\n##### e\n###### f')
    expect([...html.matchAll(/<h(\d)>/g)].map((m) => m[1])).toEqual(['3', '4', '5', '6', '6', '6'])
  })

  it('标题里的行内代码、加粗照常渲染；正文不受影响', () => {
    const html = renderRulesMarkdown('## `size`（**尺寸**）\n\n正文')
    expect(html).toContain('<h4><code>size</code>（<strong>尺寸</strong>）</h4>')
    expect(html).toContain('<p>正文</p>')
  })
})
