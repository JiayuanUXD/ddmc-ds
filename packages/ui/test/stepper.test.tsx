import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { clampStepperValue, Stepper } from '../src/stepper/Stepper.js'
import { stepperContract } from '../src/stepper/stepper.contract.js'

/** 提取 html 里 aria-label 等于 label 的 <button ...> 标签的完整属性字符串，不假设属性书写顺序。 */
function buttonAttrs(html: string, label: string): string {
  const re = /<button([^>]*aria-label="([^"]*)"[^>]*)>/g
  let m: RegExpExecArray | null
  while ((m = re.exec(html))) {
    if (m[2] === label) return m[1]!
  }
  throw new Error(`未找到 aria-label="${label}" 的 <button>；html: ${html}`)
}

const disabledRe = /\sdisabled(=""|\s|>)/
const ariaDisabledRe = /aria-disabled="true"/

describe('clampStepperValue（纯函数，边界钳制——onChange 是否真的被调用由浏览器交互测试覆盖）', () => {
  it('低于 min 时钳制到 min', () => {
    expect(clampStepperValue(0, 1, 99)).toBe(1)
  })
  it('高于 max 时钳制到 max', () => {
    expect(clampStepperValue(200, 1, 99)).toBe(99)
  })
  it('范围内的值原样返回', () => {
    expect(clampStepperValue(5, 1, 99)).toBe(5)
  })
  it('已经在边界上时，边界±step 钳制后与当前值相同', () => {
    expect(clampStepperValue(99 + 1, 1, 99)).toBe(99)
    expect(clampStepperValue(99, 1, 99)).toBe(99)
  })
})

describe('Stepper（SSR 渲染：controlled/uncontrolled、四态、大小两型）', () => {
  it('不传 value/defaultValue 时默认显示 1', () => {
    const html = renderToStaticMarkup(<Stepper />)
    expect(html).toContain('>1<')
  })

  it('非受控：defaultValue 决定初始展示值', () => {
    const html = renderToStaticMarkup(<Stepper defaultValue={5} />)
    expect(html).toContain('>5<')
  })

  it('受控：传入 value 时以它为准，defaultValue 被忽略', () => {
    const html = renderToStaticMarkup(<Stepper value={7} defaultValue={2} onChange={() => {}} />)
    expect(html).toContain('>7<')
    expect(html).not.toContain('>2<')
  })

  it('value 越界时按 [min, max] 钳制展示', () => {
    const html = renderToStaticMarkup(<Stepper value={0} min={1} max={10} onChange={() => {}} />)
    expect(html).toContain('>1<')
  })

  it('不传 max 时没有上限：很大的 value 不会被钳制，加号也不会被禁用（fix round 1 #2）', () => {
    const html = renderToStaticMarkup(<Stepper value={1000000} onChange={() => {}} />)
    expect(html).toContain('>1000000<')
    expect(buttonAttrs(html, '增加')).not.toMatch(disabledRe)
  })

  describe('四态：默认 / 无法减少 / 无法增加 / 禁用', () => {
    it('默认态：加减都不禁用', () => {
      const html = renderToStaticMarkup(<Stepper value={5} onChange={() => {}} />)
      expect(buttonAttrs(html, '减少')).not.toMatch(disabledRe)
      expect(buttonAttrs(html, '增加')).not.toMatch(disabledRe)
    })

    it('无法减少（到达 min）：减号 aria-disabled（不是原生 disabled，CONVENTIONS.md §4），加号都不是', () => {
      const html = renderToStaticMarkup(<Stepper value={1} min={1} onChange={() => {}} />)
      expect(buttonAttrs(html, '减少')).toMatch(ariaDisabledRe)
      expect(buttonAttrs(html, '减少')).not.toMatch(disabledRe)
      expect(buttonAttrs(html, '增加')).not.toMatch(ariaDisabledRe)
      expect(buttonAttrs(html, '增加')).not.toMatch(disabledRe)
    })

    it('无法增加（到达 max）：加号 aria-disabled（不是原生 disabled），减号都不是', () => {
      const html = renderToStaticMarkup(<Stepper value={10} max={10} onChange={() => {}} />)
      expect(buttonAttrs(html, '增加')).toMatch(ariaDisabledRe)
      expect(buttonAttrs(html, '增加')).not.toMatch(disabledRe)
      expect(buttonAttrs(html, '减少')).not.toMatch(ariaDisabledRe)
      expect(buttonAttrs(html, '减少')).not.toMatch(disabledRe)
    })

    it('禁用（Figma「无法修改」）：加减都禁用，与是否到达 min/max 无关', () => {
      const html = renderToStaticMarkup(<Stepper value={5} disabled onChange={() => {}} />)
      expect(buttonAttrs(html, '减少')).toMatch(disabledRe)
      expect(buttonAttrs(html, '增加')).toMatch(disabledRe)
    })
  })

  describe('大 / 小两型都能渲染，携带契约观测标记', () => {
    it('size="large"（默认）', () => {
      const html = renderToStaticMarkup(<Stepper size="large" value={3} onChange={() => {}} />)
      expect(html).toContain('>3<')
      expect(html).toContain(`data-ddmc-component="${stepperContract.name}"`)
      expect(html).toContain(`data-ddmc-version="${stepperContract.version}"`)
    })

    it('size="small"', () => {
      const html = renderToStaticMarkup(<Stepper size="small" value={3} onChange={() => {}} />)
      expect(html).toContain('>3<')
      expect(html).toContain(`data-ddmc-component="${stepperContract.name}"`)
    })
  })

  it('数量展示区带 aria-live="polite"', () => {
    const html = renderToStaticMarkup(<Stepper defaultValue={3} />)
    expect(html).toContain('aria-live="polite"')
  })

  it('itemLabel 传入后减/加号无障碍名称带上下文（CONVENTIONS.md §5），不传时是默认的"减少"/"增加"', () => {
    const withLabel = renderToStaticMarkup(<Stepper value={3} itemLabel="有机鸡蛋" onChange={() => {}} />)
    expect(withLabel).toContain('aria-label="减少有机鸡蛋数量"')
    expect(withLabel).toContain('aria-label="增加有机鸡蛋数量"')
    const withoutLabel = renderToStaticMarkup(<Stepper value={3} onChange={() => {}} />)
    expect(withoutLabel).toContain('aria-label="减少"')
    expect(withoutLabel).toContain('aria-label="增加"')
  })
})
