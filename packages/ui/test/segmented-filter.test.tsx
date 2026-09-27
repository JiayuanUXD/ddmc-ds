import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { nextSortOrder, SegmentedFilter } from '../src/segmented-filter/SegmentedFilter.js'
import { segmentedFilterContract } from '../src/segmented-filter/segmented-filter.contract.js'

const ITEMS = [
  { key: 'default', label: '综合' },
  { key: 'price', label: '价格', sortable: true },
  { key: 'sales', label: '销量', sortable: true },
]

/** 找到最靠近 labelText 出现位置之前的 <button ...> 开标签，返回它的属性字符串（同 tabs.test.tsx
 * 的 tabOpenTag 手法）；SegmentedFilter 的可访问名称会随排序状态在文案后追加 sr-only 文字，因此
 * 不能像 tabs 那样直接按 `>${label}<` 定位——改成找 `>${label}` 后跟 `<` 或紧邻 sr-only span 的
 * 开标签，取 label 文本节点起始位置即可（label 本身在按钮里总是第一个可见文字节点）。 */
function buttonOpenTag(html: string, labelText: string): string {
  const idx = html.indexOf(`>${labelText}`)
  if (idx === -1) throw new Error(`未找到文案 "${labelText}"；html: ${html}`)
  const openIdx = html.lastIndexOf('<button', idx)
  if (openIdx === -1) throw new Error(`"${labelText}" 前面没有 <button；html: ${html}`)
  const closeIdx = html.indexOf('>', openIdx)
  return html.slice(openIdx, closeIdx + 1)
}

/** 从某个 <button ...> 开标签开始，切到它对应的 </button>（不会嵌套 button，找下一个 </button>
 * 就是它自己的收尾，与 tab-bar.test.tsx 的 sliceButtonFrom 同一手法）。 */
function sliceButtonFrom(html: string, openTag: string): string {
  const start = html.indexOf(openTag)
  const end = html.indexOf('</button>', start)
  return html.slice(start, end + '</button>'.length)
}

describe('nextSortOrder（纯函数：ddds 分段筛选器.tsx 第 48-49 行的排序循环）', () => {
  it('默认 → 升序', () => {
    expect(nextSortOrder('default')).toBe('ascending')
  })
  it('升序 → 降序', () => {
    expect(nextSortOrder('ascending')).toBe('descending')
  })
  it('降序 → 默认', () => {
    expect(nextSortOrder('descending')).toBe('default')
  })
})

