import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Tabs, wrapIndex } from '../src/tabs/Tabs.js'
import { tabsContract } from '../src/tabs/tabs.contract.js'

const ITEMS = [
  { key: 'detail', label: '详情' },
  { key: 'params', label: '参数' },
  { key: 'reviews', label: '评价' },
]

/** 找到最靠近 labelText 出现位置之前的 <button ...> 开标签，返回它的属性字符串——不依赖属性
 * 书写顺序，用于断言 role/aria-selected/tabindex（与 select-button.test.tsx 的 radioOpenTag、
 * tab-bar.test.tsx 的 tabOpenTag 同一手法）。 */
function tabOpenTag(html: string, labelText: string): string {
  const idx = html.indexOf(`>${labelText}<`)
  if (idx === -1) throw new Error(`未找到文案 "${labelText}"；html: ${html}`)
  const openIdx = html.lastIndexOf('<button', idx)
  if (openIdx === -1) throw new Error(`"${labelText}" 前面没有 <button；html: ${html}`)
  const closeIdx = html.indexOf('>', openIdx)
  return html.slice(openIdx, closeIdx + 1)
}

describe('wrapIndex（纯函数：方向键移动、越界回绕，与 tab-bar/menu 同一算法）', () => {
  it('向后移动一步', () => {
    expect(wrapIndex(3, 0, 1)).toBe(1)
  })
  it('向前移动一步', () => {
    expect(wrapIndex(3, 1, -1)).toBe(0)
  })
  it('越界时向后回绕到第一个', () => {
    expect(wrapIndex(3, 2, 1)).toBe(0)
  })
  it('越界时向前回绕到最后一个', () => {
    expect(wrapIndex(3, 0, -1)).toBe(2)
  })
  it('长度为 0 时返回 -1', () => {
    expect(wrapIndex(0, 0, 1)).toBe(-1)
  })
})

describe('Tabs（SSR 渲染：tablist 语义、横向/竖向、受控/非受控、roving tabindex）', () => {
  it('根节点是 role="tablist" 且带 aria-label，每个 item 是 role="tab"', () => {
    const html = renderToStaticMarkup(<Tabs items={ITEMS} defaultValue="detail" aria-label="商品详情标签" onChange={() => {}} />)
    expect(html).toContain('role="tablist"')
    expect(html).toContain('aria-label="商品详情标签"')
    expect(tabOpenTag(html, '详情')).toContain('role="tab"')
  })

  it('只渲染标签条：不应该出现 aria-controls（不渲染面板）', () => {
    const html = renderToStaticMarkup(<Tabs items={ITEMS} defaultValue="detail" aria-label="商品详情标签" onChange={() => {}} />)
    expect(html).not.toContain('aria-controls')
  })

  it('横向（默认方向）不带 aria-orientation（WAI-ARIA 默认值即 horizontal）', () => {
    const html = renderToStaticMarkup(<Tabs items={ITEMS} defaultValue="detail" aria-label="商品详情标签" onChange={() => {}} />)
    expect(html).not.toContain('aria-orientation')
  })

  it('竖向（orientation="vertical"）带 aria-orientation="vertical"', () => {
    const html = renderToStaticMarkup(<Tabs orientation="vertical" items={ITEMS} defaultValue="detail" aria-label="商品分类" onChange={() => {}} />)
    expect(html).toContain('aria-orientation="vertical"')
  })

  it('defaultValue 决定初始选中项：aria-selected 与 roving tabindex 都落在它上面', () => {
    const html = renderToStaticMarkup(<Tabs items={ITEMS} defaultValue="params" aria-label="商品详情标签" onChange={() => {}} />)
    expect(tabOpenTag(html, '参数')).toContain('aria-selected="true"')
    expect(tabOpenTag(html, '参数')).toContain('tabindex="0"')
    expect(tabOpenTag(html, '详情')).toContain('aria-selected="false"')
    expect(tabOpenTag(html, '详情')).toContain('tabindex="-1"')
  })

  it('不传 value/defaultValue 时没有任何 tab 被选中，roving tabindex 落在第一项', () => {
    const html = renderToStaticMarkup(<Tabs items={ITEMS} aria-label="商品详情标签" onChange={() => {}} />)
    for (const label of ['详情', '参数', '评价']) {
      expect(tabOpenTag(html, label)).toContain('aria-selected="false"')
    }
    expect(tabOpenTag(html, '详情')).toContain('tabindex="0"')
    expect(tabOpenTag(html, '参数')).toContain('tabindex="-1"')
  })

  it('受控：传入 value 时以它为准', () => {
    const html = renderToStaticMarkup(<Tabs items={ITEMS} value="reviews" aria-label="商品详情标签" onChange={() => {}} />)
    expect(tabOpenTag(html, '评价')).toContain('aria-selected="true"')
    expect(tabOpenTag(html, '详情')).toContain('aria-selected="false"')
  })

  it('竖向模式同样渲染 role="tab" 与 aria-selected（不渲染右侧内容区——Tabs 只渲染标签条）', () => {
    const html = renderToStaticMarkup(<Tabs orientation="vertical" items={ITEMS} defaultValue="params" aria-label="商品分类" onChange={() => {}} />)
    expect(tabOpenTag(html, '参数')).toContain('role="tab"')
    expect(tabOpenTag(html, '参数')).toContain('aria-selected="true"')
  })

  it('携带契约观测标记', () => {
    const html = renderToStaticMarkup(<Tabs items={ITEMS} defaultValue="detail" aria-label="商品详情标签" onChange={() => {}} />)
    expect(html).toContain(`data-ddmc-component="${tabsContract.name}"`)
    expect(html).toContain(`data-ddmc-version="${tabsContract.version}"`)
  })
})

// 搜索页的禁用条目保留视觉，但禁止任何激活。
describe('Tabs 禁用条目', () => {
  it('横向和竖向均使用原生disabled，已选中禁用项时将Tab入口交给第一个启用项', () => {
    for (const orientation of ['horizontal', 'vertical'] as const) {
      const html = renderToStaticMarkup(<Tabs orientation={orientation} value="disabled" aria-label="搜索类别" items={[{key:'goods',label:'搜商品'},{key:'disabled',label:'暂不可用',disabled:true}]} />)
      const ai = tabOpenTag(html,'暂不可用')
      expect(ai).toContain('disabled=""')
      expect(ai).toContain('aria-disabled="true"')
      expect(ai).toContain('tabindex="-1"')
      expect(tabOpenTag(html,'搜商品')).toContain('tabindex="0"')
    }
  })
})
