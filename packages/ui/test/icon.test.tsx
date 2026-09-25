import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { Icon } from '../src/icon/Icon.js'
import { iconContract } from '../src/icon/icon.contract.js'

describe('Icon', () => {
  it('渲染已知图标：包含 svg、currentColor 与观测标记', () => {
    const html = renderToStaticMarkup(<Icon name="Right 2" size={12} />)
    expect(html).toContain('<svg')
    expect(html).toContain('currentColor')
    expect(html).not.toMatch(/(?:stroke|fill)="#[0-9A-Fa-f]{3,8}"/)
    expect(html).toContain(`data-ddmc-component="${iconContract.name}"`)
    expect(html).toContain(`data-ddmc-version="${iconContract.version}"`)
  })

  it('默认尺寸为 24', () => {
    const html = renderToStaticMarkup(<Icon name="Right 2" />)
    expect(html).toContain('w-icon-24')
    expect(html).toContain('h-icon-24')
  })

  it('className 透传（用于设计变量颜色工具类，如 icon-primary）', () => {
    const html = renderToStaticMarkup(<Icon name="Right 2" size={16} className="icon-primary" />)
    expect(html).toContain('icon-primary')
    expect(html).toContain('w-icon-16')
  })

  it('未知图标渲染同尺寸占位元素，不渲染 svg，但保留观测标记与尺寸', () => {
    const html = renderToStaticMarkup(<Icon name={'__not_exists__' as never} size={32} />)
    expect(html).not.toContain('<svg')
    expect(html).toContain('data-ddmc-component="Icon"')
    expect(html).toContain('w-icon-32')
  })

  it('未知图标带 data-ddmc-icon-missing="<name>/<size>" 标记（导出期图标子集的安全网，fix round 1 #2）', () => {
    const html = renderToStaticMarkup(<Icon name={'__not_exists__' as never} size={32} />)
    expect(html).toContain('data-ddmc-icon-missing="__not_exists__/32"')
  })

  it('已知图标不带 data-ddmc-icon-missing 标记', () => {
    const html = renderToStaticMarkup(<Icon name="Right 2" size={12} />)
    expect(html).not.toContain('data-ddmc-icon-missing')
  })

  it('开发模式下未知图标触发 console.warn', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    renderToStaticMarkup(<Icon name={'__not_exists__' as never} size={24} />)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]?.[0]).toContain('__not_exists__')
    warn.mockRestore()
  })
})
