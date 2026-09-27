import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TextArea } from '../src/text-area/TextArea.js'
import { textAreaContract } from '../src/text-area/text-area.contract.js'

describe('TextArea（SSR 渲染：受控/非受控、maxLength、字数统计、禁用、契约标记）', () => {
  it('非受控：defaultValue 决定初始展示值', () => {
    const html = renderToStaticMarkup(<TextArea defaultValue="联系不上我时放家门口" aria-label="备注" onChange={() => {}} />)
    expect(html).toContain('联系不上我时放家门口')
  })

  it('受控：value 优先于 defaultValue', () => {
    const html = renderToStaticMarkup(<TextArea value="到了不要敲门" defaultValue="联系不上我时放家门口" aria-label="备注" onChange={() => {}} />)
    expect(html).toContain('到了不要敲门')
    expect(html).not.toContain('联系不上我时放家门口')
  })

  it('placeholder 原样渲染', () => {
    const html = renderToStaticMarkup(<TextArea placeholder="可以告诉我们您的特殊需求" aria-label="备注" onChange={() => {}} />)
    expect(html).toContain('placeholder="可以告诉我们您的特殊需求"')
  })

  it('disabled 时原生 disabled 属性存在于 textarea 元素', () => {
    const html = renderToStaticMarkup(<TextArea disabled aria-label="备注" onChange={() => {}} />)
    expect(html).toMatch(/<textarea[^>]*\sdisabled(=""|\s|>)/)
  })

  it('maxLength 转发为原生 maxLength 属性', () => {
    const html = renderToStaticMarkup(<TextArea maxLength={50} aria-label="备注" onChange={() => {}} />)
    expect(html).toContain('maxLength="50"')
  })

  it('showCount + maxLength：渲染 n/max 字数统计（n 为当前字符数）', () => {
    const html = renderToStaticMarkup(<TextArea showCount maxLength={50} defaultValue="你好" aria-label="备注" onChange={() => {}} />)
    expect(html).toContain('2/50')
  })

  it('没有 showCount 时不渲染字数统计，即使传了 maxLength', () => {
    const html = renderToStaticMarkup(<TextArea maxLength={50} defaultValue="你好" aria-label="备注" onChange={() => {}} />)
    expect(html).not.toContain('/50')
  })

  it('showCount 但没有 maxLength 时不渲染字数统计（没有分母，规则要求两者同时出现）', () => {
    const html = renderToStaticMarkup(<TextArea showCount defaultValue="你好" aria-label="备注" onChange={() => {}} />)
    expect(html).not.toMatch(/\d+\/\d+/)
  })

  it('字数统计通过 aria-describedby 与 textarea 关联', () => {
    const html = renderToStaticMarkup(<TextArea showCount maxLength={50} defaultValue="你好" aria-label="备注" onChange={() => {}} />)
    const match = /<textarea[^>]*aria-describedby="([^"]+)"/.exec(html)
    expect(match).not.toBeNull()
    const describedById = match![1]
    expect(html).toContain(`id="${describedById}"`)
  })

  it('没有字数统计时 textarea 不带 aria-describedby', () => {
    const html = renderToStaticMarkup(<TextArea defaultValue="你好" aria-label="备注" onChange={() => {}} />)
    expect(html).not.toContain('aria-describedby')
  })

  it('有值时清除按钮渲染；空值时不渲染', () => {
    const withValue = renderToStaticMarkup(<TextArea defaultValue="你好" aria-label="备注" onChange={() => {}} />)
    expect(withValue).toContain('aria-label="清除"')
    const empty = renderToStaticMarkup(<TextArea aria-label="备注" onChange={() => {}} />)
    expect(empty).not.toContain('aria-label="清除"')
  })

  it('disabled 时即使有值也不渲染清除按钮', () => {
    const html = renderToStaticMarkup(<TextArea disabled defaultValue="你好" aria-label="备注" onChange={() => {}} />)
    expect(html).not.toContain('aria-label="清除"')
  })

  it('id 转发到原生 textarea，供外部 <label htmlFor> 关联', () => {
    const html = renderToStaticMarkup(<TextArea id="note-textarea" onChange={() => {}} />)
    expect(html).toMatch(/<textarea[^>]*\sid="note-textarea"/)
  })

  it('渲染携带契约观测标记', () => {
    const html = renderToStaticMarkup(<TextArea aria-label="备注" onChange={() => {}} />)
    expect(html).toContain(`data-ddmc-component="${textAreaContract.name}"`)
    expect(html).toContain(`data-ddmc-version="${textAreaContract.version}"`)
  })
})
