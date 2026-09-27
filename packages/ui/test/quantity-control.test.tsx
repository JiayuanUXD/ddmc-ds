import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { clampQuantity, QuantityControl } from '../src/quantity-control/QuantityControl.js'
import { quantityControlContract } from '../src/quantity-control/quantity-control.contract.js'

/** 提取 html 里 aria-label 等于 label 的 <button ...> 标签的完整属性字符串，
 * 不假设 disabled/aria-label 的书写顺序（Pressable 的属性顺序是 markers→rest→type→disabled→
 * onClick→aria-label→class→style，disabled 排在 aria-label 之前，但这里不依赖这个顺序，
 * 两侧都用 [^>]* 兜底，谁在前都能匹配到）。 */
function buttonAttrs(html: string, label: string): string {
  const re = /<button([^>]*aria-label="([^"]*)"[^>]*)>/g
  let m: RegExpExecArray | null
  // eslint-disable-next-line no-cond-assign
  while ((m = re.exec(html))) {
    if (m[2] === label) return m[1]!
  }
  throw new Error(`未找到 aria-label="${label}" 的 <button>；html: ${html}`)
}

describe('clampQuantity（纯函数，边界钳制——onChange 是否真的被调用由浏览器交互测试覆盖，这里覆盖它依赖的钳制数学）', () => {
  it('低于 min 时钳制到 min', () => {
    expect(clampQuantity(0, 1, 999)).toBe(1)
    expect(clampQuantity(-5, 1, 999)).toBe(1)
  })

  it('高于 max 时钳制到 max', () => {
    expect(clampQuantity(1000, 1, 999)).toBe(999)
  })

  it('范围内的值原样返回', () => {
    expect(clampQuantity(5, 1, 999)).toBe(5)
  })

  it('min 等于 max 时钳制到这个单一值', () => {
    expect(clampQuantity(5, 3, 3)).toBe(3)
  })

  it('已经在边界上时，边界±step 钳制后与当前值相同（组件据此判断是否为"真实变化"，不是真实变化就不触发 onChange）', () => {
    expect(clampQuantity(999 + 1, 1, 999)).toBe(999)
    expect(clampQuantity(999, 1, 999)).toBe(999)
    expect(clampQuantity(1 - 1, 1, 999)).toBe(1)
    expect(clampQuantity(1, 1, 999)).toBe(1)
  })
})

describe('QuantityControl（SSR 渲染：controlled/uncontrolled 的展示值、边界禁用态）', () => {
  it('不传 value/defaultValue 时默认显示 1（min 的默认值）', () => {
    const html = renderToStaticMarkup(<QuantityControl />)
    expect(html).toContain('>1<')
  })

  it('非受控：defaultValue 决定初始展示值', () => {
    const html = renderToStaticMarkup(<QuantityControl defaultValue={5} />)
    expect(html).toContain('>5<')
  })

  it('受控：传入 value 时以它为准，defaultValue 被忽略', () => {
    const html = renderToStaticMarkup(<QuantityControl value={7} defaultValue={2} onChange={() => {}} />)
    expect(html).toContain('>7<')
    expect(html).not.toContain('>2<')
  })

  it('value 越界时按 [min, max] 钳制展示（防御性钳制，不信任调用方传入的越界值）', () => {
    const html = renderToStaticMarkup(<QuantityControl value={0} min={1} max={10} onChange={() => {}} />)
    expect(html).toContain('>1<')
  })

  it('到达 min 时减号禁用，加号仍可用', () => {
    const html = renderToStaticMarkup(<QuantityControl value={1} min={1} onChange={() => {}} />)
    expect(buttonAttrs(html, '减少')).toMatch(/\sdisabled(=""|\s|>)/)
    expect(buttonAttrs(html, '增加')).not.toMatch(/\sdisabled(=""|\s|>)/)
  })

  it('到达 max 时加号禁用，减号仍可用', () => {
    const html = renderToStaticMarkup(<QuantityControl value={999} max={999} onChange={() => {}} />)
    expect(buttonAttrs(html, '增加')).toMatch(/\sdisabled(=""|\s|>)/)
    expect(buttonAttrs(html, '减少')).not.toMatch(/\sdisabled(=""|\s|>)/)
  })

  it('默认 min=1、max=999（ddds「最小值 1」「数量最多 +999」）：中间值时两侧都不禁用', () => {
    const html = renderToStaticMarkup(<QuantityControl value={500} onChange={() => {}} />)
    expect(buttonAttrs(html, '减少')).not.toMatch(/\sdisabled(=""|\s|>)/)
    expect(buttonAttrs(html, '增加')).not.toMatch(/\sdisabled(=""|\s|>)/)
  })

  it('数量展示区带 aria-live="polite"，供屏幕阅读器在点击后播报变化后的值', () => {
    const html = renderToStaticMarkup(<QuantityControl defaultValue={3} />)
    expect(html).toContain('aria-live="polite"')
  })

  it('渲染携带契约观测标记', () => {
    const html = renderToStaticMarkup(<QuantityControl />)
    expect(html).toContain(`data-ddmc-component="${quantityControlContract.name}"`)
    expect(html).toContain(`data-ddmc-version="${quantityControlContract.version}"`)
  })
})
