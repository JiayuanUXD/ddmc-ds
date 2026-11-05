import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { clampStepperValue } from '../src/stepper/Stepper.js'
import { Stepper } from '../src/stepper/Stepper.js'
import { stepperContract } from '../src/stepper/stepper.contract.js'

/** 提取 html 里 aria-label 等于 label 的 <button ...> 标签的完整属性字符串，
 * 不假设 disabled/aria-label 的书写顺序（Pressable 的属性顺序是 markers→rest→type→disabled→
 * onClick→aria-label→class→style，disabled 排在 aria-label 之前，但这里不依赖这个顺序，
 * 两侧都用 [^>]* 兜底，谁在前都能匹配到）。 */
function buttonAttrs(html: string, label: string): string {
  const re = /<button([^>]*aria-label="([^"]*)"[^>]*)>/g
  let m: RegExpExecArray | null
  while ((m = re.exec(html))) {
    if (m[2] === label) return m[1]!
  }
  throw new Error(`未找到 aria-label="${label}" 的 <button>；html: ${html}`)
}

describe('clampStepperValue（纯函数，边界钳制——onChange 是否真的被调用由浏览器交互测试覆盖，这里覆盖它依赖的钳制数学）', () => {
  it('低于 min 时钳制到 min', () => {
    expect(clampStepperValue(0, 1, 999)).toBe(1)
    expect(clampStepperValue(-5, 1, 999)).toBe(1)
  })

  it('高于 max 时钳制到 max', () => {
    expect(clampStepperValue(1000, 1, 999)).toBe(999)
  })

  it('范围内的值原样返回', () => {
    expect(clampStepperValue(5, 1, 999)).toBe(5)
  })

  it('min 等于 max 时钳制到这个单一值', () => {
    expect(clampStepperValue(5, 3, 3)).toBe(3)
  })

  it('已经在边界上时，边界±step 钳制后与当前值相同（组件据此判断是否为"真实变化"，不是真实变化就不触发 onChange）', () => {
    expect(clampStepperValue(999 + 1, 1, 999)).toBe(999)
    expect(clampStepperValue(999, 1, 999)).toBe(999)
    expect(clampStepperValue(1 - 1, 1, 999)).toBe(1)
    expect(clampStepperValue(1, 1, 999)).toBe(1)
  })
})

describe('Stepper（导购与购物车统一款）（SSR 渲染：controlled/uncontrolled 的展示值、边界禁用态）', () => {
  it('不传 value/defaultValue 时默认显示 1（min 的默认值）', () => {
    const html = renderToStaticMarkup(<Stepper variant="shopping" max={999} />)
    expect(html).toContain('>1<')
  })

  it('非受控：defaultValue 决定初始展示值', () => {
    const html = renderToStaticMarkup(<Stepper variant="shopping" defaultValue={5} max={999} />)
    expect(html).toContain('>5<')
  })

  it('受控：传入 value 时以它为准，defaultValue 被忽略', () => {
    const html = renderToStaticMarkup(<Stepper variant="shopping" value={7} defaultValue={2} onChange={() => {}} max={999} />)
    expect(html).toContain('>7<')
    expect(html).not.toContain('>2<')
  })

  it('value 越界时按 [min, max] 钳制展示（防御性钳制，不信任调用方传入的越界值）', () => {
    const html = renderToStaticMarkup(<Stepper variant="shopping" value={0} min={1} max={10} onChange={() => {}} />)
    expect(html).toContain('>1<')
  })

  it('到达 min 时减号 aria-disabled，加号不是——原生 disabled 会在焦点停在减号上时把焦点甩到 body（CONVENTIONS.md §4），改用 aria-disabled 保持可聚焦', () => {
    const html = renderToStaticMarkup(<Stepper variant="shopping" value={1} min={1} onChange={() => {}} max={999} />)
    expect(buttonAttrs(html, '减少')).toMatch(/aria-disabled="true"/)
    expect(buttonAttrs(html, '减少')).not.toMatch(/\sdisabled(=""|\s|>)/)
    expect(buttonAttrs(html, '增加')).not.toMatch(/aria-disabled="true"/)
  })

  it('到达 max 时加号 aria-disabled，减号不是', () => {
    const html = renderToStaticMarkup(<Stepper variant="shopping" value={999} max={999} onChange={() => {}} />)
    expect(buttonAttrs(html, '增加')).toMatch(/aria-disabled="true"/)
    expect(buttonAttrs(html, '增加')).not.toMatch(/\sdisabled(=""|\s|>)/)
    expect(buttonAttrs(html, '减少')).not.toMatch(/aria-disabled="true"/)
  })

  it('默认 min=1、显式 max=999（最小 1、最多 999）：中间值时两侧都没有 aria-disabled', () => {
    const html = renderToStaticMarkup(<Stepper variant="shopping" value={500} onChange={() => {}} max={999} />)
    expect(buttonAttrs(html, '减少')).not.toMatch(/aria-disabled="true"/)
    expect(buttonAttrs(html, '增加')).not.toMatch(/aria-disabled="true"/)
  })

  it('itemLabel 传入后减/加号无障碍名称带上下文', () => {
    const html = renderToStaticMarkup(<Stepper variant="shopping" value={3} itemLabel="有机鸡蛋" onChange={() => {}} max={999} />)
    expect(html).toContain('aria-label="减少有机鸡蛋数量"')
    expect(html).toContain('aria-label="增加有机鸡蛋数量"')
  })

  it('数量展示区带 aria-live="polite"，供屏幕阅读器在点击后播报变化后的值', () => {
    const html = renderToStaticMarkup(<Stepper variant="shopping" defaultValue={3} max={999} />)
    expect(html).toContain('aria-live="polite"')
  })

  it('渲染携带契约观测标记', () => {
    const html = renderToStaticMarkup(<Stepper variant="shopping" max={999} />)
    expect(html).toContain(`data-ddmc-component="${stepperContract.name}"`)
    expect(html).toContain(`data-ddmc-version="${stepperContract.version}"`)
  })
})

it('统一款整体禁用时两个按钮均禁用', () => {
  const html = renderToStaticMarkup(<Stepper variant="shopping" value={3} max={999} disabled />)
  expect(buttonAttrs(html, '减少')).toMatch(/\sdisabled=""/)
  expect(buttonAttrs(html, '增加')).toMatch(/\sdisabled=""/)
})
