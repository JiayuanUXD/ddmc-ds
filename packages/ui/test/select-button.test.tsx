import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { nextEnabledIndex, SelectButton } from '../src/select-button/SelectButton.js'
import { selectButtonContract } from '../src/select-button/select-button.contract.js'
import { SelectButtonOption } from '../src/select-button/SelectButtonOption.js'

const OPTIONS = [
  { value: 'a', label: '上海' },
  { value: 'b', label: '北京' },
  { value: 'c', label: '广州' },
]

const OPTIONS_WITH_DISABLED = [
  { value: 'a', label: '上海' },
  { value: 'b', label: '北京', disabled: true },
  { value: 'c', label: '广州' },
]

/** 找到最靠近 labelText 出现位置之前的 <button ...> 开标签，返回它的属性字符串（不含
 * "<button"/">"本身）——不依赖属性书写顺序，用于断言 role/aria-checked/disabled/tabindex。 */
function radioOpenTag(html: string, labelText: string): string {
  const idx = html.indexOf(`>${labelText}<`)
  if (idx === -1) throw new Error(`未找到文案 "${labelText}"；html: ${html}`)
  const openIdx = html.lastIndexOf('<button', idx)
  if (openIdx === -1) throw new Error(`"${labelText}" 前面没有 <button；html: ${html}`)
  const closeIdx = html.indexOf('>', openIdx)
  return html.slice(openIdx, closeIdx + 1)
}

describe('nextEnabledIndex（纯函数：方向键跳过禁用项、越界回绕）', () => {
  const disabledFlags = OPTIONS_WITH_DISABLED.map((o) => !!o.disabled)

  it('向后移动到下一个启用项', () => {
    expect(nextEnabledIndex(disabledFlags, 0, 1)).toBe(2) // 0(启用)→1(禁用，跳过)→2(启用)
  })

  it('向前移动到上一个启用项', () => {
    expect(nextEnabledIndex(disabledFlags, 2, -1)).toBe(0) // 2→1(禁用，跳过)→0
  })

  it('越界时回绕（从最后一项继续往后 = 第一个启用项）', () => {
    expect(nextEnabledIndex(disabledFlags, 2, 1)).toBe(0) // 2→(越界回绕到)0(启用)
  })

  it('越界时回绕（从第一项继续往前 = 最后一个启用项）', () => {
    expect(nextEnabledIndex([false, false, false], 0, -1)).toBe(2)
  })

  it('全部禁用时原地不动', () => {
    expect(nextEnabledIndex([true, true, true], 1, 1)).toBe(1)
  })

  it('只有一个启用项时，无论从哪个方向找都停在它自己', () => {
    expect(nextEnabledIndex([true, false, true], 1, 1)).toBe(1)
    expect(nextEnabledIndex([true, false, true], 1, -1)).toBe(1)
  })
})

