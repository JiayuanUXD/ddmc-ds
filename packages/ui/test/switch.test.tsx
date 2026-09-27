import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Switch } from '../src/switch/Switch.js'
import { switchContract } from '../src/switch/switch.contract.js'

describe('Switch（SSR 渲染：受控/非受控选中态、ARIA 结构）', () => {
  it('不传 checked/defaultChecked 时默认 aria-checked="false"', () => {
    const html = renderToStaticMarkup(<Switch aria-label="消息通知" />)
    expect(html).toContain('aria-checked="false"')
  })

  it('非受控：defaultChecked 决定初始态', () => {
    const html = renderToStaticMarkup(<Switch defaultChecked aria-label="消息通知" />)
    expect(html).toContain('aria-checked="true"')
  })

  it('受控：checked 优先于 defaultChecked', () => {
    const html = renderToStaticMarkup(<Switch checked={false} defaultChecked aria-label="消息通知" onChange={() => {}} />)
    expect(html).toContain('aria-checked="false"')
  })

  it('disabled 时原生 disabled 属性存在', () => {
    const html = renderToStaticMarkup(<Switch disabled aria-label="消息通知" />)
    expect(html).toMatch(/<button[^>]*\sdisabled(=""|\s|>)/)
  })

  it('未禁用时没有原生 disabled 属性', () => {
    const html = renderToStaticMarkup(<Switch aria-label="消息通知" />)
    expect(html).not.toMatch(/<button[^>]*\sdisabled(=""|\s|>)/)
  })

  it('role="switch"，无障碍名称取自必填的 aria-label', () => {
    const html = renderToStaticMarkup(<Switch aria-label="免打扰模式" />)
    expect(html).toContain('role="switch"')
    expect(html).toContain('aria-label="免打扰模式"')
  })

  it('三种尺寸都能正常渲染（大/中/小）', () => {
    for (const size of ['large', 'medium', 'small'] as const) {
      const html = renderToStaticMarkup(<Switch size={size} aria-label="消息通知" />)
      expect(html).toContain('role="switch"')
    }
  })

  it('渲染携带契约观测标记', () => {
    const html = renderToStaticMarkup(<Switch aria-label="消息通知" />)
    expect(html).toContain(`data-ddmc-component="${switchContract.name}"`)
    expect(html).toContain(`data-ddmc-version="${switchContract.version}"`)
  })
})