describe('SegmentedFilter（SSR 渲染：不是 tablist，每项是真正的 button，aria-pressed，可访问名称随排序状态变化）', () => {
  it('每一项是 role 缺省的原生 <button>（不是 role="tab"，不是 radiogroup）', () => {
    const html = renderToStaticMarkup(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'default', order: 'default' }} onChange={() => {}} />)
    expect(html).not.toContain('role="tablist"')
    expect(html).not.toContain('role="tab"')
    expect(html).not.toContain('role="radiogroup"')
    expect(buttonOpenTag(html, '综合')).toContain('<button')
  })

  it('aria-pressed 反映选中状态', () => {
    const html = renderToStaticMarkup(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'price', order: 'default' }} onChange={() => {}} />)
    expect(buttonOpenTag(html, '价格')).toContain('aria-pressed="true"')
    expect(buttonOpenTag(html, '综合')).toContain('aria-pressed="false"')
  })

  it('不传 value/defaultValue 时没有任何项被选中', () => {
    const html = renderToStaticMarkup(<SegmentedFilter items={ITEMS} onChange={() => {}} />)
    for (const label of ['综合', '价格', '销量']) {
      expect(buttonOpenTag(html, label)).toContain('aria-pressed="false"')
    }
  })

  it('受控：传入 value 时以它为准', () => {
    const html = renderToStaticMarkup(<SegmentedFilter items={ITEMS} value={{ key: 'sales', order: 'descending' }} onChange={() => {}} />)
    expect(buttonOpenTag(html, '销量')).toContain('aria-pressed="true"')
  })

  it('可访问名称：选中且 sortable 且非 default 时，在可见文案后追加 sr-only 的"，升序"/"，降序"', () => {
    const ascHtml = renderToStaticMarkup(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'price', order: 'ascending' }} onChange={() => {}} />)
    const ascButton = sliceButtonFrom(ascHtml, buttonOpenTag(ascHtml, '价格'))
    expect(ascButton).toContain('sr-only')
    expect(ascButton).toContain('，升序')

    const descHtml = renderToStaticMarkup(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'price', order: 'descending' }} onChange={() => {}} />)
    const descButton = sliceButtonFrom(descHtml, buttonOpenTag(descHtml, '价格'))
    expect(descButton).toContain('sr-only')
    expect(descButton).toContain('，降序')
  })

  it('可访问名称：选中但 order 为 default 时，不追加任何后缀（三态里的"价格"，不是"价格，默认"）', () => {
    const html = renderToStaticMarkup(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'price', order: 'default' }} onChange={() => {}} />)
    const button = sliceButtonFrom(html, buttonOpenTag(html, '价格'))
    expect(button).not.toContain('sr-only')
  })

  it('可访问名称：不是当前选中项时，即使 sortable，也不追加后缀', () => {
    const html = renderToStaticMarkup(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'default', order: 'default' }} onChange={() => {}} />)
    const priceButton = sliceButtonFrom(html, buttonOpenTag(html, '价格'))
    expect(priceButton).not.toContain('sr-only')
  })

  it('不 sortable 的项不渲染排序箭头图标', () => {
    const html = renderToStaticMarkup(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'default', order: 'default' }} onChange={() => {}} />)
    const defaultButton = sliceButtonFrom(html, buttonOpenTag(html, '综合'))
    expect(defaultButton).not.toContain('data-ddmc-component="Icon"')
  })

  it('sortable 的项渲染两个方向箭头图标（TriangleUp/TriangleDown）', () => {
    const html = renderToStaticMarkup(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'default', order: 'default' }} onChange={() => {}} />)
    const priceButton = sliceButtonFrom(html, buttonOpenTag(html, '价格'))
    const iconCount = priceButton.split('data-ddmc-component="Icon"').length - 1
    expect(iconCount).toBe(2)
  })

  it('箭头配色：ddds 分段筛选器.tsx 第 67-78 行——未选中或不可排序时两个箭头都是 text-disabled（灰）', () => {
    const html = renderToStaticMarkup(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'default', order: 'default' }} onChange={() => {}} />)
    const priceButton = sliceButtonFrom(html, buttonOpenTag(html, '价格'))
    expect(priceButton).not.toContain('icon-brand')
    expect((priceButton.match(/text-disabled/g) ?? []).length).toBe(2)
  })

  it('箭头配色：选中且 sortable 且 order 为 default 时，两个箭头都是 icon-brand（绿）——不是灰色', () => {
    const html = renderToStaticMarkup(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'price', order: 'default' }} onChange={() => {}} />)
    const priceButton = sliceButtonFrom(html, buttonOpenTag(html, '价格'))
    expect((priceButton.match(/icon-brand/g) ?? []).length).toBe(2)
    expect(priceButton).not.toContain('text-disabled')
  })

  it('箭头配色：升序时只有上箭头 icon-brand，下箭头 text-disabled', () => {
    const html = renderToStaticMarkup(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'price', order: 'ascending' }} onChange={() => {}} />)
    const priceButton = sliceButtonFrom(html, buttonOpenTag(html, '价格'))
    const upIdx = priceButton.indexOf('TriangleUp')
    const downIdx = priceButton.indexOf('TriangleDown')
    // 图标名不会出现在渲染结果里（Icon 只渲染 svg 内容），改用 className 出现顺序判断：
    // upClassName 传给第一个 <Icon>（TriangleUp），downClassName 传给第二个（TriangleDown）。
    const firstClassIdx = priceButton.indexOf('icon-brand')
    const secondClassIdx = priceButton.indexOf('text-disabled')
    expect(upIdx).toBe(-1) // 确认图标名本身不会泄漏到 DOM 里（只是走查一下，不是本测试重点）
    expect(downIdx).toBe(-1)
    expect(firstClassIdx).toBeGreaterThan(-1)
    expect(secondClassIdx).toBeGreaterThan(-1)
    expect(firstClassIdx).toBeLessThan(secondClassIdx) // icon-brand（上箭头）先于 text-disabled（下箭头）出现
    expect((priceButton.match(/icon-brand/g) ?? []).length).toBe(1)
    expect((priceButton.match(/text-disabled/g) ?? []).length).toBe(1)
  })

  it('箭头配色：降序时只有下箭头 icon-brand，上箭头 text-disabled（顺序与升序相反）', () => {
    const html = renderToStaticMarkup(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'price', order: 'descending' }} onChange={() => {}} />)
    const priceButton = sliceButtonFrom(html, buttonOpenTag(html, '价格'))
    const firstClassIdx = priceButton.indexOf('text-disabled')
    const secondClassIdx = priceButton.indexOf('icon-brand')
    expect(firstClassIdx).toBeGreaterThan(-1)
    expect(secondClassIdx).toBeGreaterThan(-1)
    expect(firstClassIdx).toBeLessThan(secondClassIdx) // text-disabled（上箭头）先于 icon-brand（下箭头）出现
  })

  it('携带契约观测标记', () => {
    const html = renderToStaticMarkup(<SegmentedFilter items={ITEMS} defaultValue={{ key: 'default', order: 'default' }} onChange={() => {}} />)
    expect(html).toContain(`data-ddmc-component="${segmentedFilterContract.name}"`)
    expect(html).toContain(`data-ddmc-version="${segmentedFilterContract.version}"`)
  })
})