describe('SelectButton（SSR 渲染：受控/非受控选中值、ARIA 结构、roving tabindex）', () => {
  it('不传 value/defaultValue 时没有任何选项被选中', () => {
    const html = renderToStaticMarkup(<SelectButton options={OPTIONS} aria-label="选择城市" />)
    expect(radioOpenTag(html, '上海')).toContain('aria-checked="false"')
    expect(radioOpenTag(html, '北京')).toContain('aria-checked="false"')
    expect(radioOpenTag(html, '广州')).toContain('aria-checked="false"')
  })

  it('非受控：defaultValue 决定初始选中项', () => {
    const html = renderToStaticMarkup(<SelectButton options={OPTIONS} defaultValue="b" aria-label="选择城市" />)
    expect(radioOpenTag(html, '北京')).toContain('aria-checked="true"')
    expect(radioOpenTag(html, '上海')).toContain('aria-checked="false"')
  })

  it('受控：传入 value 时以它为准，defaultValue 被忽略', () => {
    const html = renderToStaticMarkup(<SelectButton options={OPTIONS} value="c" defaultValue="a" aria-label="选择城市" onChange={() => {}} />)
    expect(radioOpenTag(html, '广州')).toContain('aria-checked="true"')
    expect(radioOpenTag(html, '上海')).toContain('aria-checked="false"')
  })

  it('整组 disabled 时每个选项都原生 disabled', () => {
    const html = renderToStaticMarkup(<SelectButton options={OPTIONS} disabled aria-label="选择城市" />)
    for (const label of ['上海', '北京', '广州']) {
      expect(radioOpenTag(html, label)).toMatch(/\sdisabled(=""|\s|>)/)
    }
  })

  it('单个选项 disabled 时只有它原生 disabled，其余不受影响', () => {
    const html = renderToStaticMarkup(<SelectButton options={OPTIONS_WITH_DISABLED} aria-label="选择城市" />)
    expect(radioOpenTag(html, '北京')).toMatch(/\sdisabled(=""|\s|>)/)
    expect(radioOpenTag(html, '上海')).not.toMatch(/\sdisabled(=""|\s|>)/)
    expect(radioOpenTag(html, '广州')).not.toMatch(/\sdisabled(=""|\s|>)/)
  })

  it('roving tabindex：未选中任何项时，第一个启用项 tabindex=0，其余 -1', () => {
    const html = renderToStaticMarkup(<SelectButton options={OPTIONS} aria-label="选择城市" />)
    expect(radioOpenTag(html, '上海')).toContain('tabindex="0"')
    expect(radioOpenTag(html, '北京')).toContain('tabindex="-1"')
    expect(radioOpenTag(html, '广州')).toContain('tabindex="-1"')
  })

  it('roving tabindex：已选中某项时，即使它不是第一项，也只有它 tabindex=0', () => {
    const html = renderToStaticMarkup(<SelectButton options={OPTIONS} defaultValue="c" aria-label="选择城市" />)
    expect(radioOpenTag(html, '广州')).toContain('tabindex="0"')
    expect(radioOpenTag(html, '上海')).toContain('tabindex="-1"')
    expect(radioOpenTag(html, '北京')).toContain('tabindex="-1"')
  })

  it('roving tabindex：第一项被禁用时，未选中态的可聚焦项落在第一个启用项上', () => {
    const html = renderToStaticMarkup(<SelectButton options={OPTIONS_WITH_DISABLED} aria-label="选择城市" />)
    expect(radioOpenTag(html, '上海')).toContain('tabindex="0"')
    expect(radioOpenTag(html, '广州')).toContain('tabindex="-1"')
  })

  it('根节点是 role="radiogroup" 且带 aria-label，每个选项是 role="radio"', () => {
    const html = renderToStaticMarkup(<SelectButton options={OPTIONS} aria-label="选择城市" />)
    expect(html).toContain('role="radiogroup"')
    expect(html).toContain('aria-label="选择城市"')
    expect(radioOpenTag(html, '上海')).toContain('role="radio"')
  })

  it('副标题与标签文案会被渲染出来', () => {
    const html = renderToStaticMarkup(
      <SelectButton
        options={[{ value: 'a', label: '上午9点-11点', subtitle: '预计10:30前送达', tag: '最快' }]}
        aria-label="选择配送时段"
      />,
    )
    expect(html).toContain('预计10:30前送达')
    expect(html).toContain('最快')
  })

  it('渲染携带契约观测标记', () => {
    const html = renderToStaticMarkup(<SelectButton options={OPTIONS} aria-label="选择城市" />)
    expect(html).toContain(`data-ddmc-component="${selectButtonContract.name}"`)
    expect(html).toContain(`data-ddmc-version="${selectButtonContract.version}"`)
  })
})

describe('SelectButtonOption（独立复用的原子，SSR 渲染：见 rules.md「组 API 决策」——当前没有页面直接使用，保留供以后复用）', () => {
  it('默认渲染为 role="radio"、未选中', () => {
    const html = renderToStaticMarkup(<SelectButtonOption />)
    expect(html).toContain('role="radio"')
    expect(html).toContain('aria-checked="false"')
    expect(html).not.toMatch(/\sdisabled(=""|\s|>)/)
  })

  it('state="selected" 时 aria-checked="true"', () => {
    const html = renderToStaticMarkup(<SelectButtonOption state="selected" />)
    expect(html).toContain('aria-checked="true"')
  })

  it('state="disabled" 时原生 disabled 且 aria-checked="false"', () => {
    const html = renderToStaticMarkup(<SelectButtonOption state="disabled" />)
    expect(html).toMatch(/\sdisabled(=""|\s|>)/)
    expect(html).toContain('aria-checked="false"')
  })

  it('type="green-card" 不影响 role/aria-checked，只影响视觉（颜色由 SelectButtonMark 内部决定，这里只验证结构不崩）', () => {
    const html = renderToStaticMarkup(<SelectButtonOption state="selected" type="green-card" />)
    expect(html).toContain('role="radio"')
    expect(html).toContain('aria-checked="true"')
  })
})
