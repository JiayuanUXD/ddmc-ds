import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LocationBar } from '../src/location-bar/LocationBar.js'
import { locationBarContract } from '../src/location-bar/location-bar.contract.js'

describe('LocationBar（SSR 渲染：地址/站点默认值、可选交互、非交互装饰）', () => {
  it('不传 address/site 时使用 ddds 示例默认值', () => {
    const html = renderToStaticMarkup(<LocationBar />)
    expect(html).toContain('张建创业工坊')
    expect(html).toContain('唐镇站')
  })

  it('传入 address/site 时覆盖默认值', () => {
    const html = renderToStaticMarkup(<LocationBar address="上海市浦东新区世纪大道1号" site="陆家嘴站" />)
    expect(html).toContain('上海市浦东新区世纪大道1号')
    expect(html).toContain('陆家嘴站')
    expect(html).not.toContain('张建创业工坊')
  })

  it('文案单行截断：地址文字带省略号相关的结构类名', () => {
    const html = renderToStaticMarkup(<LocationBar address="很长很长很长很长很长很长很长很长很长的收货地址文案" />)
    expect(html).toContain('text-ellipsis')
    expect(html).toContain('whitespace-nowrap')
  })

  describe('地址区域：onAddressClick 缺席时非交互（OptionalPressable）', () => {
    it('没有 onAddressClick：没有 <button>（地址仍展示，只是不可交互）', () => {
      const html = renderToStaticMarkup(<LocationBar />)
      // 消息图标那部分也可能出现 button，这里单独取地址文案之前最近的可交互标签判断
      const beforeAddress = html.slice(0, html.indexOf('张建创业工坊'))
      expect(beforeAddress).not.toContain('<button')
    })

    it('传了 onAddressClick：交互，渲染出带无障碍名称的按钮', () => {
      const html = renderToStaticMarkup(<LocationBar onAddressClick={() => {}} />)
      expect(html).toContain('aria-label="查看收货地址"')
      const beforeAddress = html.slice(0, html.indexOf('张建创业工坊'))
      expect(beforeAddress).toContain('<button')
    })
  })

  describe('消息图标：onMessageClick 缺席时非交互（OptionalPressable）', () => {
    it('没有 onMessageClick：没有带「消息」无障碍名称的 button', () => {
      const html = renderToStaticMarkup(<LocationBar />)
      expect(html).not.toContain('aria-label="消息"')
    })

    it('传了 onMessageClick：交互，渲染出带无障碍名称「消息」的按钮', () => {
      const html = renderToStaticMarkup(<LocationBar onMessageClick={() => {}} />)
      expect(html).toContain('aria-label="消息"')
    })
  })

  it('站点角标：展示在地址后方，底色引用 station-badge-bg 组件值', () => {
    const html = renderToStaticMarkup(<LocationBar />)
    expect(html).toContain('background-color:var(--location-bar-station-badge-bg)')
  })

  it('福利中心装饰图形：aria-hidden，不是交互元素（没有对应的 onXxx 回调）', () => {
    const html = renderToStaticMarkup(<LocationBar onAddressClick={() => {}} onMessageClick={() => {}} />)
    expect(html).toContain('aria-hidden')
    expect(html).toContain('免费菜')
    // 两个真正交互的按钮之外，不应该再有第三个 <button>
    expect(html.split('<button').length - 1).toBe(2)
  })

  it('携带契约观测标记', () => {
    const html = renderToStaticMarkup(<LocationBar />)
    expect(html).toContain(`data-ddmc-component="${locationBarContract.name}"`)
    expect(html).toContain(`data-ddmc-version="${locationBarContract.version}"`)
  })
})
